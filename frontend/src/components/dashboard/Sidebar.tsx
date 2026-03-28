import React from 'react';
import { User, Activity } from 'lucide-react';
import { NavItem as NavItemType } from '../../types/dashboard.types';

interface SidebarProps {
    navItems: NavItemType[];
    userProfile: {
        name: string;
        email: string;
    };
}

/**
 * Sidebar Component
 * 
 * Navigation sidebar with logo, menu items, and user profile
 */
const Sidebar: React.FC<SidebarProps> = ({ navItems, userProfile }) => {
    return (
        <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
            {/* Logo */}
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

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2">
                {navItems.map((item, idx) => (
                    <button
                        key={idx}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-all ${item.active
                                ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                                : 'text-gray-400 hover:bg-slate-800 hover:text-gray-200'
                            }`}
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="font-medium">{item.label}</span>
                    </button>
                ))}
            </nav>

            {/* User Profile */}
            <div className="p-4 border-t border-slate-800">
                <div className="flex items-center gap-3 p-3 rounded-md bg-slate-800/50 border border-slate-700">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-md flex items-center justify-center">
                        <User className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{userProfile.name}</p>
                        <p className="text-xs text-gray-500 truncate">{userProfile.email}</p>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
