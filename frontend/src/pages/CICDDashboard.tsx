import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock, PlayCircle, TrendingUp, Activity, RefreshCw } from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const STATUS_COLOR: Record<string, string> = {
    SUCCESS:   'text-emerald-400',
    FAILURE:   'text-red-400',
    RUNNING:   'text-yellow-400',
    PENDING:   'text-gray-400',
    CANCELLED: 'text-slate-400',
};

const STATUS_ICON: Record<string, React.FC<any>> = {
    SUCCESS:   CheckCircle2,
    FAILURE:   XCircle,
    RUNNING:   PlayCircle,
    PENDING:   Clock,
    CANCELLED: XCircle,
};

const rel = (d: string | null) => {
    if (!d) return '—';
    const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
};

const CICDDashboard: React.FC = () => {
    const { getToken } = useAuth();
    const [pipelines, setPipelines] = useState<any[]>([]);
    const [analytics, setAnalytics] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = await getToken();
            const headers = { Authorization: `Bearer ${token}` };
            const [pRes, aRes] = await Promise.all([
                axios.get(`${API_URL}/api/pipelines`, { headers }),
                axios.get(`${API_URL}/api/analytics`, { headers }),
            ]);
            if (pRes.data.success) setPipelines(pRes.data.data.slice(0, 8));
            if (aRes.data.success) setAnalytics(aRes.data.data);
        } catch (err) {
            console.error('Dashboard fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async () => {
        setSyncing(true);
        try {
            const token = await getToken();
            await axios.post(`${API_URL}/api/pipelines/sync`, {}, { headers: { Authorization: `Bearer ${token}` } });
            await fetchData();
        } catch (err) {
            console.error('Sync failed:', err);
        } finally {
            setSyncing(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    // Derive stats from pipelines
    const stats = {
        total:     pipelines.length,
        success:   pipelines.filter(p => p.status === 'SUCCESS').length,
        failed:    pipelines.filter(p => p.status === 'FAILURE').length,
        running:   pipelines.filter(p => p.status === 'RUNNING').length,
    };

    const successRate = stats.total > 0 ? Math.round((stats.success / stats.total) * 100) : 0;

    // Derive avg duration from analytics
    let avgDuration = '—';
    if (analytics?.longestBuilds?.length > 0) {
        const avg = analytics.longestBuilds.reduce((a: number, b: any) => a + b.duration, 0) / analytics.longestBuilds.length;
        avgDuration = `${Math.round(avg)}m avg`;
    }

    // Recent commits from analytics
    const recentCommits: any[] = analytics?.recentCommits ?? [];
    const recentBuilds: any[] = analytics?.recentBuilds ?? [];

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">System Overview</h1>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <p className="text-sm text-emerald-400 font-medium">All systems operational</p>
                    </div>
                </div>
                <button
                    onClick={handleSync}
                    disabled={syncing || loading}
                    className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                >
                    <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing…' : 'Sync All'}
                </button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Total Pipelines', value: stats.total,   color: 'text-violet-400',  bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
                    { label: 'Successful',       value: stats.success, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                    { label: 'Failed',           value: stats.failed,  color: 'text-red-400',     bg: 'bg-red-500/10',    border: 'border-red-500/20' },
                    { label: 'Running Now',      value: stats.running, color: 'text-yellow-400',  bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
                ].map((stat) => (
                    <div key={stat.label} className={`p-5 ${stat.bg} border ${stat.border} rounded-lg`}>
                        <p className={`text-3xl font-bold ${stat.color}`}>
                            {loading ? <span className="inline-block w-8 h-7 bg-slate-700 rounded animate-pulse" /> : stat.value}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Metrics + Recent Builds Side-by-Side */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                {/* Metrics Widget */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-emerald-400" />
                        Metrics
                    </h3>
                    <div className="text-center">
                        <div className="text-5xl font-bold text-emerald-400 mb-2">{loading ? '—' : `${successRate}%`}</div>
                        <div className="text-sm text-gray-500 uppercase tracking-wide">Success Rate</div>
                        <div className="mt-4 h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full transition-all duration-700"
                                style={{ width: `${successRate}%` }}
                            />
                        </div>
                    </div>
                    <div className="pt-4 border-t border-slate-800 text-center">
                        <div className="text-3xl font-bold text-violet-400 mb-2">{loading ? '—' : avgDuration}</div>
                        <div className="text-sm text-gray-500 uppercase tracking-wide">Avg Duration</div>
                    </div>
                </div>

                {/* Recent Builds */}
                <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Activity className="w-5 h-5 text-violet-400" />
                            Recent Builds
                        </h3>
                        <span className="text-xs text-gray-500">Last {recentBuilds.length} runs</span>
                    </div>
                    <div className="divide-y divide-slate-800">
                        {loading ? (
                            [1,2,3].map(i => (
                                <div key={i} className="p-4 flex items-center gap-4 animate-pulse">
                                    <div className="w-8 h-8 bg-slate-700 rounded-full" />
                                    <div className="flex-1 space-y-1">
                                        <div className="h-4 bg-slate-700 rounded w-1/3" />
                                        <div className="h-3 bg-slate-700 rounded w-1/4" />
                                    </div>
                                </div>
                            ))
                        ) : recentBuilds.length === 0 ? (
                            <div className="p-8 text-center text-gray-500 text-sm">No builds yet. Connect integrations and sync.</div>
                        ) : recentBuilds.map((build: any) => {
                            const Icon = STATUS_ICON[build.status?.toUpperCase()] ?? Clock;
                            const color = STATUS_COLOR[build.status?.toUpperCase()] ?? 'text-gray-400';
                            return (
                                <div key={build.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/40 transition-colors">
                                    <Icon className={`w-5 h-5 ${color} flex-shrink-0`} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-white truncate">{build.name}</p>
                                        <p className="text-xs text-gray-500">{build.date}</p>
                                    </div>
                                    <span className={`text-xs font-semibold ${color}`}>{build.status}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Pipeline List */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">Pipeline Status</h3>
                    <Link to="/pipelines" className="text-xs text-violet-400 hover:text-violet-300 transition-colors">
                        View all →
                    </Link>
                </div>
                <div className="divide-y divide-slate-800">
                    {loading ? (
                        [1,2,3,4].map(i => (
                            <div key={i} className="p-4 flex items-center gap-4 animate-pulse">
                                <div className="w-10 h-10 bg-slate-700 rounded-lg" />
                                <div className="flex-1 space-y-1">
                                    <div className="h-4 bg-slate-700 rounded w-1/3" />
                                    <div className="h-3 bg-slate-700 rounded w-1/2" />
                                </div>
                                <div className="w-20 h-6 bg-slate-700 rounded" />
                            </div>
                        ))
                    ) : pipelines.length === 0 ? (
                        <div className="p-8 text-center text-gray-500 text-sm">
                            No pipelines yet.{' '}
                            <Link to="/integrations" className="text-violet-400 underline">Connect an integration</Link>{' '}
                            and click Sync All.
                        </div>
                    ) : pipelines.map((p: any) => {
                        const Icon  = STATUS_ICON[p.status] ?? Clock;
                        const color = STATUS_COLOR[p.status] ?? 'text-gray-400';
                        const latestRun = p.runs?.[0];
                        return (
                            <Link
                                key={p.id}
                                to={`/pipelines/${p.id}`}
                                className="flex items-center gap-4 p-4 hover:bg-slate-800/40 transition-colors"
                            >
                                <Icon className={`w-5 h-5 ${color} flex-shrink-0 ${p.status === 'RUNNING' ? 'animate-pulse' : ''}`} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-white truncate">{p.name}</p>
                                    <p className="text-xs text-gray-500 truncate">{p.repoFullName} · {p.branch}</p>
                                </div>
                                <div className="text-right hidden sm:block text-xs text-gray-500">
                                    {latestRun?.commitHash
                                        ? <code className="text-violet-400">{latestRun.commitHash.substring(0, 7)}</code>
                                        : '—'
                                    }
                                    <p className="mt-0.5">{rel(p.lastRunAt)}</p>
                                </div>
                                <span className={`flex-shrink-0 text-xs font-bold px-2 py-1 rounded ${color} bg-slate-800`}>{p.status}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Recent Commits */}
            {recentCommits.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="p-4 border-b border-slate-800">
                        <h3 className="text-lg font-bold text-white">Recent Commits</h3>
                    </div>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {recentCommits.slice(0, 6).map((commit: any, i: number) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                                <code className="text-xs text-violet-400 font-mono bg-violet-500/10 px-2 py-1 rounded">{commit.hash}</code>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-white truncate">{commit.message}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">by {commit.author}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CICDDashboard;
