import React, { useState, useEffect, useCallback } from 'react';
import {
    Github, Search, Plus, Trash2, RefreshCw,
    CheckCircle2, XCircle, AlertCircle, ExternalLink,
    Lock, Globe, ChevronRight, FolderGit2, X,
} from 'lucide-react';
import { useAuth, useUser } from '@clerk/clerk-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Integration {
    id: string;
    provider: string;
    accountName: string;
    repoCount: number;
    isActive: boolean;
}

interface MonitoredProject {
    id: string;
    name: string;
    fullName: string;
    provider: string;
    defaultBranch: string;
    description: string | null;
    avatarUrl: string | null;
    integration: { accountName: string; provider: string };
    _count: { pipelines: number };
}

interface AvailableRepo {
    externalId: string;
    name: string;
    fullName: string;
    description: string | null;
    defaultBranch: string;
    avatarUrl: string | null;
    isPrivate: boolean;
    lastActivity: string | null;
    isMonitored: boolean;
}

// ─── Provider Config ──────────────────────────────────────────────────────────

const PROVIDERS = [
    {
        id:       'GITHUB',
        name:     'GitHub',
        clerkKey: 'oauth_github',
        Icon:     Github,
        color:    'text-white',
        activeBg: 'bg-gray-800',
        border:   'border-gray-700',
    },
    {
        id:       'GITLAB',
        name:     'GitLab',
        clerkKey: 'oauth_gitlab',
        Icon:     FolderGit2,
        color:    'text-orange-400',
        activeBg: 'bg-orange-500/10',
        border:   'border-orange-500/20',
    },
    {
        id:       'BITBUCKET',
        name:     'Bitbucket',
        clerkKey: 'oauth_bitbucket',
        Icon:     FolderGit2,
        color:    'text-blue-400',
        activeBg: 'bg-blue-500/10',
        border:   'border-blue-500/20',
    },
];

// ─── Simple Toast Hook ────────────────────────────────────────────────────────

const useToast = () => {
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
    const show = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };
    return { toast, show };
};

// ─── Browse Repos Modal ───────────────────────────────────────────────────────

interface BrowseModalProps {
    integration: Integration;
    authToken: string;
    onClose: () => void;
    onAdded: () => void;
}

const BrowseModal: React.FC<BrowseModalProps> = ({ integration, authToken, onClose, onAdded }) => {
    const [repos, setRepos]       = useState<AvailableRepo[]>([]);
    const [loading, setLoading]   = useState(true);
    const [search, setSearch]     = useState('');
    const [pending, setPending]   = useState<string | null>(null);
    const [error, setError]       = useState<string | null>(null);
    const { show } = useToast();

    const provider = PROVIDERS.find((p) => p.id === integration.provider);

    const fetchRepos = async () => {
        setLoading(true); setError(null);
        try {
            const res = await axios.get(
                `${API_URL}/api/integrations/${integration.id}/repos`,
                { headers: { Authorization: `Bearer ${authToken}` } },
            );
            if (res.data.success) setRepos(res.data.data);
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to load repos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchRepos(); }, []);

    const handleAdd = async (repo: AvailableRepo) => {
        setPending(repo.externalId);
        try {
            await axios.post(`${API_URL}/api/monitored-projects`, {
                integrationId: integration.id,
                externalId:    repo.externalId,
                name:          repo.name,
                fullName:      repo.fullName,
                defaultBranch: repo.defaultBranch,
                description:   repo.description,
                avatarUrl:     repo.avatarUrl,
            }, { headers: { Authorization: `Bearer ${authToken}` } });
            setRepos((prev) => prev.map((r) => r.externalId === repo.externalId ? { ...r, isMonitored: true } : r));
            onAdded();
        } catch (err: any) {
            show(err?.response?.data?.error || 'Failed to add', 'error');
        } finally {
            setPending(null);
        }
    };

    const handleRemove = async (repo: AvailableRepo) => {
        setPending(repo.externalId);
        try {
            const mpRes = await axios.get(`${API_URL}/api/monitored-projects`, {
                headers: { Authorization: `Bearer ${authToken}` },
            });
            const mp = (mpRes.data.data as any[]).find(
                (p) => p.integration?.provider === integration.provider && p.fullName === repo.fullName,
            );
            if (mp) {
                await axios.delete(`${API_URL}/api/monitored-projects/${mp.id}`, {
                    headers: { Authorization: `Bearer ${authToken}` },
                });
            }
            setRepos((prev) => prev.map((r) => r.externalId === repo.externalId ? { ...r, isMonitored: false } : r));
            onAdded();
        } catch (err: any) {
            show(err?.response?.data?.error || 'Failed to remove', 'error');
        } finally {
            setPending(null);
        }
    };

    const filtered = repos.filter((r) =>
        !search ||
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.fullName.toLowerCase().includes(search.toLowerCase()),
    );

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
                    <div>
                        <h2 className="text-white font-bold text-lg">Browse {provider?.name} Repos</h2>
                        <p className="text-gray-400 text-sm mt-0.5">
                            Connected as <span className="text-white font-medium">@{integration.accountName}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Search */}
                <div className="px-6 py-3 border-b border-slate-800">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search repos..."
                            autoFocus
                            className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="p-4 space-y-2">
                            {[1,2,3,4,5].map((i) => <div key={i} className="h-14 bg-slate-800 rounded-lg animate-pulse" />)}
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center py-16 px-6 text-center">
                            <AlertCircle className="w-10 h-10 text-red-400 mb-3" />
                            <p className="text-red-400 font-medium">{error}</p>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="flex flex-col items-center py-16 text-gray-500">
                            <FolderGit2 className="w-10 h-10 mb-3" />
                            <p>{search ? 'No repos match your search' : 'No repos found'}</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-800">
                            {filtered.map((repo) => (
                                <div key={repo.externalId} className="flex items-center gap-4 px-6 py-3 hover:bg-slate-800/50 transition-colors">
                                    {repo.avatarUrl
                                        ? <img src={repo.avatarUrl} alt="" className="w-8 h-8 rounded-full shrink-0" />
                                        : <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center shrink-0">
                                            <FolderGit2 className="w-4 h-4 text-gray-400" />
                                          </div>
                                    }
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-white font-medium text-sm truncate">{repo.fullName}</span>
                                            {repo.isPrivate
                                                ? <Lock className="w-3 h-3 text-gray-500 shrink-0" />
                                                : <Globe className="w-3 h-3 text-gray-500 shrink-0" />
                                            }
                                        </div>
                                        {repo.description && (
                                            <p className="text-gray-500 text-xs truncate">{repo.description}</p>
                                        )}
                                    </div>
                                    <div className="shrink-0">
                                        {repo.isMonitored ? (
                                            <button
                                                onClick={() => handleRemove(repo)}
                                                disabled={pending === repo.externalId}
                                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-md hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 transition-all group disabled:opacity-50"
                                            >
                                                {pending === repo.externalId
                                                    ? <RefreshCw className="w-3 h-3 animate-spin" />
                                                    : <><CheckCircle2 className="w-3 h-3 group-hover:hidden" /><Trash2 className="w-3 h-3 hidden group-hover:block" /></>
                                                }
                                                <span className="group-hover:hidden">Monitored</span>
                                                <span className="hidden group-hover:inline">Remove</span>
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleAdd(repo)}
                                                disabled={pending === repo.externalId}
                                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-400 bg-violet-500/10 border border-violet-500/30 rounded-md hover:bg-violet-500/20 transition-colors disabled:opacity-50"
                                            >
                                                {pending === repo.externalId
                                                    ? <RefreshCw className="w-3 h-3 animate-spin" />
                                                    : <Plus className="w-3 h-3" />
                                                }
                                                Add
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3 border-t border-slate-800 flex items-center justify-between">
                    <p className="text-xs text-gray-500">
                        {repos.filter((r) => r.isMonitored).length} / {repos.length} monitored
                    </p>
                    <button onClick={onClose}
                        className="px-4 py-1.5 text-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-md transition-colors">
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};

// ─── Integrations Page ────────────────────────────────────────────────────────

const IntegrationsPage: React.FC = () => {
    const { getToken }               = useAuth();
    const { user, isLoaded }         = useUser();
    const { toast, show: showToast } = useToast();

    const [integrations, setIntegrations]           = useState<Integration[]>([]);
    const [monitoredProjects, setMonitoredProjects] = useState<MonitoredProject[]>([]);
    const [loading, setLoading]                     = useState(true);
    const [syncing, setSyncing]                     = useState(false);
    const [connecting, setConnecting]               = useState<string | null>(null);
    const [removingId, setRemovingId]               = useState<string | null>(null);
    const [browseModal, setBrowseModal]             = useState<{ integration: Integration; token: string } | null>(null);

    // ── SSO redirect callback ─────────────────────────────────────────────
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('connected') === 'true') {
            window.history.replaceState({}, '', '/integrations');
            fetchAll(true).then(() => showToast('Account connected!'));
        }
    }, []);

    // ── Fetch all data ─────────────────────────────────────────────────────
    const fetchAll = useCallback(async (forceSync = false) => {
        setLoading(true);
        try {
            const token = await getToken();
            const h     = { Authorization: `Bearer ${token}` };
            const [intRes, mpRes] = await Promise.all([
                axios.get(`${API_URL}/api/integrations${forceSync ? '?sync=true' : ''}`, { headers: h }),
                axios.get(`${API_URL}/api/monitored-projects`, { headers: h }),
            ]);
            if (intRes.data.success) setIntegrations(intRes.data.data);
            if (mpRes.data.success)  setMonitoredProjects(mpRes.data.data);
        } catch (err) {
            console.error('fetchAll error:', err);
        } finally {
            setLoading(false);
        }
    }, [getToken]);

    useEffect(() => { if (isLoaded) fetchAll(); }, [isLoaded, fetchAll]);

    // ── Connect platform ───────────────────────────────────────────────────
    const handleConnect = async (clerkKey: string, name: string) => {
        if (!user) return;
        setConnecting(clerkKey);
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ext = await (user as any).createExternalAccount({
                strategy:    clerkKey,
                redirectUrl: `${window.location.origin}/sso-callback`,
            });
            const url = ext.verification?.externalVerificationRedirectURL?.toString();
            if (url) window.location.href = url;
            else throw new Error('No redirect URL');
        } catch (err: any) {
            showToast(err?.errors?.[0]?.longMessage || `Failed to connect ${name}`, 'error');
            setConnecting(null);
        }
    };

    // ── Sync integration tokens ────────────────────────────────────────────
    const handleSync = async () => {
        setSyncing(true);
        try {
            const token = await getToken();
            const res   = await axios.post(`${API_URL}/api/integrations/sync`, {}, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) { setIntegrations(res.data.data); showToast('Synced!'); }
        } catch { showToast('Sync failed', 'error'); }
        finally { setSyncing(false); }
    };

    // ── Open browse modal ──────────────────────────────────────────────────
    const openBrowse = async (integration: Integration) => {
        const token = await getToken();
        setBrowseModal({ integration, token: token ?? '' });
    };

    // ── Remove monitored project ───────────────────────────────────────────
    const handleRemove = async (id: string, name: string) => {
        setRemovingId(id);
        try {
            const token = await getToken();
            await axios.delete(`${API_URL}/api/monitored-projects/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setMonitoredProjects((prev) => prev.filter((p) => p.id !== id));
            showToast(`Stopped monitoring ${name}`);
        } catch { showToast('Failed to remove', 'error'); }
        finally { setRemovingId(null); }
    };

    // Clerk gives us the ground-truth for which providers are connected
    const clerkProviders = new Set<string>(
        (user?.externalAccounts ?? []).map((a) => a.provider as string),
    );
    const getDbIntegration = (provider: string) =>
        integrations.find((i) => i.provider === provider && i.isActive);

    return (
        <div className="p-6 max-w-5xl mx-auto">
            {/* Toast */}
            {toast && (
                <div className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-xl text-sm font-medium
                    ${toast.type === 'error'
                        ? 'bg-red-500/20 border border-red-500/40 text-red-300'
                        : 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'}`}>
                    {toast.type === 'error' ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    {toast.msg}
                </div>
            )}

            {/* Browse Modal */}
            {browseModal && (
                <BrowseModal
                    integration={browseModal.integration}
                    authToken={browseModal.token}
                    onClose={() => setBrowseModal(null)}
                    onAdded={() => fetchAll()}
                />
            )}

            {/* Header */}
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Integrations</h1>
                    <p className="text-gray-400 text-sm">Connect platforms, then choose which repos to monitor</p>
                </div>
                <button onClick={handleSync} disabled={syncing}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-md text-sm disabled:opacity-50 transition-colors">
                    <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing...' : 'Sync tokens'}
                </button>
            </div>

            {/* ── Step 1: Connect Platforms ───────────────────────────────── */}
            <section className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-violet-600 flex items-center justify-center text-xs font-bold text-white">1</div>
                    <h2 className="text-lg font-semibold text-white">Connect Platforms</h2>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                    {PROVIDERS.map((prov) => {
                        const clerkKey         = prov.clerkKey.replace('oauth_', '');
                        const isClerkConnected = clerkProviders.has(clerkKey);
                        const dbInt            = getDbIntegration(prov.id);
                        const isConnected      = isClerkConnected || !!dbInt;
                        const isConnecting     = connecting === prov.clerkKey;
                        const { Icon }         = prov;

                        return (
                            <div key={prov.id}
                                className={`p-5 rounded-xl border transition-all ${isConnected ? `${prov.activeBg} ${prov.border}` : 'bg-slate-900 border-slate-800'}`}>
                                <div className="flex items-center justify-between mb-4">
                                    <div className={`w-11 h-11 rounded-lg flex items-center justify-center border ${prov.border} ${isConnected ? prov.activeBg : 'bg-slate-800'}`}>
                                        <Icon className={`w-6 h-6 ${isConnected ? prov.color : 'text-gray-500'}`} />
                                    </div>
                                    {isConnected
                                        ? <span className="flex items-center gap-1 text-xs font-medium text-emerald-400"><CheckCircle2 className="w-3.5 h-3.5" /> Connected</span>
                                        : <span className="text-xs text-gray-500">Not connected</span>
                                    }
                                </div>

                                <h3 className="text-white font-semibold mb-0.5">{prov.name}</h3>
                                <p className="text-xs text-gray-400 mb-4">
                                    {isConnected && dbInt ? `@${dbInt.accountName}` : `Sign in with ${prov.name}`}
                                </p>

                                {isConnected ? (
                                    <button onClick={() => dbInt && openBrowse(dbInt)} disabled={!dbInt}
                                        className="w-full flex items-center justify-center gap-2 py-2 text-sm font-semibold bg-violet-600 hover:bg-violet-700 text-white rounded-md transition-colors disabled:opacity-40">
                                        <FolderGit2 className="w-4 h-4" /> Browse Repos
                                    </button>
                                ) : (
                                    <button onClick={() => handleConnect(prov.clerkKey, prov.name)} disabled={!!isConnecting}
                                        className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors disabled:opacity-50">
                                        {isConnecting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                        {isConnecting ? 'Connecting...' : `Connect ${prov.name}`}
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ── Step 2: Monitored Projects ──────────────────────────────── */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-violet-600 flex items-center justify-center text-xs font-bold text-white">2</div>
                    <h2 className="text-lg font-semibold text-white">Monitored Projects</h2>
                    {monitoredProjects.length > 0 && (
                        <span className="text-xs text-gray-400 bg-slate-800 px-2 py-0.5 rounded-full">{monitoredProjects.length}</span>
                    )}
                </div>

                {loading ? (
                    <div className="space-y-3">
                        {[1,2,3].map((i) => <div key={i} className="h-16 bg-slate-900 border border-slate-800 rounded-lg animate-pulse" />)}
                    </div>
                ) : monitoredProjects.length === 0 ? (
                    <div className="text-center py-14 bg-slate-900/50 border border-dashed border-slate-700 rounded-xl">
                        <FolderGit2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                        <h3 className="text-white font-medium mb-2">No repos monitored yet</h3>
                        <p className="text-gray-500 text-sm mb-5">
                            Connect a platform above, then click <strong className="text-gray-300">Browse Repos</strong> to add projects
                        </p>
                        <div className="flex items-center justify-center gap-2 text-xs text-gray-600">
                            <span className="text-violet-400">① Connect Platform</span>
                            <ChevronRight className="w-3 h-3" />
                            <span>② Browse Repos → Add</span>
                            <ChevronRight className="w-3 h-3" />
                            <span>③ Pipelines auto‑sync</span>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {monitoredProjects.map((project) => {
                            const prov = PROVIDERS.find((p) => p.id === project.provider);
                            const Icon = prov?.Icon ?? FolderGit2;
                            return (
                                <div key={project.id}
                                    className="flex items-center gap-4 p-4 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors">
                                    {project.avatarUrl
                                        ? <img src={project.avatarUrl} alt="" className="w-9 h-9 rounded-full shrink-0" />
                                        : <div className="w-9 h-9 bg-slate-800 rounded-full flex items-center justify-center shrink-0">
                                            <Icon className={`w-5 h-5 ${prov?.color ?? 'text-gray-400'}`} />
                                          </div>
                                    }
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-white font-medium text-sm">{project.fullName}</span>
                                            <span className={`text-xs px-1.5 py-0.5 rounded ${prov?.activeBg ?? 'bg-slate-800'} ${prov?.color ?? 'text-gray-400'}`}>
                                                {prov?.name ?? project.provider}
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            branch: {project.defaultBranch} · {project._count.pipelines} pipeline(s)
                                            {project.description && ` · ${project.description}`}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        <a href={`https://github.com/${project.fullName}`} target="_blank" rel="noopener noreferrer"
                                            className="text-gray-500 hover:text-white transition-colors" title="View on platform">
                                            <ExternalLink className="w-4 h-4" />
                                        </a>
                                        <button onClick={() => handleRemove(project.id, project.fullName)} disabled={removingId === project.id}
                                            title="Stop monitoring" className="text-gray-500 hover:text-red-400 transition-colors disabled:opacity-40">
                                            {removingId === project.id
                                                ? <RefreshCw className="w-4 h-4 animate-spin" />
                                                : <Trash2 className="w-4 h-4" />
                                            }
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

export default IntegrationsPage;
