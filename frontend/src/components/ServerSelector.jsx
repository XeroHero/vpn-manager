import { useState, useEffect } from "react";
import axios from "axios";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Server, Loader2 } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ServerSelector({ 
  value, 
  onValueChange,
  onConnectionStatus,
  className = "" 
}) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    try {
      const response = await axios.get(`${API}/servers`);
      setServers(response.data);
    } catch (error) {
      console.error("Failed to fetch servers:", error);
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async (serverId) => {
    if (!serverId || !onConnectionStatus) return;
    
    onConnectionStatus('connecting');
    try {
      const response = await axios.post(`${API}/servers/${serverId}/test`);
      onConnectionStatus(response.data.status === 'success' ? 'connected' : 'error');
    } catch (error) {
      onConnectionStatus('error');
    }
  };

  const handleValueChange = (newValue) => {
    onValueChange(newValue);
    testConnection(newValue);
  };

  if (loading) {
    return (
      <div className={`flex items-center gap-2 text-cyber-text-muted ${className}`}>
        <Loader2 className="w-4 h-4 spinner" />
        <span className="text-xs uppercase tracking-wider">Loading servers...</span>
      </div>
    );
  }

  return (
    <Select value={value} onValueChange={handleValueChange}>
      <SelectTrigger 
        className={`bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono text-sm ${className}`}
        data-testid="server-selector"
      >
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-cyber-primary" />
          <SelectValue placeholder="SELECT SERVER" />
        </div>
      </SelectTrigger>
      <SelectContent className="bg-cyber-surface border-cyber-border">
        {servers.length === 0 ? (
          <div className="px-3 py-2 text-xs text-cyber-text-muted">
            No servers configured. Add one in Settings.
          </div>
        ) : (
          servers.map((server) => (
            <SelectItem 
              key={server.id} 
              value={server.id}
              className="font-mono text-sm text-cyber-text-primary hover:bg-cyber-primary/10 focus:bg-cyber-primary/10"
              data-testid={`server-option-${server.name}`}
            >
              <div className="flex items-center gap-2">
                <span className="uppercase">{server.name}</span>
                <span className="text-cyber-text-muted text-xs">
                  ({server.host})
                </span>
              </div>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
