import React from 'react';
import { TrendingUp } from 'lucide-react';

interface MetricsWidgetProps {
    successRate: number;
    avgDuration: string;
}

/**
 * MetricsWidget Component
 * 
 * Displays build success rate and average duration metrics
 */
const MetricsWidget: React.FC<MetricsWidgetProps> = ({ successRate, avgDuration }) => {
    return (
        <div className="col-span-12 lg:col-span-3 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    Metrics
                </h3>
            </div>
            <div className="p-6 space-y-6">
                {/* Success Rate */}
                <div className="text-center">
                    <div className="text-5xl font-bold text-emerald-400 mb-2">{successRate}%</div>
                    <div className="text-sm text-gray-500 uppercase tracking-wide">Success Rate</div>
                    <div className="mt-4 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full transition-all duration-500"
                            style={{ width: `${successRate}%` }}
                        ></div>
                    </div>
                </div>

                {/* Average Duration */}
                <div className="pt-6 border-t border-slate-800">
                    <div className="text-center">
                        <div className="text-3xl font-bold text-violet-400 mb-2">{avgDuration}</div>
                        <div className="text-sm text-gray-500 uppercase tracking-wide">Avg Duration</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MetricsWidget;
