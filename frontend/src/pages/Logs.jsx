import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  History, 
  Trash2, 
  RefreshCw,
  Loader2,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
import { Button } from "../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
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
import ServerSelector from "../components/ServerSelector";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Logs() {
  const [selectedServer, setSelectedServer] = useState("");
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [expandedLog, setExpandedLog] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = selectedServer ? { server_id: selectedServer } : {};
      const response = await axios.get(`${API}/logs`, { params });
      setLogs(response.data);
    } catch (error) {
      toast.error("Failed to fetch logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [selectedServer]);

  const handleClearLogs = async () => {
    try {
      const params = selectedServer ? { server_id: selectedServer } : {};
      await axios.delete(`${API}/logs`, { params });
      setLogs([]);
      toast.success("Logs cleared successfully");
    } catch (error) {
      toast.error("Failed to clear logs");
    } finally {
      setClearDialogOpen(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "-";
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-cyber-primary" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-cyber-destructive" />;
      case 'running':
        return <Clock className="w-4 h-4 text-cyber-accent animate-pulse" />;
      default:
        return <Clock className="w-4 h-4 text-cyber-text-muted" />;
    }
  };

  const getStatusBadge = (status) => {
    const baseClass = "px-2 py-1 text-xs uppercase tracking-wider";
    switch (status) {
      case 'success':
        return `${baseClass} badge-success`;
      case 'error':
        return `${baseClass} badge-error`;
      case 'running':
        return `${baseClass} badge-warning`;
      default:
        return `${baseClass} bg-cyber-surface border border-cyber-border text-cyber-text-muted`;
    }
  };

  return (
    <div className="space-y-6" data-testid="logs-page">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-cyber-accent/20 border border-cyber-accent flex items-center justify-center">
            <History className="w-6 h-6 text-cyber-accent" />
          </div>
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-cyber-text-primary uppercase tracking-wider">
              Command Logs
            </h1>
            <p className="text-cyber-text-muted text-sm">
              View history of executed commands
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ServerSelector 
            value={selectedServer}
            onValueChange={setSelectedServer}
            className="w-48"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight"
            data-testid="btn-refresh-logs"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'spinner' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setClearDialogOpen(true)}
            disabled={logs.length === 0}
            className="border-cyber-destructive/50 text-cyber-destructive hover:bg-cyber-destructive/10"
            data-testid="btn-clear-logs"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="card-cyber bg-cyber-surface overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 mx-auto text-cyber-primary spinner mb-4" />
            <p className="text-cyber-text-secondary">Loading logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <History className="w-12 h-12 mx-auto text-cyber-text-muted mb-4" />
            <p className="text-cyber-text-secondary">No command logs found</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-cyber-border hover:bg-transparent">
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono w-12">
                  Status
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Timestamp
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Server
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Command
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Output
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log, index) => (
                <TableRow 
                  key={log.id || index} 
                  className="border-cyber-border table-row-cyber cursor-pointer"
                  onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                  data-testid={`log-row-${index}`}
                >
                  <TableCell>
                    {getStatusIcon(log.status)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-cyber-text-secondary whitespace-nowrap">
                    {formatTimestamp(log.timestamp)}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-cyber-secondary">
                    {log.server_name}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-cyber-accent max-w-xs">
                    <code className="bg-cyber-bg px-2 py-1">
                      {log.command}
                    </code>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-cyber-text-muted max-w-md">
                    {expandedLog === log.id ? (
                      <pre className="whitespace-pre-wrap bg-black p-3 border border-cyber-border mt-2 max-h-48 overflow-y-auto">
                        {log.output || 'No output'}
                      </pre>
                    ) : (
                      <span className="truncate block max-w-xs">
                        {log.output?.substring(0, 50) || 'No output'}
                        {log.output?.length > 50 ? '...' : ''}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-cyber bg-cyber-surface p-4 text-center">
          <p className="text-2xl font-bold text-cyber-text-primary">{logs.length}</p>
          <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Total Commands</p>
        </div>
        <div className="card-cyber bg-cyber-surface p-4 text-center">
          <p className="text-2xl font-bold text-cyber-primary">
            {logs.filter(l => l.status === 'success').length}
          </p>
          <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Successful</p>
        </div>
        <div className="card-cyber bg-cyber-surface p-4 text-center">
          <p className="text-2xl font-bold text-cyber-destructive">
            {logs.filter(l => l.status === 'error').length}
          </p>
          <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Errors</p>
        </div>
        <div className="card-cyber bg-cyber-surface p-4 text-center">
          <p className="text-2xl font-bold text-cyber-secondary">
            {new Set(logs.map(l => l.server_name)).size}
          </p>
          <p className="text-xs text-cyber-text-muted uppercase tracking-wider">Servers Used</p>
        </div>
      </div>

      {/* Clear Logs Confirmation */}
      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent className="bg-cyber-surface border-cyber-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-cyber-text-primary uppercase tracking-wider">
              Clear Logs
            </AlertDialogTitle>
            <AlertDialogDescription className="text-cyber-text-muted">
              Are you sure you want to clear all command logs? 
              {selectedServer && " (Only logs for the selected server will be cleared.)"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearLogs}
              className="bg-cyber-destructive text-white hover:bg-cyber-destructive/90"
              data-testid="btn-confirm-clear-logs"
            >
              Clear Logs
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
