import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  Users, 
  Trash2, 
  Ban,
  QrCode,
  RefreshCw,
  Loader2,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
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

export default function Profiles() {
  const [selectedServer, setSelectedServer] = useState("");
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteProfile, setDeleteProfile] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchProfiles = async () => {
    if (!selectedServer) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${API}/pivpn/${selectedServer}/list`);
      setProfiles(response.data.profiles || []);
    } catch (error) {
      toast.error("Failed to fetch profiles");
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedServer) {
      fetchProfiles();
    }
  }, [selectedServer]);

  const handleRemoveProfile = async () => {
    if (!deleteProfile) return;
    
    setActionLoading(true);
    try {
      const response = await axios.post(`${API}/pivpn/remove`, {
        server_id: selectedServer,
        profile_name: deleteProfile.name
      });
      
      if (response.data.status === "success") {
        toast.success(`Profile "${deleteProfile.name}" removed`);
        fetchProfiles();
      } else {
        toast.error("Failed to remove profile");
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to remove profile");
    } finally {
      setActionLoading(false);
      setDeleteProfile(null);
    }
  };

  const handleRevokeProfile = async (profile) => {
    setActionLoading(true);
    try {
      const response = await axios.post(`${API}/pivpn/revoke`, {
        server_id: selectedServer,
        profile_name: profile.name
      });
      
      if (response.data.status === "success") {
        toast.success(`Profile "${profile.name}" revoked`);
        fetchProfiles();
      } else {
        toast.error("Failed to revoke profile");
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to revoke profile");
    } finally {
      setActionLoading(false);
    }
  };

  const handleGetQR = async (profile) => {
    try {
      const response = await axios.post(`${API}/pivpn/qr`, {
        server_id: selectedServer,
        profile_name: profile.name
      });
      
      toast.success("QR code generated - check terminal output");
    } catch (error) {
      toast.error("Failed to generate QR code");
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="w-4 h-4 text-cyber-primary" />;
      case 'revoked':
        return <XCircle className="w-4 h-4 text-cyber-destructive" />;
      case 'invalid':
        return <AlertCircle className="w-4 h-4 text-cyber-accent" />;
      default:
        return <AlertCircle className="w-4 h-4 text-cyber-text-muted" />;
    }
  };

  const getStatusBadge = (status) => {
    const baseClass = "px-2 py-1 text-xs uppercase tracking-wider";
    switch (status) {
      case 'valid':
        return `${baseClass} badge-success`;
      case 'revoked':
        return `${baseClass} badge-error`;
      case 'invalid':
        return `${baseClass} badge-warning`;
      default:
        return `${baseClass} bg-cyber-surface border border-cyber-border text-cyber-text-muted`;
    }
  };

  const filteredProfiles = profiles.filter(profile => 
    profile.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6" data-testid="profiles-page">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-cyber-primary/20 border border-cyber-primary flex items-center justify-center">
            <Users className="w-6 h-6 text-cyber-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-cyber-text-primary uppercase tracking-wider">
              VPN Profiles
            </h1>
            <p className="text-cyber-text-muted text-sm">
              Manage client profiles on your VPN server
            </p>
          </div>
        </div>

        <ServerSelector 
          value={selectedServer}
          onValueChange={setSelectedServer}
          className="w-64"
        />
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-text-muted" />
          <Input
            placeholder="Search profiles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-cyber-bg border-cyber-border text-cyber-text-primary font-mono input-cyber"
            data-testid="search-profiles"
          />
        </div>
        <Button
          onClick={fetchProfiles}
          disabled={!selectedServer || loading}
          className="bg-cyber-surface border border-cyber-border text-cyber-text-primary hover:bg-cyber-surface-highlight"
          data-testid="btn-refresh-profiles"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'spinner' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Profiles Table */}
      <div className="card-cyber bg-cyber-surface overflow-hidden">
        {!selectedServer ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 mx-auto text-cyber-text-muted mb-4" />
            <p className="text-cyber-text-secondary">Select a server to view profiles</p>
          </div>
        ) : loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 mx-auto text-cyber-primary spinner mb-4" />
            <p className="text-cyber-text-secondary">Loading profiles...</p>
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 mx-auto text-cyber-text-muted mb-4" />
            <p className="text-cyber-text-secondary">
              {searchTerm ? "No profiles match your search" : "No profiles found on this server"}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-cyber-border hover:bg-transparent">
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Profile Name
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Status
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono">
                  Raw Output
                </TableHead>
                <TableHead className="text-cyber-text-muted uppercase text-xs tracking-wider font-mono text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProfiles.map((profile, index) => (
                <TableRow 
                  key={profile.name + index} 
                  className="border-cyber-border table-row-cyber"
                  data-testid={`profile-row-${profile.name}`}
                >
                  <TableCell className="font-mono text-cyber-text-primary">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(profile.status)}
                      {profile.name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={getStatusBadge(profile.status)}>
                      {profile.status}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-cyber-text-muted max-w-xs truncate">
                    {profile.raw}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleGetQR(profile)}
                        className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
                        data-testid={`btn-qr-${profile.name}`}
                      >
                        <QrCode className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRevokeProfile(profile)}
                        disabled={profile.status === 'revoked'}
                        className="text-cyber-accent hover:text-yellow-300 hover:bg-yellow-500/10"
                        data-testid={`btn-revoke-${profile.name}`}
                      >
                        <Ban className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteProfile(profile)}
                        className="text-cyber-destructive hover:text-red-300 hover:bg-red-500/10"
                        data-testid={`btn-delete-${profile.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteProfile} onOpenChange={() => setDeleteProfile(null)}>
        <AlertDialogContent className="bg-cyber-surface border-cyber-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-cyber-text-primary uppercase tracking-wider">
              Delete Profile
            </AlertDialogTitle>
            <AlertDialogDescription className="text-cyber-text-muted">
              Are you sure you want to delete the profile "{deleteProfile?.name}"? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-cyber-border text-cyber-text-secondary hover:bg-cyber-surface-highlight">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveProfile}
              disabled={actionLoading}
              className="bg-cyber-destructive text-white hover:bg-cyber-destructive/90"
              data-testid="btn-confirm-delete"
            >
              {actionLoading ? <Loader2 className="w-4 h-4 spinner mr-2" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
