import React from 'react';
import { Terminal } from 'lucide-react';

interface LogsWidgetProps {
    logs: string[];
    pipelineName: string;
}

/**
 * LogsWidget Component
 * 
 * Terminal-style log viewer for deployment logs
 */
const LogsWidget: React.FC<LogsWidgetProps> = ({ logs, pipelineName }) => {
    return (
        <div className="col-span-12 lg:col-span-6 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-cyan-400" />
                    Deployment Logs
                </h3>
                <span className="text-xs text-gray-500 bg-slate-800 px-2 py-1 rounded font-mono">
                    {pipelineName}
                </span>
            </div>
            <div className="p-4 bg-black/30 font-mono text-sm">
                {logs.map((log, idx) => (
                    <div
                        key={idx}
                        className={`py-2 px-3 mb-1 rounded ${idx === logs.length - 1 ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400'
                            }`}
                    >
                        <span className="text-gray-600 mr-3">[{String(idx + 1).padStart(2, '0')}]</span>
                        {log}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LogsWidget;
