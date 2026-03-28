import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
    GitBranch, CheckCircle2, XCircle, Clock, PlayCircle,
    Plus, RefreshCw, Search, AlertTriangle, ChevronLeft, ChevronRight,
    X, ExternalLink, FolderGit2, Zap
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';
import { useEventStream } from '../hooks/useEventStream';

/**
 * PipelinesPage
 *
 * Fetches real pipeline data from the backend DB (which is synced from GitHub/GitLab).
 * Supports manual re-sync, search filtering, and provider badges.
 */

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const STATUS_CONFIG: Record<string, { icon: any; color: string; bg: string; border: string; label: string }> = {
    SUCCESS:   { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', label: 'Success' },
    FAILURE:   { icon: XCircle,      color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     label: 'Failed'   },
    RUNNING:   { icon: PlayCircle,   color: 'text-yellow-400',  bg: 'bg-yellow-500/10',  border: 'border-yellow-500/30',  label: 'Running'  },
    PENDING:   { icon: Clock,        color: 'text-gray-400',    bg: 'bg-gray-500/10',    border: 'border-gray-500/30',    label: 'Pending'  },
    CANCELLED: { icon: XCircle,      color: 'text-slate-400',   bg: 'bg-slate-700/30',   border: 'border-slate-600',      label: 'Cancelled'},
};

const PROVIDER_BADGE: Record<string, { label: string; color: string }> = {
    GITHUB:    { label: 'GitHub',    color: 'bg-gray-700 text-gray-300' },
    GITLAB:    { label: 'GitLab',    color: 'bg-orange-500/20 text-orange-300' },
    BITBUCKET: { label: 'Bitbucket', color: 'bg-blue-500/20 text-blue-300' },
    JENKINS:   { label: 'Jenkins',   color: 'bg-red-500/20 text-red-300' },
};

const formatDuration = (secs: number | null): string => {
    if (!secs) return '—';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

const formatRelativeTime = (dateStr: string | null): string => {
    if (!dateStr) return '—';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
};

const PipelinesPage: React.FC = () => {
    const { getToken } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    
    // Read ?search= from URL initially if present
    const initialSearch = searchParams.get('search') || '';
    
    const [pipelines, setPipelines] = useState<any[]>([]);
    const [loading, setLoading]     = useState(true);
    const [syncing, setSyncing]     = useState(false);
    const [search,  setSearch]      = useState(initialSearch);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
    const [error,   setError]       = useState<string | null>(null);
    const [showAddModal, setShowAddModal] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 5;

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            // Optional: update URL with the search param to allow sharing/refreshing
            if (search) {
                setSearchParams({ search });
            } else {
                setSearchParams({});
            }
            setCurrentPage(1); // Reset to first page on search
        }, 400);

        return () => clearTimeout(timer);
    }, [search, setSearchParams]);

    const fetchPipelines = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = await getToken();
            const res   = await axios.get(`${API_URL}/api/pipelines`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) setPipelines(res.data.data);
        } catch (err: any) {
            const msg = err?.response?.data?.error || 'Failed to load pipelines';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async () => {
        setSyncing(true);
        setError(null);
        try {
            const token = await getToken();
            const res   = await axios.post(`${API_URL}/api/pipelines/sync`, {}, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) {
                setPipelines(res.data.data);
            }
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Sync failed');
        } finally {
            setSyncing(false);
        }
    };

    useEffect(() => { fetchPipelines(); }, []);

    // Listen for real-time SSE Webhooks
    useEventStream((type) => {
        if (type === 'pipeline.updated') {
            // Re-fetch pipeline list to get fresh status + run logic
            fetchPipelines();
        }
    });

    // Filter pipelines using debouncedSearch
    const filtered = pipelines.filter((p) =>
        debouncedSearch === '' ||
        p.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        p.repoFullName?.toLowerCase().includes(debouncedSearch.toLowerCase())
    );

    // Pagination math
    const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
    const paginatedPipelines = filtered.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    return (
        <div className="p-6">
            {/* Header */}
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Pipelines</h1>
                    <p className="text-gray-400 text-sm">
                        Real CI/CD pipeline data synced from your connected integrations
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleSync}
                        disabled={syncing}
                        title="Sync from GitHub & GitLab"
                        className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-md transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                        {syncing ? 'Syncing...' : 'Sync'}
                    </button>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 rounded-md font-semibold text-white transition-colors"
                    >
                        <Plus className="w-4 h-4" /> Add Pipeline
                    </button>
                </div>
            </div>

            {/* ── Add Pipeline Modal ─────────────────────────────────────────── */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setShowAddModal(false)}
                    />
                    {/* Modal Card */}
                    <div className="relative z-10 w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-gradient-to-r from-violet-600/10 to-transparent">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
                                    <Zap className="w-5 h-5 text-violet-400" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-white">Add a Pipeline</h2>
                                    <p className="text-xs text-gray-400">Connect a repo to start monitoring</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowAddModal(false)}
                                className="p-1.5 text-gray-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="px-6 py-5 space-y-4">
                            <p className="text-sm text-gray-300 leading-relaxed">
                                Pipelines in CI/CD Hub are automatically created when you
                                <strong className="text-white"> sync a monitored repository</strong>.
                                Just connect your git provider, pick a repo, and click Sync.
                            </p>

                            {/* Steps */}
                            {[
                                { icon: FolderGit2, step: '1', title: 'Connect your provider', desc: 'Link GitHub, GitLab, or Bitbucket via OAuth from the Integrations page.' },
                                { icon: Search,     step: '2', title: 'Browse & monitor a repo', desc: 'Open Browse Repos and click + next to any repository you want to track.' },
                                { icon: RefreshCw,  step: '3', title: 'Sync to pull runs', desc: 'Click Sync here (or on the Dashboard). Pipeline runs will appear immediately.' },
                            ].map(({ icon: Icon, step, title, desc }) => (
                                <div key={step} className="flex items-start gap-4 p-4 bg-slate-800/60 border border-slate-700/50 rounded-xl">
                                    <div className="w-8 h-8 rounded-full bg-violet-600/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
                                        <span className="text-xs font-bold text-violet-400">{step}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <Icon className="w-4 h-4 text-gray-400" />
                                            <p className="text-sm font-semibold text-white">{title}</p>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer Buttons */}
                        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between gap-3">
                            <button
                                onClick={() => setShowAddModal(false)}
                                className="px-4 py-2 text-sm text-gray-400 hover:text-white border border-slate-700 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => { setShowAddModal(false); navigate('/integrations'); }}
                                className="flex items-center gap-2 px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-lg transition-colors"
                            >
                                Go to Integrations <ExternalLink className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Search */}
            <div className="mb-5 relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search pipelines or repos..."
                    className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
            </div>

            {/* Error */}
            {error && (
                <div className="mb-4 flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {error}
                    {error.includes('token') && (
                        <Link to="/integrations" className="ml-auto text-xs underline">
                            Configure Integrations →
                        </Link>
                    )}
                </div>
            )}

            {/* Loading */}
            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="p-6 bg-slate-900 border border-slate-800 rounded-lg animate-pulse">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-800 rounded-lg" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-5 bg-slate-800 rounded w-1/3" />
                                    <div className="h-4 bg-slate-800 rounded w-1/2" />
                                </div>
                                <div className="w-24 h-8 bg-slate-800 rounded" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                /* Empty state */
                <div className="text-center py-20">
                    <GitBranch className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">
                        {search ? 'No pipelines match your search' : 'No pipelines yet'}
                    </h3>
                    <p className="text-gray-500 text-sm mb-6">
                        {search
                            ? 'Try a different keyword'
                            : 'Go to Integrations, add a repository to monitor, then click Sync'}
                    </p>
                    {!search && (
                        <button
                            onClick={handleSync}
                            disabled={syncing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold transition-colors"
                        >
                            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                            {syncing ? 'Syncing...' : 'Sync Now'}
                        </button>
                    )}
                </div>
            ) : (
                /* Pipeline list */
                <div className="space-y-3">
                    {paginatedPipelines.map((pipeline: any) => {
                        const cfg       = STATUS_CONFIG[pipeline.status] ?? STATUS_CONFIG.PENDING;
                        const StatusIcon = cfg.icon;
                        const badge     = PROVIDER_BADGE[pipeline.provider];
                        const latestRun = pipeline.runs?.[0];

                        return (
                            <Link
                                key={pipeline.id}
                                to={`/pipelines/${pipeline.id}`}
                                className="flex items-center gap-5 p-5 bg-slate-900 border border-slate-800 rounded-lg hover:border-slate-600 transition-all hover:scale-[1.005] group"
                            >
                                {/* Status icon */}
                                <div className={`w-12 h-12 ${cfg.bg} border ${cfg.border} rounded-lg flex-shrink-0 flex items-center justify-center`}>
                                    <StatusIcon className={`w-6 h-6 ${cfg.color} ${pipeline.status === 'RUNNING' ? 'animate-pulse' : ''}`} />
                                </div>

                                {/* Pipeline info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="text-white font-semibold truncate">{pipeline.name}</h3>
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge?.color}`}>
                                            {badge?.label}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <GitBranch className="w-3 h-3" /> {pipeline.repoFullName}
                                        </span>
                                        <span>•</span>
                                        <span>{pipeline.branch}</span>
                                        {latestRun?.commitHash && (
                                            <>
                                                <span>•</span>
                                                <span className="font-mono">{latestRun.commitHash}</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Stats */}
                                <div className="hidden sm:flex items-center gap-6 text-sm text-right">
                                    <div>
                                        <p className="text-gray-500 text-xs mb-0.5">Last run</p>
                                        <p className="text-white">{formatRelativeTime(pipeline.lastRunAt)}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 text-xs mb-0.5">Duration</p>
                                        <p className="text-white">{formatDuration(latestRun?.durationSecs)}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 text-xs mb-0.5">Runs</p>
                                        <p className="text-white">{pipeline._count?.runs ?? 0}</p>
                                    </div>
                                </div>

                                {/* Status badge */}
                                <div className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 ${cfg.bg} border ${cfg.border} rounded-md`}>
                                    <StatusIcon className={`w-3.5 h-3.5 ${cfg.color}`} />
                                    <span className={`text-xs font-semibold ${cfg.color}`}>{cfg.label}</span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-4 py-3">
                    <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-700 rounded text-sm text-slate-300 transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" /> Prev
                    </button>
                    <span className="text-sm font-medium text-slate-400">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-700 rounded text-sm text-slate-300 transition-colors"
                    >
                        Next <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Summary stats */}
            {!loading && filtered.length > 0 && (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {(Object.entries(STATUS_CONFIG) as [string, typeof STATUS_CONFIG[keyof typeof STATUS_CONFIG]][]).map(([status, cfg]) => {
                        const count = filtered.filter((p) => p.status === status).length;
                        if (!count) return null;
                        const StatusIcon = cfg.icon;
                        return (
                            <div key={status} className={`p-4 ${cfg.bg} border ${cfg.border} rounded-lg flex items-center gap-3`}>
                                <StatusIcon className={`w-5 h-5 ${cfg.color}`} />
                                <div>
                                    <p className={`text-xl font-bold ${cfg.color}`}>{count}</p>
                                    <p className="text-xs text-gray-500">{cfg.label}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default PipelinesPage;
