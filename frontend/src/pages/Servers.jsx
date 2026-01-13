import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  Server, 
  Plus, 
  Trash2, 
  Wifi,
  WifiOff,
  Loader2,
  Key,
  Lock
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../components/ui/alert-dialog";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const defaultServers = [
  { name: "Home", host: "", port: 22, username: "pi" },
  { name: "AWS", host: "", port: 22, username: "ubuntu" },
];

export default function Servers() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteServer, setDeleteServer] = useState(null);
  const [testingServer, setTestingServer] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState({});
  
  // Form state
  const [formData, setFormData] = useState({
    name: "",
    host: "",
    port: 22,
    username: "",
    auth_type: "password",
    password: "",
    private_key: ""
  });
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    try {
      const response = await axios.get(`${API}/servers`);
      setServers(response.data);
    } catch (error) {
      toast.error("Failed to fetch servers");
    } finally {
      setLoading(false);
    }
  };

  const handleAddServer = async () => {
    if (!formData.name || !formData.host || !formData.username) {
      toast.error("Please fill in all required fields");
      return;
    }

    setFormLoading(true);
    try {
      const response = await axios.post(`${API}/servers`, formData);
      setServers([...servers, response.data]);
      toast.success(`Server "${formData.name}" added successfully`);
      setAddDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add server");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteServer = async () => {
    if (!deleteServer) return;

    try {
      await axios.delete(`${API}/servers/${deleteServer.id}`);
      setServers(servers.filter(s => s.id !== deleteServer.id));
      toast.success(`Server "${deleteServer.name}" deleted`);
    } catch (error) {
      toast.error("Failed to delete server");
    } finally {
      setDeleteServer(null);
    }
  };

  const handleTestConnection = async (server) => {
    setTestingServer(server.id);
    setConnectionStatus(prev => ({ ...prev, [server.id]: 'testing' }));
    
    try {
      const response = await axios.post(`${API}/servers/${server.id}/test`);
      setConnectionStatus(prev => ({ 
        ...prev, 
        [server.id]: response.data.status === 'success' ? 'connected' : 'error' 
      }));
      
      if (response.data.status === 'success') {
        toast.success(`Connected to ${server.name}: ${response.data.output}`);
      } else {
        toast.error(`Connection failed: ${response.data.output}`);
      }
    } catch (error) {
      setConnectionStatus(prev => ({ ...prev, [server.id]: 'error' }));
      toast.error("Connection test failed");
    } finally {
      setTestingServer(null);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      host: "",
      port: 22,
      username: "",
      auth_type: "password",
      password: "",
      private_key: ""
    });
  };

  const applyTemplate = (template) => {
    setFormData(prev => ({
      ...prev,
      name: template.name,
      port: template.port,
      username: template.username
    }));
  };

  const getConnectionIcon = (serverId) => {
    const status = connectionStatus[serverId];
    if (testingServer === serverId) {
      return <Loader2 className="w-5 h-5 text-cyber-accent spinner" />;
    }
    switch (status) {
      case 'connected':
        return <Wifi className="w-5 h-5 text-cyber-primary" />;
      case 'error':
        return <WifiOff className="w-5 h-5 text-cyber-destructive" />;
      default:
        return <Wifi className="w-5 h-5 text-cyber-text-muted" />;
    }
  };

  return (
    <div className="space-y-6" data-testid="servers-page">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-cyber-secondary/20 border border-cyber-secondary flex items-center justify-center">
            <Server className="w-6 h-6 text-cyber-secondary" />
          </div>
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-cyber-text-primary uppercase tracking-wider">
              Server Configuration
            </h1>
            <p className="text-cyber-text-muted text-sm">
              Configure your VPN server connections
            </p>
          </div>
        </div>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="btn-cyber bg-cyber-primary text-black hover:bg-cyber-primary/90"
              data-testid="btn-add-server"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Server
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-cyber-surface border-cyber-border max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display text-cyber-text-primary uppercase tracking-wider">
                Add New Server
              </DialogTitle>
              <DialogDescription className="text-cyber-text-muted">
                Configure SSH connection to your PiVPN server.
              </DialogDescription>
            </DialogHeader>

            {/* Quick Templates */}
            <div className="flex gap-2 py-2">
              <span className="text-xs text-cyber-text-muted uppercase tracking-wider self-center">
                Templates:
              </span>
              {defaultServers.map((template) => (
                <Button
                  key={template.name}
                  size="sm"
                  variant="outline"
                  onClick={() => applyTemplate(template)}
                  className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight text-xs"
                >
                  {template.name}
                </Button>
              ))}
            </div>

            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                    Server Name *
                  </Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g., Home VPN"
                    className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                    data-testid="input-server-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                    Port
                  </Label>
                  <Input
                    type="number"
                    value={formData.port}
                    onChange={(e) => setFormData({...formData, port: parseInt(e.target.value) || 22})}
                    className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                    data-testid="input-server-port"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                  Host/IP Address *
                </Label>
                <Input
                  value={formData.host}
                  onChange={(e) => setFormData({...formData, host: e.target.value})}
                  placeholder="e.g., 192.168.1.100 or vpn.example.com"
                  className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                  data-testid="input-server-host"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                  Username *
                </Label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  placeholder="e.g., pi or ubuntu"
                  className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                  data-testid="input-server-username"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                  Authentication Type
                </Label>
                <Select 
                  value={formData.auth_type} 
                  onValueChange={(value) => setFormData({...formData, auth_type: value})}
                >
                  <SelectTrigger 
                    className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono"
                    data-testid="select-auth-type"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-cyber-surface border-cyber-border">
                    <SelectItem value="password" className="text-cyber-text-primary">
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Password
                      </div>
                    </SelectItem>
                    <SelectItem value="key" className="text-cyber-text-primary">
                      <div className="flex items-center gap-2">
                        <Key className="w-4 h-4" />
                        SSH Key
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.auth_type === 'password' ? (
                <div className="space-y-2">
                  <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                    Password
                  </Label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    placeholder="Enter SSH password"
                    className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                    data-testid="input-server-password"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                    Private Key (PEM format)
                  </Label>
                  <Textarea
                    value={formData.private_key}
                    onChange={(e) => setFormData({...formData, private_key: e.target.value})}
                    placeholder="-----BEGIN RSA PRIVATE KEY-----..."
                    className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber min-h-[120px] text-xs"
                    data-testid="input-server-private-key"
                  />
                </div>
              )}
            </div>

            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => { setAddDialogOpen(false); resetForm(); }}
                className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleAddServer}
                disabled={formLoading}
                className="bg-cyber-primary text-black hover:bg-cyber-primary/90"
                data-testid="btn-save-server"
              >
                {formLoading ? <Loader2 className="w-4 h-4 spinner mr-2" /> : null}
                Add Server
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Server Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-cyber-primary spinner" />
        </div>
      ) : servers.length === 0 ? (
        <div className="card-cyber bg-cyber-surface p-12 text-center">
          <Server className="w-16 h-16 mx-auto text-cyber-text-muted mb-4" />
          <h3 className="text-lg font-display text-cyber-text-primary uppercase tracking-wider mb-2">
            No Servers Configured
          </h3>
          <p className="text-cyber-text-muted text-sm mb-4">
            Add your first VPN server to get started.
          </p>
          <Button 
            onClick={() => setAddDialogOpen(true)}
            className="bg-cyber-primary text-black hover:bg-cyber-primary/90"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Server
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {servers.map((server) => (
            <div 
              key={server.id} 
              className="card-cyber bg-cyber-surface p-6"
              data-testid={`server-card-${server.name}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-cyber-secondary/20 border border-cyber-secondary flex items-center justify-center">
                    <Server className="w-5 h-5 text-cyber-secondary" />
                  </div>
                  <div>
                    <h3 className="font-display text-cyber-text-primary uppercase tracking-wider">
                      {server.name}
                    </h3>
                    <p className="text-xs text-cyber-text-muted font-mono">
                      {server.host}:{server.port}
                    </p>
                  </div>
                </div>
                {getConnectionIcon(server.id)}
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-cyber-text-muted uppercase text-xs tracking-wider">User</span>
                  <span className="text-cyber-text-primary font-mono">{server.username}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-cyber-text-muted uppercase text-xs tracking-wider">Auth</span>
                  <span className="text-cyber-text-primary font-mono capitalize">{server.auth_type}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => handleTestConnection(server)}
                  disabled={testingServer === server.id}
                  className="flex-1 bg-cyber-surface-highlight border border-cyber-border text-cyber-text-primary hover:bg-cyber-primary/10 hover:border-cyber-primary"
                  data-testid={`btn-test-${server.name}`}
                >
                  {testingServer === server.id ? (
                    <Loader2 className="w-4 h-4 spinner mr-2" />
                  ) : (
                    <Wifi className="w-4 h-4 mr-2" />
                  )}
                  Test
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDeleteServer(server)}
                  className="text-cyber-destructive hover:bg-cyber-destructive/10"
                  data-testid={`btn-delete-${server.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteServer} onOpenChange={() => setDeleteServer(null)}>
        <AlertDialogContent className="bg-cyber-surface border-cyber-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-cyber-text-primary uppercase tracking-wider">
              Delete Server
            </AlertDialogTitle>
            <AlertDialogDescription className="text-cyber-text-muted">
              Are you sure you want to delete "{deleteServer?.name}"? 
              This will remove all associated configuration.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteServer}
              className="bg-cyber-destructive text-white hover:bg-cyber-destructive/90"
              data-testid="btn-confirm-delete-server"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
