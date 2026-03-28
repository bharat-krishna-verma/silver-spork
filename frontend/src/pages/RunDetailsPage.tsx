import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Terminal, Download, RefreshCw } from 'lucide-react';

/**
 * RunDetailsPage Component
 * 
 * Deep dive into a specific build run with terminal/logs view.
 */
const RunDetailsPage: React.FC = () => {
    const { id, runId } = useParams<{ id: string; runId: string }>();

    // Mock run data
    const run = {
        id: runId,
        pipelineId: id,
        pipelineName: 'Backend-API',
        commit: 'a3f2c1d',
        message: 'Fix authentication bug',
        status: 'success',
        duration: '3m 24s',
        startedAt: '2024-12-05 18:30:15',
    };

    // Mock logs
    const logs = [
        { time: '18:30:15', level: 'info', message: '🚀 Starting build process...' },
        { time: '18:30:16', level: 'info', message: '📦 Installing dependencies...' },
        { time: '18:30:45', level: 'success', message: '✓ Dependencies installed successfully' },
        { time: '18:30:46', level: 'info', message: '🧪 Running tests...' },
        { time: '18:31:20', level: 'success', message: '✓ All tests passed (142/142)' },
        { time: '18:31:21', level: 'info', message: '🔨 Building production bundle...' },
        { time: '18:32:45', level: 'success', message: '✓ Build completed successfully' },
        { time: '18:32:46', level: 'info', message: '📤 Deploying to production...' },
        { time: '18:33:15', level: 'success', message: '✓ Deployment successful' },
        { time: '18:33:16', level: 'info', message: '⚡ Invalidating CDN cache...' },
        { time: '18:33:39', level: 'success', message: '✓ Cache invalidated' },
        { time: '18:33:39', level: 'success', message: '🎉 Pipeline completed successfully!' },
    ];

    const getLevelColor = (level: string) => {
        switch (level) {
            case 'success':
                return 'text-emerald-400';
            case 'error':
                return 'text-red-400';
            case 'warning':
                return 'text-yellow-400';
            default:
                return 'text-gray-400';
        }
    };

    return (
        <div className="p-6">
            {/* Back Button */}
            <Link
                to={`/pipelines/${id}`}
                className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to Pipeline
            </Link>

            {/* Run Header */}
            <div className="mb-6 p-6 bg-slate-900 border border-slate-800 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-white mb-2">
                            {run.pipelineName} - Run #{run.id}
                        </h1>
                        <p className="text-gray-400">{run.message}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button className="p-2 text-gray-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors">
                            <RefreshCw className="w-5 h-5" />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors">
                            <Download className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Run Info */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-800">
                    <div>
                        <p className="text-sm text-gray-500 mb-1">Commit</p>
                        <p className="font-mono text-white">#{run.commit}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 mb-1">Status</p>
                        <p className="text-emerald-400 font-semibold capitalize">{run.status}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 mb-1">Duration</p>
                        <p className="text-white">{run.duration}</p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 mb-1">Started At</p>
                        <p className="text-white">{run.startedAt}</p>
                    </div>
                </div>
            </div>

            {/* Terminal/Logs View */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-slate-800">
                    <div className="flex items-center gap-2 text-white">
                        <Terminal className="w-5 h-5 text-cyan-400" />
                        <span className="font-semibold">Build Logs</span>
                    </div>
                    <span className="text-sm text-gray-500">{logs.length} lines</span>
                </div>

                {/* Logs Container */}
                <div className="p-4 bg-black/30 font-mono text-sm max-h-[600px] overflow-auto">
                    {logs.map((log, idx) => (
                        <div key={idx} className="py-1 hover:bg-slate-800/50 px-2 rounded">
                            <span className="text-gray-600 mr-3">[{log.time}]</span>
                            <span className={getLevelColor(log.level)}>{log.message}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default RunDetailsPage;
