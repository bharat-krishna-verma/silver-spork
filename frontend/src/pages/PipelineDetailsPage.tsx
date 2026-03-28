import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    ArrowLeft, GitBranch, CheckCircle2, XCircle,
    PlayCircle, Clock, RefreshCw, ExternalLink, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';

/**
 * PipelineDetailsPage
 *
 * Shows real pipeline details from the DB + paginated run history.
 */

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const STATUS_CONFIG: Record<string, { icon: any; color: string; bg: string; border: string; label: string }> = {
    SUCCESS:   { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', label: 'Success'  },
    FAILURE:   { icon: XCircle,      color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     label: 'Failed'   },
    RUNNING:   { icon: PlayCircle,   color: 'text-yellow-400',  bg: 'bg-yellow-500/10',  border: 'border-yellow-500/30',  label: 'Running'  },
    PENDING:   { icon: Clock,        color: 'text-gray-400',    bg: 'bg-gray-500/10',    border: 'border-gray-500/30',    label: 'Pending'  },
    CANCELLED: { icon: XCircle,      color: 'text-slate-400',   bg: 'bg-slate-700/30',   border: 'border-slate-600',      label: 'Cancelled'},
};

const fmt = (secs: number | null) => {
    if (!secs) return '—';
    const m = Math.floor(secs / 60), s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

const rel = (d: string | null) => {
    if (!d) return '—';
    const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
};

const PipelineDetailsPage: React.FC = () => {
    const { id }       = useParams<{ id: string }>();
    const { getToken } = useAuth();

    const [pipeline, setPipeline] = useState<any>(null);
    const [runs, setRuns]         = useState<any[]>([]);
    const [meta, setMeta]         = useState<{ total: number; totalPages: number; page: number }>({ total: 0, totalPages: 1, page: 1 });
    const [loading, setLoading]   = useState(true);
    const [runsLoading, setRunsLoading] = useState(false);
    const [error, setError]       = useState<string | null>(null);

    const fetchPipeline = async () => {
        setLoading(true);
        try {
            const token = await getToken();
            const res   = await axios.get(`${API_URL}/api/pipelines/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) {
                setPipeline(res.data.data);
                // The included `runs` are the latest 10 from the controller
                setRuns(res.data.data.runs ?? []);
            }
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to load pipeline');
        } finally {
            setLoading(false);
        }
    };

    const fetchRuns = async (page = 1) => {
        setRunsLoading(true);
        try {
            const token = await getToken();
            const res   = await axios.get(`${API_URL}/api/pipelines/${id}/runs?page=${page}&limit=20`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) {
                setRuns(res.data.data);
                setMeta(res.data.meta);
            }
        } finally {
            setRunsLoading(false);
        }
    };

    useEffect(() => { fetchPipeline(); }, [id]);

    // Computed stats from runs
    const successCount  = runs.filter((r) => r.status === 'SUCCESS').length;
    const successRate   = runs.length ? Math.round((successCount / runs.length) * 100) : 0;
    const avgDuration   = runs.length
        ? Math.round(runs.filter((r) => r.durationSecs).reduce((acc, r) => acc + r.durationSecs, 0) / runs.filter((r) => r.durationSecs).length)
        : null;

    if (loading) {
        return (
            <div className="p-6 space-y-4">
                <div className="h-8 bg-slate-800 rounded w-48 animate-pulse" />
                <div className="p-6 bg-slate-900 border border-slate-800 rounded-lg animate-pulse space-y-4">
                    <div className="h-8 bg-slate-800 rounded w-1/3" />
                    <div className="h-4 bg-slate-800 rounded w-1/2" />
                    <div className="grid grid-cols-4 gap-4 pt-4 border-t border-slate-800">
                        {[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-800 rounded" />)}
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6">
                <Link to="/pipelines" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Back to Pipelines
                </Link>
                <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
                    <AlertTriangle className="w-5 h-5" /> {error}
                </div>
            </div>
        );
    }

    const cfg = STATUS_CONFIG[pipeline?.status] ?? STATUS_CONFIG.PENDING;
    const StatusIcon = cfg.icon;

    return (
        <div className="p-6">
            {/* Back */}
            <Link to="/pipelines" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors text-sm">
                <ArrowLeft className="w-4 h-4" /> Back to Pipelines
            </Link>

            {/* Pipeline Header Card */}
            <div className="mb-6 p-6 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">{pipeline?.name}</h1>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400">
                            <span className="flex items-center gap-1">
                                <GitBranch className="w-3.5 h-3.5" /> {pipeline?.repoFullName}
                            </span>
                            <span>•</span>
                            <span>{pipeline?.branch}</span>
                            <span>•</span>
                            <span className="capitalize text-gray-500">{pipeline?.provider}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => fetchPipeline()}
                            className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" /> Refresh
                        </button>
                        <div className={`flex items-center gap-2 px-4 py-2 ${cfg.bg} border ${cfg.border} rounded-md`}>
                            <StatusIcon className={`w-4 h-4 ${cfg.color}`} />
                            <span className={`font-semibold text-sm ${cfg.color}`}>{cfg.label}</span>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-5 border-t border-slate-800">
                    <div>
                        <p className="text-xs text-gray-500 mb-1">Total Runs</p>
                        <p className="text-2xl font-bold text-white">{pipeline?._count?.runs ?? runs.length}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">Success Rate</p>
                        <p className={`text-2xl font-bold ${successRate >= 80 ? 'text-emerald-400' : successRate >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                            {runs.length ? `${successRate}%` : '—'}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">Avg Duration</p>
                        <p className="text-2xl font-bold text-white">{fmt(avgDuration)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">Last Run</p>
                        <p className="text-2xl font-bold text-white">{rel(pipeline?.lastRunAt)}</p>
                    </div>
                </div>
            </div>

            {/* Run History */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white">Run History</h2>
                    <button
                        onClick={() => fetchRuns(1)}
                        disabled={runsLoading}
                        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${runsLoading ? 'animate-spin' : ''}`} />
                        Reload
                    </button>
                </div>

                {runs.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">No runs recorded yet</div>
                ) : (
                    <div className="space-y-2">
                        {runs.map((run) => {
                            const rc  = STATUS_CONFIG[run.status] ?? STATUS_CONFIG.PENDING;
                            const RunIcon = rc.icon;
                            return (
                                <Link
                                    key={run.id}
                                    to={`/pipelines/${id}/run/${run.id}`}
                                    className="flex items-center gap-4 p-4 bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-lg transition-all hover:scale-[1.005]"
                                >
                                    <RunIcon className={`w-5 h-5 ${rc.color} flex-shrink-0 ${run.status === 'RUNNING' ? 'animate-pulse' : ''}`} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-white font-medium text-sm truncate">
                                            {run.commitMessage || `Run #${run.externalId}`}
                                        </p>
                                        <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                                            <span className="font-mono">{run.commitHash}</span>
                                            <span>•</span>
                                            <span>{run.branch}</span>
                                            {run.triggeredBy && <><span>•</span><span>by {run.triggeredBy}</span></>}
                                        </div>
                                    </div>
                                    <div className="hidden sm:flex items-center gap-5 text-sm text-right">
                                        <div>
                                            <p className="text-gray-500 text-xs">Duration</p>
                                            <p className="text-white">{fmt(run.durationSecs)}</p>
                                        </div>
                                        <div>
                                            <p className="text-gray-500 text-xs">Started</p>
                                            <p className="text-white">{rel(run.startedAt)}</p>
                                        </div>
                                    </div>
                                    {run.htmlUrl && (
                                        <a href={run.htmlUrl} target="_blank" rel="noopener noreferrer"
                                           onClick={(e) => e.stopPropagation()}
                                           className="text-gray-500 hover:text-white transition-colors"
                                           title="View on provider">
                                            <ExternalLink className="w-4 h-4" />
                                        </a>
                                    )}
                                    <div className={`flex-shrink-0 px-2.5 py-1 ${rc.bg} border ${rc.border} rounded text-xs font-semibold ${rc.color}`}>
                                        {rc.label}
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {meta.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 mt-6">
                        <button
                            disabled={meta.page <= 1 || runsLoading}
                            onClick={() => fetchRuns(meta.page - 1)}
                            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-white disabled:opacity-40 hover:bg-slate-700 transition-colors"
                        >
                            ← Prev
                        </button>
                        <span className="text-sm text-gray-400">
                            Page {meta.page} of {meta.totalPages} ({meta.total} runs)
                        </span>
                        <button
                            disabled={meta.page >= meta.totalPages || runsLoading}
                            onClick={() => fetchRuns(meta.page + 1)}
                            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-white disabled:opacity-40 hover:bg-slate-700 transition-colors"
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PipelineDetailsPage;
