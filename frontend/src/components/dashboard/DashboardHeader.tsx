import React from 'react';

interface DashboardHeaderProps {
    title: string;
    subtitle: string;
    systemStatus: 'operational' | 'degraded' | 'down';
}

/**
 * DashboardHeader Component
 * 
 * Header section with title and system status indicator
 */
const DashboardHeader: React.FC<DashboardHeaderProps> = ({
    title,
    subtitle,
    systemStatus
}) => {
    const getStatusConfig = () => {
        switch (systemStatus) {
            case 'operational':
                return {
                    color: 'emerald',
                    text: 'All Systems Operational',
                    bgClass: 'bg-emerald-500/10',
                    borderClass: 'border-emerald-500/30',
                    textClass: 'text-emerald-400',
                    dotClass: 'bg-emerald-400',
                };
            case 'degraded':
                return {
                    color: 'yellow',
                    text: 'Degraded Performance',
                    bgClass: 'bg-yellow-500/10',
                    borderClass: 'border-yellow-500/30',
                    textClass: 'text-yellow-400',
                    dotClass: 'bg-yellow-400',
                };
            case 'down':
                return {
                    color: 'red',
                    text: 'System Down',
                    bgClass: 'bg-red-500/10',
                    borderClass: 'border-red-500/30',
                    textClass: 'text-red-400',
                    dotClass: 'bg-red-400',
                };
        }
    };

    const status = getStatusConfig();

    return (
        <header className="bg-slate-900 border-b border-slate-800 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white">{title}</h2>
                    <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
                </div>
                <div className={`flex items-center gap-2 px-4 py-2 ${status.bgClass} border ${status.borderClass} rounded-md`}>
                    <div className={`w-2 h-2 ${status.dotClass} rounded-full animate-pulse`}></div>
                    <span className={`text-sm font-semibold ${status.textClass}`}>{status.text}</span>
                </div>
            </div>
        </header>
    );
};

export default DashboardHeader;
