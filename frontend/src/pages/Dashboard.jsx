import { useState, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  Plus, 
  Trash2, 
  List, 
  QrCode,
  Zap,
  Activity,
  Shield,
  Loader2
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Checkbox } from "../components/ui/checkbox";
import ServerSelector from "../components/ServerSelector";
import Terminal from "../components/Terminal";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Dashboard() {
  const [selectedServer, setSelectedServer] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [noPassword, setNoPassword] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [removeProfileName, setRemoveProfileName] = useState("");

  const addLog = useCallback((log) => {
    setLogs(prev => [...prev, { 
      ...log, 
      id: Date.now(),
      timestamp: log.timestamp || new Date().toISOString()
    }]);
  }, []);

  const handleListProfiles = async () => {
    if (!selectedServer) {
      toast.error("Please select a server first");
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.get(`${API}/pivpn/${selectedServer}/list`);
      addLog({
        server_name: "pivpn",
        command: "pivpn -l",
        output: response.data.output,
        status: response.data.status
      });
      
      if (response.data.status === "success") {
        toast.success(`Found ${response.data.profiles?.length || 0} profiles`);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message;
      addLog({
        server_name: "pivpn",
        command: "pivpn -l",
        output: `Error: ${errorMsg}`,
        status: "error"
      });
      toast.error(`Failed to list profiles: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddProfile = async () => {
    if (!selectedServer) {
      toast.error("Please select a server first");
      return;
    }

    if (!newProfileName.trim()) {
      toast.error("Please enter a profile name");
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/pivpn/add`, {
        server_id: selectedServer,
        profile_name: newProfileName.trim(),
        no_password: noPassword
      });
      
      addLog({
        server_name: "pivpn",
        command: response.data.command,
        output: response.data.output,
        status: response.data.status
      });

      if (response.data.status === "success") {
        toast.success(`Profile "${newProfileName}" created successfully`);
        setNewProfileName("");
        setAddDialogOpen(false);
      } else {
        toast.error("Failed to create profile");
      }
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message;
      addLog({
        server_name: "pivpn",
        command: `pivpn add -n ${newProfileName}`,
        output: `Error: ${errorMsg}`,
        status: "error"
      });
      toast.error(`Failed to add profile: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveProfile = async () => {
    if (!selectedServer) {
      toast.error("Please select a server first");
      return;
    }

    if (!removeProfileName.trim()) {
      toast.error("Please enter a profile name");
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/pivpn/remove`, {
        server_id: selectedServer,
        profile_name: removeProfileName.trim()
      });
      
      addLog({
        server_name: "pivpn",
        command: response.data.command,
        output: response.data.output,
        status: response.data.status
      });

      if (response.data.status === "success") {
        toast.success(`Profile "${removeProfileName}" removed successfully`);
        setRemoveProfileName("");
        setRemoveDialogOpen(false);
      } else {
        toast.error("Failed to remove profile");
      }
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message;
      addLog({
        server_name: "pivpn",
        command: `pivpn -r ${removeProfileName}`,
        output: `Error: ${errorMsg}`,
        status: "error"
      });
      toast.error(`Failed to remove profile: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getConnectionStatusStyle = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'bg-cyber-primary shadow-[0_0_10px_#22c55e]';
      case 'connecting':
        return 'bg-yellow-500 animate-pulse';
      case 'error':
        return 'bg-red-500 shadow-[0_0_10px_#ef4444]';
      default:
        return 'bg-cyber-text-muted';
    }
  };

  return (
    <div className="space-y-6" data-testid="dashboard">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-cyber-text-primary uppercase tracking-wider">
            Command Center
          </h1>
          <p className="text-cyber-text-muted text-sm mt-1">
            Manage your PiVPN profiles and execute commands
          </p>
        </div>
        
        {/* Server Selection */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${getConnectionStatusStyle()}`} />
            <span className="text-xs text-cyber-text-muted uppercase tracking-wider">
              {connectionStatus}
            </span>
          </div>
          <ServerSelector 
            value={selectedServer}
            onValueChange={setSelectedServer}
            onConnectionStatus={setConnectionStatus}
            className="w-64"
          />
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-cyber bg-cyber-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyber-primary/20 border border-cyber-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-cyber-primary" />
            </div>
            <div>
              <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Status</p>
              <p className="text-lg font-bold text-cyber-text-primary">
                {selectedServer ? 'Ready' : 'No Server'}
              </p>
            </div>
          </div>
        </div>

        <div className="card-cyber bg-cyber-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyber-secondary/20 border border-cyber-secondary flex items-center justify-center">
              <Activity className="w-5 h-5 text-cyber-secondary" />
            </div>
            <div>
              <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Connection</p>
              <p className="text-lg font-bold text-cyber-text-primary capitalize">
                {connectionStatus}
              </p>
            </div>
          </div>
        </div>

        <div className="card-cyber bg-cyber-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyber-accent/20 border border-cyber-accent flex items-center justify-center">
              <Zap className="w-5 h-5 text-cyber-accent" />
            </div>
            <div>
              <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Commands</p>
              <p className="text-lg font-bold text-cyber-text-primary">{logs.length}</p>
            </div>
          </div>
        </div>

        <div className="card-cyber bg-cyber-surface p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-500/20 border border-purple-500 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Protocol</p>
              <p className="text-lg font-bold text-cyber-text-primary">WireGuard</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* List Profiles */}
        <Button
          onClick={handleListProfiles}
          disabled={!selectedServer || isLoading}
          className="btn-cyber bg-cyber-primary text-black hover:bg-cyber-primary/90 h-auto py-4 flex flex-col items-center gap-2 uppercase tracking-wider font-bold"
          data-testid="btn-list-profiles"
        >
          {isLoading ? (
            <Loader2 className="w-6 h-6 spinner" />
          ) : (
            <List className="w-6 h-6" />
          )}
          <span className="text-xs">List Profiles</span>
        </Button>

        {/* Add Profile Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button
              disabled={!selectedServer}
              className="btn-cyber bg-cyber-secondary text-white hover:bg-cyber-secondary/90 h-auto py-4 flex flex-col items-center gap-2 uppercase tracking-wider font-bold"
              data-testid="btn-add-profile"
            >
              <Plus className="w-6 h-6" />
              <span className="text-xs">Add Profile</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-cyber-surface border-cyber-border">
            <DialogHeader>
              <DialogTitle className="font-display text-cyber-text-primary uppercase tracking-wider">
                Add New Profile
              </DialogTitle>
              <DialogDescription className="text-cyber-text-muted">
                Create a new VPN profile on the selected server.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="profile-name" className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                  Profile Name
                </Label>
                <Input
                  id="profile-name"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="Enter profile name"
                  className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                  data-testid="input-profile-name"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="no-password" 
                  checked={noPassword}
                  onCheckedChange={setNoPassword}
                  className="border-cyber-border data-[state=checked]:bg-cyber-primary data-[state=checked]:border-cyber-primary"
                  data-testid="checkbox-no-password"
                />
                <Label htmlFor="no-password" className="text-cyber-text-secondary text-sm">
                  No password (recommended for WireGuard)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setAddDialogOpen(false)}
                className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleAddProfile}
                disabled={isLoading || !newProfileName.trim()}
                className="bg-cyber-primary text-black hover:bg-cyber-primary/90"
                data-testid="btn-confirm-add-profile"
              >
                {isLoading ? <Loader2 className="w-4 h-4 spinner mr-2" /> : null}
                Create Profile
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Remove Profile Dialog */}
        <Dialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
          <DialogTrigger asChild>
            <Button
              disabled={!selectedServer}
              className="btn-cyber bg-cyber-destructive/20 text-cyber-destructive border border-cyber-destructive hover:bg-cyber-destructive/30 h-auto py-4 flex flex-col items-center gap-2 uppercase tracking-wider font-bold"
              data-testid="btn-remove-profile"
            >
              <Trash2 className="w-6 h-6" />
              <span className="text-xs">Remove Profile</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-cyber-surface border-cyber-border">
            <DialogHeader>
              <DialogTitle className="font-display text-cyber-text-primary uppercase tracking-wider">
                Remove Profile
              </DialogTitle>
              <DialogDescription className="text-cyber-text-muted">
                This will permanently delete the VPN profile.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="remove-profile-name" className="text-cyber-text-secondary uppercase text-xs tracking-wider">
                  Profile Name
                </Label>
                <Input
                  id="remove-profile-name"
                  value={removeProfileName}
                  onChange={(e) => setRemoveProfileName(e.target.value)}
                  placeholder="Enter profile name to remove"
                  className="bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
                  data-testid="input-remove-profile-name"
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setRemoveDialogOpen(false)}
                className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleRemoveProfile}
                disabled={isLoading || !removeProfileName.trim()}
                className="bg-cyber-destructive text-white hover:bg-cyber-destructive/90"
                data-testid="btn-confirm-remove-profile"
              >
                {isLoading ? <Loader2 className="w-4 h-4 spinner mr-2" /> : null}
                Remove Profile
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* QR Code Button */}
        <Button
          disabled={!selectedServer}
          className="btn-cyber bg-purple-500/20 text-purple-400 border border-purple-500 hover:bg-purple-500/30 h-auto py-4 flex flex-col items-center gap-2 uppercase tracking-wider font-bold"
          data-testid="btn-qr-code"
        >
          <QrCode className="w-6 h-6" />
          <span className="text-xs">Get QR Code</span>
        </Button>
      </div>

      {/* Terminal Output */}
      <Terminal 
        logs={logs} 
        isLoading={isLoading}
        title="COMMAND OUTPUT"
        className="h-[400px]"
      />
    </div>
  );
}
