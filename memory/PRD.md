# PiVPN Command Center - Product Requirements Document

## Original Problem Statement
Design a website to interface with PiVPN solution to manage profiles for VPN server. Features include:
- Button to add a profile that runs commands on a given server selected from a dropdown (options: Home, AWS, Custom)
- Shell session starts in background when button is clicked
- Connection to instance is setup, command is issued
- All details shown to user in real-time terminal output
- Full management: add, remove, list, enable/disable profiles

## User Choices
- Dark/terminal-like theme, futuristic and inspiring aesthetic
- SSH connection method for server communication
- Full PiVPN management operations
- Deployed on Emergent platform (FastAPI + React + MongoDB)

## Architecture
```
Frontend (React) <-> Backend (FastAPI) <-> SSH (Paramiko) <-> VPN Servers
                           |
                        MongoDB (Server configs, Command logs)
```

## User Personas
1. **System Administrator** - Manages multiple VPN servers, needs quick profile management
2. **Home User** - Runs personal VPN, occasional profile creation
3. **Cloud Admin** - AWS/cloud VPN management, needs reliable remote access

## Core Requirements (Static)
- [x] Server configuration management (add, edit, delete)
- [x] SSH connection to remote servers
- [x] PiVPN profile management (add, remove, list, revoke)
- [x] Real-time command output display
- [x] Command history logging
- [x] QR code generation for WireGuard profiles
- [x] Connection status indicators
- [x] Dark cyberpunk terminal theme

## What's Been Implemented (December 2025)
- **Backend**: FastAPI with paramiko SSH integration
  - Server CRUD endpoints (`/api/servers`)
  - PiVPN command endpoints (`/api/pivpn/*`)
  - Command logging (`/api/logs`)
  - Connection testing
- **Frontend**: React with cyberpunk theme
  - Dashboard with command center
  - Profiles management page
  - Server configuration page
  - Command logs page
  - Terminal output component
  - Server selector dropdown

## Prioritized Backlog
### P0 (Critical)
- ✅ Core PiVPN operations (add, remove, list)
- ✅ Server management UI
- ✅ SSH connection handling

### P1 (High)
- [ ] Profile config file download
- [ ] Batch profile operations
- [ ] Server health monitoring

### P2 (Medium)
- [ ] User authentication
- [ ] Scheduled profile creation
- [ ] Export/import server configs

## Next Tasks
1. Add profile config download (`.conf` file)
2. Implement profile enable/disable toggle
3. Add server connection health check on dashboard
4. Consider adding authentication for production use
