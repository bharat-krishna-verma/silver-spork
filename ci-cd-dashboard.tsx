import React from 'react';
import { 
  LayoutDashboard, 
  Plug, 
  GitBranch, 
  Settings, 
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Terminal,
  Activity,
  TrendingUp,
  PlayCircle
} from 'lucide-react';

const CICDDashboard = () => {
  // Mock data
  const pipelines = [
    { id: 1, name: 'Backend-API', status: 'success', commit: 'a3f2c1d', time: '2m ago', duration: '3m 24s' },
    { id: 2, name: 'Frontend-Web', status: 'success', commit: 'b7e9f4a', time: '5m ago', duration: '2m 18s' },
    { id: 3, name: 'Mobile-App', status: 'failed', commit: 'c1d8e2b', time: '12m ago', duration: '4m 52s' },
    { id: 4, name: 'Data-Pipeline', status: 'running', commit: 'd4a7b3c', time: '1m ago', duration: '1m 45s' },
  ];

  const logs = [
    '✓ Installing dependencies...',
    '✓ Running tests (142 passed)',
    '✓ Building production bundle...',
    '→ Deploying to AWS S3...',
    '⚡ Invalidating CloudFront cache...',
  ];

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: Plug, label: 'Integrations', active: false },
    { icon: GitBranch, label: 'Pipelines', active: false },
    { icon: Settings, label: 'Settings', active: false },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      case 'failed': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'running': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="w-4 h-4" />;
      case 'failed': return <XCircle className="w-4 h-4" />;
      case 'running': return <PlayCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-gray-100 font-sans">
      {/* Sidebar */}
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
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-all ${
                item.active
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
              <p className="text-sm font-semibold text-white truncate">John Doe</p>
              <p className="text-xs text-gray-500 truncate">john@company.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-slate-900 border-b border-slate-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">System Overview</h2>
              <p className="text-sm text-gray-500 mt-1">Real-time pipeline monitoring</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-md">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-semibold text-emerald-400">All Systems Operational</span>
            </div>
          </div>
        </header>

        {/* Dashboard Grid */}
        <div className="p-6 grid grid-cols-12 gap-4">
          {/* Widget 1: Pipeline Status - Large */}
          <div className="col-span-12 lg:col-span-6 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-violet-400" />
                Recent Builds
              </h3>
              <span className="text-xs text-gray-500 bg-slate-800 px-2 py-1 rounded">
                Last 4 runs
              </span>
            </div>
            <div className="p-4 space-y-3">
              {pipelines.map((pipeline) => (
                <div
                  key={pipeline.id}
                  className={`p-4 rounded-md border ${getStatusColor(pipeline.status)} transition-all hover:scale-[1.02]`}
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

          {/* Widget 2: Metrics */}
          <div className="col-span-12 lg:col-span-3 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Metrics
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div className="text-center">
                <div className="text-5xl font-bold text-emerald-400 mb-2">94%</div>
                <div className="text-sm text-gray-500 uppercase tracking-wide">Success Rate</div>
                <div className="mt-4 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full w-[94%] bg-gradient-to-r from-emerald-500 to-green-400 rounded-full"></div>
                </div>
              </div>
              <div className="pt-6 border-t border-slate-800">
                <div className="text-center">
                  <div className="text-3xl font-bold text-violet-400 mb-2">3m 12s</div>
                  <div className="text-sm text-gray-500 uppercase tracking-wide">Avg Duration</div>
                </div>
              </div>
            </div>
          </div>

          {/* Widget 3: Active Runs */}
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
                  <div className="text-white font-bold mb-1">Deploy to AWS</div>
                  <div className="text-xs text-gray-400 font-mono">#d4a7b3c</div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>Progress</span>
                    <span>67%</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full w-[67%] bg-gradient-to-r from-yellow-500 to-orange-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-yellow-500/20">
                  <div className="text-xs text-gray-400">
                    <div className="flex justify-between mb-1">
                      <span>Started:</span>
                      <span className="text-gray-300">1m 45s ago</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Est. remaining:</span>
                      <span className="text-gray-300">~1m 20s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Widget 4: Logs */}
          <div className="col-span-12 lg:col-span-6 bg-slate-900 border border-slate-800 rounded-md">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-400" />
                Deployment Logs
              </h3>
              <span className="text-xs text-gray-500 bg-slate-800 px-2 py-1 rounded font-mono">
                Deploy to AWS
              </span>
            </div>
            <div className="p-4 bg-black/30 font-mono text-sm">
              {logs.map((log, idx) => (
                <div
                  key={idx}
                  className={`py-2 px-3 mb-1 rounded ${
                    idx === logs.length - 1 ? 'bg-cyan-500/10 text-cyan-400' : 'text-gray-400'
                  }`}
                >
                  <span className="text-gray-600 mr-3">[{String(idx + 1).padStart(2, '0')}]</span>
                  {log}
                </div>
              ))}
            </div>
          </div>

          {/* Widget 5: Quick Stats Grid */}
          <div className="col-span-12 lg:col-span-6 grid grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-md p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 bg-emerald-500/20 rounded-md flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white mb-1">47</div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Successful</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-md p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 bg-red-500/20 rounded-md flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white mb-1">3</div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Failed</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-md p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 bg-yellow-500/20 rounded-md flex items-center justify-center">
                  <Clock className="w-5 h-5 text-yellow-400" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white mb-1">2</div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Running</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CICDDashboard;
