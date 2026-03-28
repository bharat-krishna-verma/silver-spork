import React from 'react';
import { PlayCircle } from 'lucide-react';
import { ActiveRun } from '../../types/dashboard.types';

interface ActiveRunsWidgetProps {
    activeRun: ActiveRun;
}

/**
 * ActiveRunsWidget Component
 * 
 * Displays currently running pipeline with progress indicator
 */
const ActiveRunsWidget: React.FC<ActiveRunsWidgetProps> = ({ activeRun }) => {
    return (
        <div className="col-span-12 lg:col-span-3 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <PlayCircle className="w-5 h-5 text-yellow-400" />
                    Active Runs
                </h3>
            </div>
            <div className="p-4">
                <div className="p-4 rounded-md border border-yellow-500/30 bg-yellow-500/10">
                    <div className="flex items-center gap-2 mb-3">
                        <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                        <span className="font-semibold text-yellow-400">In Progress</span>
                    </div>
                    <div className="mb-4">
                        <div className="text-white font-bold mb-1">{activeRun.name}</div>
                        <div className="text-xs text-gray-400 font-mono">#{activeRun.commit}</div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>Progress</span>
                            <span>{activeRun.progress}%</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-yellow-500 to-orange-400 rounded-full animate-pulse transition-all duration-500"
                                style={{ width: `${activeRun.progress}%` }}
                            ></div>
                        </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-yellow-500/20">
                        <div className="text-xs text-gray-400">
                            <div className="flex justify-between mb-1">
                                <span>Started:</span>
                                <span className="text-gray-300">{activeRun.startedAt}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Est. remaining:</span>
                                <span className="text-gray-300">{activeRun.estimatedRemaining}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActiveRunsWidget;
