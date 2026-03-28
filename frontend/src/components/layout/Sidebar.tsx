import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    GitBranch,
    Plug,
    Settings,
    Activity,
    BarChart3,
    Rocket,
} from 'lucide-react';
import { useUser } from '@clerk/clerk-react';

/**
 * Sidebar Component
 *
 * Fixed sidebar navigation. Shows real user info from Clerk.
 */
const Sidebar: React.FC = () => {
    const { user } = useUser();

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: GitBranch, label: 'Pipelines', path: '/pipelines' },
        { icon: Rocket, label: 'Deployments', path: '/deployments' },
        { icon: BarChart3, label: 'Analytics', path: '/analytics' },
        { icon: Plug, label: 'Integrations', path: '/integrations' },
        { icon: Settings, label: 'Settings', path: '/settings' },
    ];

    return (
        <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
            {/* Logo / Branding */}
            <div className="p-6 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-md flex items-center justify-center">
                        <Activity className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-white">CI/CD Hub</h1>
                        <p className="text-xs text-gray-500">Pipeline Monitor</p>
                    </div>
                </div>
            </div>

            {/* Navigation Menu */}
            <nav className="flex-1 p-4 space-y-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            `w-full flex items-center gap-3 px-4 py-3 rounded-md transition-all ${isActive
                                ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                                : 'text-gray-400 hover:bg-slate-800 hover:text-gray-200'
                            }`
                        }
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="font-medium">{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            {/* User Profile Section — real data from Clerk */}
            <div className="p-4 border-t border-slate-800">
                <div className="flex items-center gap-3 p-3 rounded-md bg-slate-800/50 border border-slate-700">
                    {/* Avatar: use Clerk avatar if available */}
                    {user?.imageUrl ? (
                        <img
                            src={user.imageUrl}
                            alt={user.fullName || 'User'}
                            className="w-10 h-10 rounded-md object-cover"
                        />
                    ) : (
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-md flex items-center justify-center text-white font-bold text-sm">
                            {user?.firstName?.[0] || 'U'}
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                            {user?.fullName || user?.firstName || 'User'}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                            {user?.primaryEmailAddress?.emailAddress || ''}
                        </p>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
