import React from 'react';
import { GitBranch, CheckCircle2, XCircle, PlayCircle, Clock } from 'lucide-react';
import { Pipeline, PipelineStatus } from '../../types/dashboard.types';

interface PipelineStatusWidgetProps {
    pipelines: Pipeline[];
}

/**
 * PipelineStatusWidget Component
 * 
 * Displays recent pipeline builds with status indicators
 */
const PipelineStatusWidget: React.FC<PipelineStatusWidgetProps> = ({ pipelines }) => {
    const getStatusColor = (status: PipelineStatus): string => {
        switch (status) {
            case 'success':
                return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
            case 'failed':
                return 'text-red-400 bg-red-500/10 border-red-500/30';
            case 'running':
                return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
            default:
                return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
        }
    };

    const getStatusIcon = (status: PipelineStatus) => {
        switch (status) {
            case 'success':
                return <CheckCircle2 className="w-4 h-4" />;
            case 'failed':
                return <XCircle className="w-4 h-4" />;
            case 'running':
                return <PlayCircle className="w-4 h-4" />;
            default:
                return <Clock className="w-4 h-4" />;
        }
    };

    return (
        <div className="col-span-12 lg:col-span-6 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <GitBranch className="w-5 h-5 text-violet-400" />
                    Recent Builds
                </h3>
                <span className="text-xs text-gray-500 bg-slate-800 px-2 py-1 rounded">
                    Last {pipelines.length} runs
                </span>
            </div>
            <div className="p-4 space-y-3">
                {pipelines.map((pipeline) => (
                    <div
                        key={pipeline.id}
                        className={`p-4 rounded-md border ${getStatusColor(pipeline.status)} transition-all hover:scale-[1.02] cursor-pointer`}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                {getStatusIcon(pipeline.status)}
                                <span className="font-semibold">{pipeline.name}</span>
                            </div>
                            <span className="text-xs opacity-75">{pipeline.time}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs opacity-75">
                            <span className="font-mono">#{pipeline.commit}</span>
                            <span>•</span>
                            <span>{pipeline.duration}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PipelineStatusWidget;
