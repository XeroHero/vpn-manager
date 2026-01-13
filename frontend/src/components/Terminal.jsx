import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

export default function Terminal({ 
  logs = [], 
  isLoading = false, 
  title = "TERMINAL OUTPUT",
  className = ""
}) {
  const terminalRef = useRef(null);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'text-cyber-primary';
      case 'error': return 'text-red-500';
      case 'running': return 'text-yellow-500';
      default: return 'text-cyber-text-secondary';
    }
  };

  return (
    <div className={`terminal-window flex flex-col ${className}`} data-testid="terminal-window">
      {/* Terminal Header */}
      <div className="terminal-header flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="terminal-dot terminal-dot-red" />
          <div className="terminal-dot terminal-dot-yellow" />
          <div className="terminal-dot terminal-dot-green" />
        </div>
        <span className="text-xs text-cyber-text-muted font-mono uppercase tracking-wider">
          {title}
        </span>
        <div className="w-16" /> {/* Spacer for centering */}
      </div>

      {/* Terminal Content */}
      <div 
        ref={terminalRef}
        className="flex-1 p-4 overflow-y-auto terminal-scroll bg-black min-h-[300px] max-h-[500px]"
        data-testid="terminal-output"
      >
        {logs.length === 0 && !isLoading ? (
          <div className="text-cyber-text-muted text-sm">
            <span className="text-cyber-primary">$</span> Awaiting commands...
            <span className="typing-cursor" />
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log, index) => (
              <div key={log.id || index} className="font-mono text-sm">
                {/* Command line */}
                <div className="flex items-start gap-2 mb-1">
                  <span className="text-cyber-text-muted text-xs">
                    [{formatTimestamp(log.timestamp)}]
                  </span>
                  <span className="text-cyber-secondary">
                    {log.server_name || 'local'}
                  </span>
                  <span className="text-cyber-text-muted">$</span>
                  <span className="text-cyber-accent">{log.command}</span>
                </div>
                
                {/* Output */}
                <div className={`pl-4 whitespace-pre-wrap ${getStatusColor(log.status)}`}>
                  {log.output || 'No output'}
                </div>
                
                {/* Status indicator */}
                <div className="pl-4 mt-1">
                  <span className={`text-xs uppercase tracking-wider ${getStatusColor(log.status)}`}>
                    [{log.status}]
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-cyber-primary mt-2">
            <Loader2 className="w-4 h-4 spinner" />
            <span className="text-sm">Executing command...</span>
          </div>
        )}
      </div>

      {/* Terminal Footer */}
      <div className="px-4 py-2 border-t border-cyber-border bg-cyber-surface-highlight">
        <div className="flex items-center justify-between text-xs text-cyber-text-muted">
          <span>{logs.length} command(s) logged</span>
          <span className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-cyber-primary" />
            Ready
          </span>
        </div>
      </div>
    </div>
  );
}
