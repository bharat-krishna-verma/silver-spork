import React from 'react';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';

interface QuickStat {
    label: string;
    value: number;
    color: 'success' | 'failed' | 'running';
}

interface QuickStatsWidgetProps {
    stats: QuickStat[];
}

/**
 * QuickStatsWidget Component
 * 
 * Grid of quick statistics cards
 */
const QuickStatsWidget: React.FC<QuickStatsWidgetProps> = ({ stats }) => {
    const getStatConfig = (color: string) => {
        switch (color) {
            case 'success':
                return {
                    icon: CheckCircle2,
                    bgClass: 'bg-emerald-500/20',
                    iconClass: 'text-emerald-400',
                };
            case 'failed':
                return {
                    icon: XCircle,
                    bgClass: 'bg-red-500/20',
                    iconClass: 'text-red-400',
                };
            case 'running':
                return {
                    icon: Clock,
                    bgClass: 'bg-yellow-500/20',
                    iconClass: 'text-yellow-400',
                };
            default:
                return {
                    icon: Clock,
                    bgClass: 'bg-gray-500/20',
                    iconClass: 'text-gray-400',
                };
        }
    };

    return (
        <div className="col-span-12 lg:col-span-6 grid grid-cols-3 gap-4">
            {stats.map((stat, idx) => {
                const config = getStatConfig(stat.color);
                const Icon = config.icon;

                return (
                    <div key={idx} className="bg-slate-900 border border-slate-800 rounded-md p-4">
                        <div className="flex items-center justify-between mb-2">
                            <div className={`w-8 h-8 ${config.bgClass} rounded-md flex items-center justify-center`}>
                                <Icon className={`w-5 h-5 ${config.iconClass}`} />
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
                        <div className="text-xs text-gray-500 uppercase tracking-wide">{stat.label}</div>
                    </div>
                );
            })}
        </div>
    );
};

export default QuickStatsWidget;
