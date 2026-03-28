import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Search, Loader2, XCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { UserButton, useUser, useAuth } from '@clerk/clerk-react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

interface Notification {
    id: string;
    type: 'failure' | 'warning' | 'success' | 'info';
    title: string;
    message: string;
    timestamp: string;
    provider: string | null;
    link: string;
}

const NOTIF_ICON: Record<string, React.FC<any>> = {
    failure: XCircle,
    warning: AlertTriangle,
    success: CheckCircle2,
    info:    Info,
};

const NOTIF_COLOR: Record<string, string> = {
    failure: 'text-red-400',
    warning: 'text-yellow-400',
    success: 'text-emerald-400',
    info:    'text-blue-400',
};

const NOTIF_BG: Record<string, string> = {
    failure: 'bg-red-500/10 border-red-500/20',
    warning: 'bg-yellow-500/10 border-yellow-500/20',
    success: 'bg-emerald-500/10 border-emerald-500/20',
    info:    'bg-blue-500/10 border-blue-500/20',
};

const relTime = (iso: string): string => {
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
};

/**
 * TopNav Component
 * Real-time debounced global search + live notifications panel (polling every 60s).
 */
const TopNav: React.FC = () => {
    const { user } = useUser();
    const { getToken } = useAuth();
    const navigate = useNavigate();

    // ── Search state ────────────────────────────────────────────────────────
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<{
        pipelines: any[];
        deployments: any[];
        projects: any[];
    } | null>(null);
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const searchWrapperRef = useRef<HTMLDivElement>(null);

    // ── Notifications state ─────────────────────────────────────────────────
    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifsLoading, setNotifsLoading] = useState(false);
    // Track which notif IDs user has dismissed locally
    const [dismissed, setDismissed] = useState<Set<string>>(new Set());
    const notifRef = useRef<HTMLDivElement>(null);

    // ── Debounce search input ──────────────────────────────────────────────
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // ── Fetch search results ───────────────────────────────────────────────
    useEffect(() => {
        const fetchResults = async () => {
            if (!debouncedQuery.trim()) {
                setSearchResults(null);
                setIsSearching(false);
                return;
            }
            setIsSearching(true);
            try {
                const token = await getToken();
                const res = await axios.get(`${API_URL}/api/search`, {
                    params: { q: debouncedQuery.trim() },
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.data.success) setSearchResults(res.data.data);
            } catch {
                // silently ignore search errors
            } finally {
                setIsSearching(false);
            }
        };
        fetchResults();
    }, [debouncedQuery, getToken]);

    // ── Close search on outside click ──────────────────────────────────────
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
                setIsSearchFocused(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // ── Close notifications on outside click ───────────────────────────────
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // ── Fetch real notifications ───────────────────────────────────────────
    const fetchNotifications = useCallback(async () => {
        try {
            setNotifsLoading(true);
            const token = await getToken();
            const res = await axios.get(`${API_URL}/api/notifications`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.data.success) {
                const all: Notification[] = res.data.data;
                setNotifications(all);
                // Unread = items NOT in dismissed set
                setUnreadCount(all.filter((n) => !dismissed.has(n.id)).length);
            }
        } catch {
            // silently ignore on poll failures
        } finally {
            setNotifsLoading(false);
        }
    }, [getToken, dismissed]);

    // Initial fetch + poll every 60 seconds
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 60_000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const dismissNotif = (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDismissed((prev) => new Set([...prev, id]));
        setUnreadCount((c) => Math.max(0, c - 1));
    };

    const dismissAll = () => {
        const allIds = new Set(notifications.map((n) => n.id));
        setDismissed(allIds);
        setUnreadCount(0);
    };

    const handleSearchEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            navigate(`/pipelines?search=${encodeURIComponent(searchQuery.trim())}`);
            setIsSearchFocused(false);
        }
    };

    const visibleNotifs = notifications.filter((n) => !dismissed.has(n.id));

    return (
        <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 z-40 relative">

            {/* ── Search Bar ─────────────────────────────────────────────────── */}
            <div className="flex-1 max-w-xl" ref={searchWrapperRef}>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleSearchEnter}
                        onFocus={() => setIsSearchFocused(true)}
                        placeholder="Search pipelines, deployments, repositories..."
                        className="w-full pl-10 pr-10 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
                    />
                    {isSearching && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                        </div>
                    )}

                    {/* Search Results Dropdown */}
                    {isSearchFocused && debouncedQuery.trim() && searchResults && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-lg shadow-2xl py-2 max-h-96 overflow-y-auto z-50">
                            {searchResults.pipelines.length > 0 && (
                                <div className="mb-2">
                                    <h4 className="px-4 py-1 text-xs font-bold text-gray-500 uppercase tracking-wide">Pipelines</h4>
                                    {searchResults.pipelines.map((p) => (
                                        <Link key={p.id} to={`/pipelines/${p.id}`} onClick={() => setIsSearchFocused(false)}
                                            className="block px-4 py-2 hover:bg-slate-700/50 transition-colors">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium text-white">{p.name}</span>
                                                <span className="text-xs text-gray-400">{p.provider}</span>
                                            </div>
                                            <div className="text-xs text-gray-500 truncate">{p.repoFullName}</div>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {searchResults.deployments.length > 0 && (
                                <div className="mb-2">
                                    <h4 className="px-4 py-1 text-xs font-bold text-gray-500 uppercase tracking-wide">Deployments</h4>
                                    {searchResults.deployments.map((d) => (
                                        <Link key={d.id} to="/deployments" onClick={() => setIsSearchFocused(false)}
                                            className="block px-4 py-2 hover:bg-slate-700/50 transition-colors">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium text-white">{d.projectName}</span>
                                                <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">{d.environment}</span>
                                            </div>
                                            <div className="text-xs text-violet-400 font-mono">commit: {d.commitHash?.substring(0, 7)}</div>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {searchResults.projects.length > 0 && (
                                <div>
                                    <h4 className="px-4 py-1 text-xs font-bold text-gray-500 uppercase tracking-wide">Repositories</h4>
                                    {searchResults.projects.map((p) => (
                                        <Link key={p.id} to="/integrations" onClick={() => setIsSearchFocused(false)}
                                            className="block px-4 py-2 hover:bg-slate-700/50 transition-colors">
                                            <span className="text-sm font-medium text-white">{p.fullName}</span>
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {searchResults.pipelines.length === 0 && searchResults.deployments.length === 0 && searchResults.projects.length === 0 && (
                                <div className="px-4 py-6 text-center text-sm text-gray-400">
                                    No results found for &quot;{debouncedQuery}&quot;
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* ── Right Section ───────────────────────────────────────────────── */}
            <div className="flex items-center gap-4">

                {/* Notifications Bell */}
                <div className="relative" ref={notifRef}>
                    <button
                        onClick={() => setShowNotifications((s) => !s)}
                        className="relative p-2 text-gray-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
                        title="Notifications"
                    >
                        <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-white' : ''}`} />
                        {unreadCount > 0 && (
                            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 bg-red-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white leading-none">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                                <div className="flex items-center gap-2">
                                    <Bell className="w-4 h-4 text-violet-400" />
                                    <span className="text-sm font-bold text-white">Notifications</span>
                                    {unreadCount > 0 && (
                                        <span className="px-1.5 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
                                            {unreadCount}
                                        </span>
                                    )}
                                </div>
                                {visibleNotifs.length > 0 && (
                                    <button onClick={dismissAll}
                                        className="text-xs text-gray-400 hover:text-white transition-colors">
                                        Clear all
                                    </button>
                                )}
                            </div>

                            {/* Body */}
                            <div className="max-h-80 overflow-y-auto">
                                {notifsLoading && notifications.length === 0 ? (
                                    <div className="flex items-center justify-center py-8">
                                        <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
                                    </div>
                                ) : visibleNotifs.length === 0 ? (
                                    <div className="px-4 py-8 text-center">
                                        <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                                        <p className="text-sm font-medium text-white">All clear!</p>
                                        <p className="text-xs text-gray-500 mt-1">No failures or alerts in the last 24h</p>
                                    </div>
                                ) : (
                                    <div className="p-2 space-y-1.5">
                                        {visibleNotifs.map((notif) => {
                                            const Icon = NOTIF_ICON[notif.type] ?? Info;
                                            const color = NOTIF_COLOR[notif.type];
                                            const bg = NOTIF_BG[notif.type];
                                            return (
                                                <Link
                                                    key={notif.id}
                                                    to={notif.link}
                                                    onClick={() => setShowNotifications(false)}
                                                    className={`relative flex items-start gap-3 p-3 rounded-lg border ${bg} hover:opacity-90 transition-opacity group`}
                                                >
                                                    <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${color}`} />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs font-semibold text-white leading-tight">{notif.title}</p>
                                                        <p className="text-xs text-gray-400 mt-0.5 truncate">{notif.message}</p>
                                                        <p className="text-xs text-gray-600 mt-1">{relTime(notif.timestamp)}</p>
                                                    </div>
                                                    {/* Dismiss X */}
                                                    <button
                                                        onClick={(e) => dismissNotif(notif.id, e)}
                                                        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-gray-500 hover:text-white rounded"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Footer link */}
                            <div className="border-t border-slate-800 px-4 py-2">
                                <Link to="/pipelines" onClick={() => setShowNotifications(false)}
                                    className="text-xs text-violet-400 hover:text-violet-300 transition-colors">
                                    View all pipelines →
                                </Link>
                            </div>
                        </div>
                    )}
                </div>

                {/* User info + Clerk UserButton */}
                <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-semibold text-white">
                            {user?.fullName || user?.firstName || 'User'}
                        </p>
                        <p className="text-xs text-gray-500">
                            {user?.primaryEmailAddress?.emailAddress || ''}
                        </p>
                    </div>
                    <UserButton
                        afterSignOutUrl="/"
                        appearance={{ elements: { avatarBox: 'w-9 h-9' } }}
                    />
                </div>
            </div>
        </header>
    );
};

export default TopNav;
