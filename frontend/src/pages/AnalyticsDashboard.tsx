import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    AreaChart,
    Area,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from 'recharts';
import { CheckCircle2, XCircle, AlertTriangle, StopCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react';

type TimeFilter = 'today' | 'last7Days' | 'last14Days';

/**
 * AnalyticsDashboard Component
 * 
 * Comprehensive analytics page with 7 widgets showing CI/CD metrics
 */
const AnalyticsDashboard: React.FC = () => {
    const { getToken } = useAuth();
    const [timeFilter, setTimeFilter] = useState<TimeFilter>('last7Days');
    const [analytics, setAnalytics] = useState<any>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const fetchAnalytics = async () => {
        try {
            setLoading(true);
            const token = await getToken();
            const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
            const res = await axios.get(`${API_URL}/api/analytics`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
                setAnalytics(res.data.data);
            } else {
                setError(res.data.error || 'Failed to load data');
            }
        } catch (err: any) {
            console.error(err);
            setError('Failed to fetch analytics');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'success':
                return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
            case 'failed':
            case 'failure':
                return <XCircle className="w-4 h-4 text-red-400" />;
            case 'unstable':
                return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
            case 'aborted':
            case 'cancelled':
                return <StopCircle className="w-4 h-4 text-gray-400" />;
            default:
                return <AlertCircle className="w-4 h-4 text-orange-400" />;
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center text-violet-400">
                <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
        );
    }

    if (error || !analytics) {
        return (
            <div className="p-6 text-red-400 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                <span>{error || 'No analytics data available'}</span>
            </div>
        );
    }

    const totalBuilds = analytics?.buildBreakdown?.reduce((sum: number, item: any) => sum + item.value, 0) || 0;

    return (
        <div className="p-6">
            {/* Page Header */}
            <div className="mb-6 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-100 mb-2">Analytics & Reporting</h1>
                    <p className="text-slate-400">Comprehensive CI/CD pipeline analytics and insights from your databases</p>
                </div>
                <button
                    onClick={fetchAnalytics}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-white rounded-md transition"
                >
                    <RefreshCw className="w-4 h-4" />
                    Refresh Data
                </button>
            </div>

            {/* Global Time Filter */}
            <div className="mb-6 flex items-center gap-2 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit">
                <button
                    onClick={() => setTimeFilter('today')}
                    className={`px-4 py-2 rounded-md font-medium transition-all ${timeFilter === 'today'
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                >
                    Today
                </button>
                <button
                    onClick={() => setTimeFilter('last7Days')}
                    className={`px-4 py-2 rounded-md font-medium transition-all ${timeFilter === 'last7Days'
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                >
                    Last 7 Days
                </button>
                <button
                    onClick={() => setTimeFilter('last14Days')}
                    className={`px-4 py-2 rounded-md font-medium transition-all ${timeFilter === 'last14Days'
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                >
                    Last 14 Days
                </button>
            </div>

            {/* Analytics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {/* 1. Number of Builds - Bar Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-1">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-violet-500 rounded-full"></span>
                        Number of Builds
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={analytics.buildComparison}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="period" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                labelStyle={{ color: '#f1f5f9' }}
                                itemStyle={{ color: '#94a3b8' }}
                            />
                            <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* 2. Total Builds Breakdown - Donut Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-1">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                        Total Builds Breakdown
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie
                                data={analytics.buildBreakdown}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={90}
                                paddingAngle={2}
                                dataKey="value"
                            >
                                {analytics.buildBreakdown.map((entry: any, index: number) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                itemStyle={{ color: '#94a3b8' }}
                            />
                            <text
                                x="50%"
                                y="50%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="text-2xl font-bold"
                                fill="#f1f5f9"
                            >
                                {totalBuilds.toLocaleString()}
                            </text>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                        {analytics.buildBreakdown.map((item: any) => (
                            <div key={item.name} className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }}></div>
                                <span className="text-slate-400">{item.name}</span>
                                <span className="text-slate-300 font-semibold ml-auto">
                                    {((item.value / totalBuilds) * 100).toFixed(1)}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 3. Last 10 Builds - Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-1">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                        Last 10 Builds
                    </h3>
                    <div className="space-y-2">
                        <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-500 pb-2 border-b border-slate-800">
                            <span>Status</span>
                            <span>Build #</span>
                            <span>Date/Time</span>
                        </div>
                        {analytics.recentBuilds.map((build: any) => (
                            <div
                                key={build.id}
                                className="grid grid-cols-3 gap-2 text-sm py-2 px-2 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                <div className="flex items-center gap-2">
                                    {getStatusIcon(build.status)}
                                </div>
                                <span className="text-slate-300 font-mono">{build.id}</span>
                                <span className="text-slate-400 text-xs truncate" title={build.date}>{build.date}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 4. Last 10 Commits Built - Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-1">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-cyan-500 rounded-full"></span>
                        Last 10 Commits Built
                    </h3>
                    <div className="space-y-2">
                        <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-500 pb-2 border-b border-slate-800">
                            <span>Commit</span>
                            <span>Triggered By</span>
                            <span>Message</span>
                        </div>
                        {analytics.recentCommits.map((commit: any, idx: number) => (
                            <div
                                key={idx}
                                className="grid grid-cols-3 gap-2 text-sm py-2 px-2 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                <span className="text-violet-400 font-mono text-xs">#{commit.hash}</span>
                                <span className="text-slate-300">{commit.author}</span>
                                <span className="text-slate-400 text-xs truncate">{commit.message}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 5. Daily Build Frequency - Area Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-2">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                        Daily Build Frequency
                        <span className="ml-auto text-xs text-slate-500 font-normal">
                            Filtered: {timeFilter === 'today' ? 'Today' : timeFilter === 'last7Days' ? 'Last 7 Days' : 'Last 14 Days'}
                        </span>
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={analytics.buildFrequency[timeFilter]}>
                            <defs>
                                <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorFailure" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis
                                dataKey={timeFilter === 'today' ? 'time' : 'day'}
                                stroke="#94a3b8"
                                tick={{ fill: '#94a3b8', fontSize: 12 }}
                            />
                            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                labelStyle={{ color: '#f1f5f9' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="success"
                                stackId="1"
                                stroke="#10b981"
                                fill="url(#colorSuccess)"
                                fillOpacity={1}
                            />
                            <Area
                                type="monotone"
                                dataKey="failure"
                                stackId="1"
                                stroke="#ef4444"
                                fill="url(#colorFailure)"
                                fillOpacity={1}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* 6. Average Build Duration - Line Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-2">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                        Average Build Duration
                        <span className="ml-auto text-xs text-slate-500 font-normal">
                            Filtered: {timeFilter === 'today' ? 'Today' : timeFilter === 'last7Days' ? 'Last 7 Days' : 'Last 14 Days'}
                        </span>
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={analytics.buildDuration[timeFilter]}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis
                                dataKey={timeFilter === 'today' ? 'time' : 'day'}
                                stroke="#94a3b8"
                                tick={{ fill: '#94a3b8', fontSize: 12 }}
                            />
                            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} label={{ value: 'Minutes', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                labelStyle={{ color: '#f1f5f9' }}
                                formatter={(value: number) => [`${value.toFixed(2)} min`, 'Duration']}
                            />
                            <Line type="monotone" dataKey="duration" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 4 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* 7. Longest 10 Builds - Progress List */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 col-span-1 md:col-span-2 lg:col-span-2">
                    <h3 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                        Longest 10 Builds
                    </h3>
                    <div className="space-y-3">
                        <div className="grid grid-cols-4 gap-2 text-xs font-semibold text-slate-500 pb-2 border-b border-slate-800">
                            <span>Build</span>
                            <span>Duration</span>
                            <span>Build Date</span>
                            <span>Status</span>
                        </div>
                        {analytics.longestBuilds.length === 0 && <p className="text-slate-500 text-sm mt-4">No data available.</p>}
                        {analytics.longestBuilds.map((build: any, idx: number) => {
                            const maxDuration = analytics.longestBuilds[0].duration || 1;
                            const percentage = (build.duration / maxDuration) * 100;

                            return (
                                <div key={idx} className="relative">
                                    {/* Progress bar background */}
                                    <div
                                        className="absolute inset-0 bg-orange-500/10 rounded"
                                        style={{ width: `${percentage}%` }}
                                    ></div>
                                    {/* Content */}
                                    <div className="relative grid grid-cols-4 gap-2 text-sm py-2 px-2">
                                        <span className="text-slate-400 text-xs truncate" title={build.build}>{build.build}</span>
                                        <div className="flex items-center gap-1 text-orange-400 font-semibold">
                                            <Clock className="w-3 h-3" />
                                            <span>{build.duration.toFixed(2)} min</span>
                                        </div>
                                        <span className="text-slate-400 text-xs">{build.date}</span>
                                        <span className="text-slate-400 text-xs truncate">{build.status}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsDashboard;
