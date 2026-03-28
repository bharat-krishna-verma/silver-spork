import React, { useState, useEffect } from 'react';
import { RefreshCw, Github, GitlabIcon as GitLab, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import axios from 'axios';
import { UnifiedDeployment, DeploymentsAPIResponse } from '../types/deployment.types';
import { MOCK_DEPLOYMENTS } from '../constants/mockDeployments';
import { useEventStream } from '../hooks/useEventStream';

/**
 * DeploymentsPage Component
 * 
 * Displays unified deployment history from GitHub Actions and GitLab CI
 * with dark mode inventory grid styling
 */

const DeploymentsPage: React.FC = () => {
    const [deployments, setDeployments] = useState<UnifiedDeployment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [useMock, setUseMock] = useState(true);
    const [sources, setSources] = useState({ github: 0, gitlab: 0 });

    const [searchParams, setSearchParams] = useSearchParams();
    const initialSearch = searchParams.get('search') || '';
    const [search, setSearch] = useState(initialSearch);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            if (search) {
                setSearchParams({ search });
            } else {
                setSearchParams({});
            }
            setCurrentPage(1);
        }, 400);

        return () => clearTimeout(timer);
    }, [search, setSearchParams]);

    // Fetch deployments
    const fetchDeployments = async () => {
        setLoading(true);
        setError(null);

        try {
            const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
            const response = await axios.get<DeploymentsAPIResponse>(
                `${apiUrl}/api/deployments`,
                {
                    params: { useMock }, // Use state value — not hardcoded true
                }
            );

            if (response.data.success) {
                // Convert timestamp strings to Date objects
                const deploymentsWithDates = response.data.data.deployments.map(d => ({
                    ...d,
                    timestamp: new Date(d.timestamp),
                }));

                setDeployments(deploymentsWithDates);
                setSources(response.data.data.sources);
                setUseMock(response.data.mock || false);
            }
        } catch (err: any) {
            console.error('Error fetching deployments:', err);
            setError('Failed to fetch deployments. Using mock data.');
            // Fallback to mock data
            setDeployments(MOCK_DEPLOYMENTS);
            setSources({
                github: MOCK_DEPLOYMENTS.filter(d => d.provider === 'github').length,
                gitlab: MOCK_DEPLOYMENTS.filter(d => d.provider === 'gitlab').length,
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeployments();
    }, []);

    useEventStream((type) => {
        if (type === 'deployment.updated') {
            fetchDeployments();
        }
    });

    // Get environment badge color
    const getEnvironmentColor = (env: string) => {
        const envLower = env.toLowerCase();
        if (envLower.includes('prod')) return 'bg-violet-600 text-white';
        if (envLower.includes('stag')) return 'bg-blue-600 text-white';
        if (envLower.includes('dev')) return 'bg-emerald-600 text-white';
        return 'bg-gray-600 text-white';
    };

    // Get status color and icon
    const getStatusDisplay = (status: string) => {
        switch (status) {
            case 'success':
                return { color: 'text-emerald-400', icon: '✓', bg: 'bg-emerald-400/10' };
            case 'failure':
                return { color: 'text-red-400', icon: '✗', bg: 'bg-red-400/10' };
            case 'pending':
                return { color: 'text-yellow-400', icon: '⟳', bg: 'bg-yellow-400/10' };
            default:
                return { color: 'text-gray-400', icon: '?', bg: 'bg-gray-400/10' };
        }
    };

    const filteredDeployments = deployments.filter((d) => 
        debouncedSearch === '' || 
        d.projectName.toLowerCase().includes(debouncedSearch.toLowerCase()) || 
        d.environment.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        d.provider.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (d.branch && d.branch.toLowerCase().includes(debouncedSearch.toLowerCase()))
    );

    const totalPages = Math.ceil(filteredDeployments.length / ITEMS_PER_PAGE);
    const paginatedDeployments = filteredDeployments.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white">Deployments</h1>
                    <p className="text-gray-400 text-sm mt-1">
                        Unified deployment history from GitHub Actions and GitLab CI
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={fetchDeployments}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg border border-slate-700 transition-colors disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Search Input */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search standard projects, environments..."
                    className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                    <div className="text-gray-400 text-sm">Total Deployments</div>
                    <div className="text-2xl font-bold text-white mt-1">{deployments.length}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                        <Github className="w-4 h-4" />
                        GitHub Actions
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{sources.github}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                        <GitLab className="w-4 h-4" />
                        GitLab CI
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{sources.gitlab}</div>
                </div>
            </div>

            {/* Mock Data Indicator */}
            {useMock && (
                <div className="bg-yellow-400/10 border border-yellow-400/20 rounded-lg p-3 text-sm text-yellow-400">
                    ⚠️ Using mock data. Configure API tokens in backend .env to fetch real deployments.
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="bg-red-400/10 border border-red-400/20 rounded-lg p-3 text-sm text-red-400">
                    {error}
                </div>
            )}

            {/* Deployments Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
                    </div>
                ) : deployments.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                        No deployments found
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-800/50 border-b border-slate-700">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Provider
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Project
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Environment
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Commit
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Time
                                    </th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {paginatedDeployments.map((deployment) => {
                                    const statusDisplay = getStatusDisplay(deployment.status);
                                    return (
                                        <tr key={deployment.id} className="hover:bg-slate-800/30 transition-colors">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    {deployment.provider === 'github' ? (
                                                        <Github className="w-5 h-5 text-gray-400" />
                                                    ) : deployment.provider === 'gitlab' ? (
                                                        <GitLab className="w-5 h-5 text-orange-400" />
                                                    ) : (
                                                        <span className="w-5 h-5 bg-blue-500/20 text-blue-400 font-bold rounded flex items-center justify-center text-xs">B</span>
                                                    )}
                                                    <span className="text-sm text-gray-300 capitalize">
                                                        {deployment.provider}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm font-medium text-white">
                                                    {deployment.projectName}
                                                </div>
                                                {deployment.branch && (
                                                    <div className="text-xs text-gray-500">
                                                        {deployment.branch}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-1 text-xs font-medium rounded ${getEnvironmentColor(deployment.environment)}`}>
                                                    {deployment.environment}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className={`flex items-center gap-2 px-2 py-1 rounded ${statusDisplay.bg} w-fit`}>
                                                    <span className={`text-lg ${statusDisplay.color}`}>
                                                        {statusDisplay.icon}
                                                    </span>
                                                    <span className={`text-sm font-medium ${statusDisplay.color} capitalize`}>
                                                        {deployment.status}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <code className="text-sm text-violet-400 bg-slate-800 px-2 py-1 rounded">
                                                    {deployment.commitHash}
                                                </code>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm text-gray-400">
                                                    {formatDistanceToNow(new Date(deployment.timestamp), { addSuffix: true })}
                                                </div>
                                                {deployment.deployedBy && (
                                                    <div className="text-xs text-gray-500">
                                                        by {deployment.deployedBy}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <a
                                                    href={deployment.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm text-violet-400 hover:text-violet-300 font-medium transition-colors"
                                                >
                                                    View →
                                                </a>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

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
        </div>
    );
};

export default DeploymentsPage;
