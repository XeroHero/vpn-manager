import { useState } from "react";
import { Outlet, NavLink, useLocation } from "react-router-dom";
import { 
  Terminal, 
  Server, 
  Users, 
  History, 
  Shield, 
  Menu,
  X,
  Activity
} from "lucide-react";
import { Button } from "./ui/button";

const navItems = [
  { path: "/", icon: Terminal, label: "COMMAND CENTER" },
  { path: "/profiles", icon: Users, label: "PROFILES" },
  { path: "/servers", icon: Server, label: "SERVERS" },
  { path: "/logs", icon: History, label: "LOGS" },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-cyber-bg">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-cyber-surface border-r border-cyber-border transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-cyber-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyber-primary/20 border border-cyber-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-cyber-primary" />
            </div>
            <div>
              <h1 className="font-display text-sm font-bold text-cyber-text-primary tracking-wider uppercase">
                PiVPN
              </h1>
              <p className="text-[10px] text-cyber-text-muted tracking-widest uppercase">
                Command Center
              </p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden text-cyber-text-secondary"
            onClick={() => setSidebarOpen(false)}
            data-testid="sidebar-close-btn"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                className={`flex items-center gap-3 px-4 py-3 text-xs font-mono tracking-wider transition-all ${
                  isActive 
                    ? 'bg-cyber-primary/10 text-cyber-primary border-l-2 border-cyber-primary' 
                    : 'text-cyber-text-secondary hover:bg-cyber-primary/5 hover:text-cyber-text-primary border-l-2 border-transparent'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* System Status */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-cyber-border">
          <div className="flex items-center gap-2 text-xs text-cyber-text-muted">
            <Activity className="w-3 h-3 text-cyber-primary" />
            <span className="uppercase tracking-wider">System Online</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-cyber-surface border-b border-cyber-border flex items-center justify-between px-4 lg:px-6">
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden text-cyber-text-secondary"
            onClick={() => setSidebarOpen(true)}
            data-testid="sidebar-open-btn"
          >
            <Menu className="w-5 h-5" />
          </Button>
          
          <div className="flex items-center gap-4 ml-auto">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-cyber-bg border border-cyber-border">
              <div className="w-2 h-2 rounded-full bg-cyber-primary shadow-[0_0_10px_#22c55e]" />
              <span className="text-xs font-mono text-cyber-text-secondary uppercase tracking-wider">
                Connected
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
