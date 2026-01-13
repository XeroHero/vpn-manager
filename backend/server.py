from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import paramiko
import io
import asyncio
from concurrent.futures import ThreadPoolExecutor

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="PiVPN Command Center")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Thread pool for SSH operations
executor = ThreadPoolExecutor(max_workers=5)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class ServerConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    host: str
    port: int = 22
    username: str
    auth_type: str = "password"  # "password" or "key"
    password: Optional[str] = None
    private_key: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ServerConfigCreate(BaseModel):
    name: str
    host: str
    port: int = 22
    username: str
    auth_type: str = "password"
    password: Optional[str] = None
    private_key: Optional[str] = None

class ServerConfigResponse(BaseModel):
    id: str
    name: str
    host: str
    port: int
    username: str
    auth_type: str
    created_at: datetime

class CommandLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    server_id: str
    server_name: str
    command: str
    output: str
    status: str  # "success", "error", "running"
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VPNProfile(BaseModel):
    name: str
    status: str  # "enabled", "disabled", "valid", "invalid", "revoked"
    created: Optional[str] = None

class ExecuteCommandRequest(BaseModel):
    server_id: str
    command: str

class AddProfileRequest(BaseModel):
    server_id: str
    profile_name: str
    no_password: bool = True

class ProfileActionRequest(BaseModel):
    server_id: str
    profile_name: str

# ==================== SSH UTILITIES ====================

def get_ssh_client(server: dict) -> paramiko.SSHClient:
    """Create and return an SSH client connected to the server."""
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    try:
        if server.get('auth_type') == 'key' and server.get('private_key'):
            # Use private key authentication
            key_file = io.StringIO(server['private_key'])
            try:
                pkey = paramiko.RSAKey.from_private_key(key_file)
            except:
                key_file.seek(0)
                try:
                    pkey = paramiko.Ed25519Key.from_private_key(key_file)
                except:
                    key_file.seek(0)
                    pkey = paramiko.ECDSAKey.from_private_key(key_file)
            
            ssh.connect(
                hostname=server['host'],
                port=server.get('port', 22),
                username=server['username'],
                pkey=pkey,
                timeout=30
            )
        else:
            # Use password authentication
            ssh.connect(
                hostname=server['host'],
                port=server.get('port', 22),
                username=server['username'],
                password=server.get('password', ''),
                timeout=30
            )
        return ssh
    except Exception as e:
        logger.error(f"SSH connection failed: {str(e)}")
        raise

def execute_ssh_command(server: dict, command: str) -> tuple:
    """Execute command on remote server via SSH."""
    ssh = None
    try:
        ssh = get_ssh_client(server)
        stdin, stdout, stderr = ssh.exec_command(command, timeout=60)
        output = stdout.read().decode('utf-8')
        error = stderr.read().decode('utf-8')
        exit_status = stdout.channel.recv_exit_status()
        
        if exit_status != 0 and error:
            return error, "error"
        return output if output else error, "success" if exit_status == 0 else "error"
    except Exception as e:
        return str(e), "error"
    finally:
        if ssh:
            ssh.close()

# ==================== ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "PiVPN Command Center API", "version": "1.0.0"}

# Server Configuration Routes
@api_router.post("/servers", response_model=ServerConfigResponse)
async def create_server(config: ServerConfigCreate):
    """Add a new server configuration."""
    server_obj = ServerConfig(**config.model_dump())
    doc = server_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.servers.insert_one(doc)
    
    return ServerConfigResponse(
        id=server_obj.id,
        name=server_obj.name,
        host=server_obj.host,
        port=server_obj.port,
        username=server_obj.username,
        auth_type=server_obj.auth_type,
        created_at=server_obj.created_at
    )

@api_router.get("/servers", response_model=List[ServerConfigResponse])
async def get_servers():
    """Get all server configurations."""
    servers = await db.servers.find({}, {"_id": 0, "password": 0, "private_key": 0}).to_list(100)
    for server in servers:
        if isinstance(server.get('created_at'), str):
            server['created_at'] = datetime.fromisoformat(server['created_at'])
    return servers

@api_router.get("/servers/{server_id}")
async def get_server(server_id: str):
    """Get a specific server configuration."""
    server = await db.servers.find_one({"id": server_id}, {"_id": 0, "password": 0, "private_key": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    if isinstance(server.get('created_at'), str):
        server['created_at'] = datetime.fromisoformat(server['created_at'])
    return server

@api_router.delete("/servers/{server_id}")
async def delete_server(server_id: str):
    """Delete a server configuration."""
    result = await db.servers.delete_one({"id": server_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Server not found")
    return {"message": "Server deleted successfully"}

# Connection Test Route
@api_router.post("/servers/{server_id}/test")
async def test_connection(server_id: str):
    """Test SSH connection to a server."""
    server = await db.servers.find_one({"id": server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    loop = asyncio.get_event_loop()
    try:
        output, status = await loop.run_in_executor(
            executor, execute_ssh_command, server, "echo 'Connection successful' && hostname"
        )
        return {"status": status, "output": output.strip()}
    except Exception as e:
        return {"status": "error", "output": str(e)}

# PiVPN Commands
@api_router.get("/pivpn/{server_id}/list")
async def list_profiles(server_id: str):
    """List all VPN profiles on the server."""
    server = await db.servers.find_one({"id": server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    loop = asyncio.get_event_loop()
    output, status = await loop.run_in_executor(
        executor, execute_ssh_command, server, "pivpn -l"
    )
    
    # Log the command
    log = CommandLog(
        server_id=server_id,
        server_name=server['name'],
        command="pivpn -l",
        output=output,
        status=status
    )
    log_doc = log.model_dump()
    log_doc['timestamp'] = log_doc['timestamp'].isoformat()
    await db.command_logs.insert_one(log_doc)
    
    # Parse the output to extract profiles
    profiles = []
    lines = output.strip().split('\n')
    for line in lines:
        line = line.strip()
        if line and not line.startswith(':') and not line.startswith('Name') and '---' not in line:
            parts = line.split()
            if len(parts) >= 1:
                profile_name = parts[0]
                # Try to determine status from the line
                status_text = "valid"
                if "revoked" in line.lower():
                    status_text = "revoked"
                elif "invalid" in line.lower():
                    status_text = "invalid"
                profiles.append({
                    "name": profile_name,
                    "status": status_text,
                    "raw": line
                })
    
    return {"status": status, "output": output, "profiles": profiles}

@api_router.post("/pivpn/add")
async def add_profile(request: AddProfileRequest):
    """Add a new VPN profile."""
    server = await db.servers.find_one({"id": request.server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    # Build the pivpn add command
    if request.no_password:
        command = f"pivpn add -n {request.profile_name} nopass"
    else:
        command = f"pivpn add -n {request.profile_name}"
    
    loop = asyncio.get_event_loop()
    output, status = await loop.run_in_executor(
        executor, execute_ssh_command, server, command
    )
    
    # Log the command
    log = CommandLog(
        server_id=request.server_id,
        server_name=server['name'],
        command=command,
        output=output,
        status=status
    )
    log_doc = log.model_dump()
    log_doc['timestamp'] = log_doc['timestamp'].isoformat()
    await db.command_logs.insert_one(log_doc)
    
    return {"status": status, "output": output, "command": command}

@api_router.post("/pivpn/remove")
async def remove_profile(request: ProfileActionRequest):
    """Remove a VPN profile."""
    server = await db.servers.find_one({"id": request.server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    command = f"pivpn -r {request.profile_name} -y"
    
    loop = asyncio.get_event_loop()
    output, status = await loop.run_in_executor(
        executor, execute_ssh_command, server, command
    )
    
    # Log the command
    log = CommandLog(
        server_id=request.server_id,
        server_name=server['name'],
        command=command,
        output=output,
        status=status
    )
    log_doc = log.model_dump()
    log_doc['timestamp'] = log_doc['timestamp'].isoformat()
    await db.command_logs.insert_one(log_doc)
    
    return {"status": status, "output": output, "command": command}

@api_router.post("/pivpn/revoke")
async def revoke_profile(request: ProfileActionRequest):
    """Revoke a VPN profile (disable without deleting)."""
    server = await db.servers.find_one({"id": request.server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    command = f"pivpn -r {request.profile_name}"
    
    loop = asyncio.get_event_loop()
    output, status = await loop.run_in_executor(
        executor, execute_ssh_command, server, command
    )
    
    # Log the command
    log = CommandLog(
        server_id=request.server_id,
        server_name=server['name'],
        command=command,
        output=output,
        status=status
    )
    log_doc = log.model_dump()
    log_doc['timestamp'] = log_doc['timestamp'].isoformat()
    await db.command_logs.insert_one(log_doc)
    
    return {"status": status, "output": output, "command": command}

@api_router.post("/pivpn/qr")
async def get_profile_qr(request: ProfileActionRequest):
    """Get QR code for a VPN profile (WireGuard)."""
    server = await db.servers.find_one({"id": request.server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    command = f"pivpn -qr {request.profile_name}"
    
    loop = asyncio.get_event_loop()
    output, status = await loop.run_in_executor(
        executor, execute_ssh_command, server, command
    )
    
    return {"status": status, "output": output, "command": command}

@api_router.post("/execute")
async def execute_command(request: ExecuteCommandRequest):
    """Execute a custom command on the server."""
    server = await db.servers.find_one({"id": request.server_id}, {"_id": 0})
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    loop = asyncio.get_event_loop()
    output, status = await loop.run_in_executor(
        executor, execute_ssh_command, server, request.command
    )
    
    # Log the command
    log = CommandLog(
        server_id=request.server_id,
        server_name=server['name'],
        command=request.command,
        output=output,
        status=status
    )
    log_doc = log.model_dump()
    log_doc['timestamp'] = log_doc['timestamp'].isoformat()
    await db.command_logs.insert_one(log_doc)
    
    return {"status": status, "output": output, "command": request.command}

# Command History
@api_router.get("/logs")
async def get_command_logs(server_id: Optional[str] = None, limit: int = 50):
    """Get command execution history."""
    query = {}
    if server_id:
        query["server_id"] = server_id
    
    logs = await db.command_logs.find(query, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    for log in logs:
        if isinstance(log.get('timestamp'), str):
            log['timestamp'] = datetime.fromisoformat(log['timestamp'])
    return logs

@api_router.delete("/logs")
async def clear_logs(server_id: Optional[str] = None):
    """Clear command logs."""
    query = {}
    if server_id:
        query["server_id"] = server_id
    
    result = await db.command_logs.delete_many(query)
    return {"message": f"Deleted {result.deleted_count} logs"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
