import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
    ArrowRight, Activity, Shield, Zap, Github,
    CheckCircle2, XCircle, Bell, Search, BarChart3,
    Webhook, Lock, ChevronRight, TrendingUp,
    RefreshCw, ExternalLink, FolderGit2
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';

/* ─── Tiny animation hook ─────────────────────────────────────────────────── */
const useInView = (threshold = 0.15) => {
    const ref = useRef<HTMLDivElement>(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
        obs.observe(el);
        return () => obs.disconnect();
    }, [threshold]);
    return { ref, inView };
};

/* ─── Animated counter ────────────────────────────────────────────────────── */
const Counter: React.FC<{ to: number; suffix?: string; duration?: number }> = ({ to, suffix = '', duration = 1800 }) => {
    const [val, setVal] = useState(0);
    const { ref, inView } = useInView();
    useEffect(() => {
        if (!inView) return;
        let start = 0;
        const step = to / (duration / 16);
        const t = setInterval(() => {
            start += step;
            if (start >= to) { setVal(to); clearInterval(t); }
            else setVal(Math.floor(start));
        }, 16);
        return () => clearInterval(t);
    }, [inView, to, duration]);
    return <span ref={ref}>{val.toLocaleString()}{suffix}</span>;
};

/* ─── Floating code card ─────────────────────────────────────────────────── */
const PipelineCard: React.FC<{ status: 'success' | 'failed' | 'running'; name: string; repo: string; time: string; delay?: string }> = ({ status, name, repo, time, delay = '0s' }) => {
    const cfg = {
        success: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', dot: 'bg-emerald-400', label: 'Success' },
        failed:  { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', dot: 'bg-red-400', label: 'Failed' },
        running: { icon: RefreshCw, color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', dot: 'bg-yellow-400', label: 'Running' },
    }[status];
    const Icon = cfg.icon;
    return (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${cfg.border} ${cfg.bg} backdrop-blur-sm`}
            style={{ animation: `float 4s ease-in-out infinite`, animationDelay: delay }}>
            <Icon className={`w-4 h-4 ${cfg.color} ${status === 'running' ? 'animate-pulse' : ''} flex-shrink-0`} />
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{name}</p>
                <p className="text-xs text-gray-500 truncate">{repo}</p>
            </div>
            <div className="text-right flex-shrink-0">
                <span className={`text-xs font-bold ${cfg.color}`}>{cfg.label}</span>
                <p className="text-xs text-gray-600">{time}</p>
            </div>
        </div>
    );
};

/* ─── Step card ──────────────────────────────────────────────────────────── */
const Step: React.FC<{ n: string; icon: React.FC<any>; title: string; desc: string; inView: boolean; delay: number }> = ({ n, icon: Icon, title, desc, inView, delay }) => (
    <div className="flex gap-5" style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-30px)', transition: `all 0.6s ease ${delay}ms` }}>
        <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-violet-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">{n}</div>
            <div className="w-px flex-1 bg-gradient-to-b from-violet-600/50 to-transparent mt-2" />
        </div>
        <div className="pb-8">
            <div className="flex items-center gap-2 mb-1">
                <Icon className="w-4 h-4 text-violet-400" />
                <h3 className="text-lg font-bold text-white">{title}</h3>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
        </div>
    </div>
);

/* ─── Feature card ───────────────────────────────────────────────────────── */
const Feature: React.FC<{ icon: React.FC<any>; title: string; desc: string; color: string; bg: string; border: string; inView: boolean; delay: number }> = ({ icon: Icon, title, desc, color, bg, border, inView, delay }) => (
    <div className={`p-6 rounded-2xl border ${border} ${bg} backdrop-blur-sm group hover:scale-[1.02] transition-all duration-300`}
        style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(30px)', transition: `all 0.6s ease ${delay}ms` }}>
        <div className={`w-12 h-12 rounded-xl ${bg} border ${border} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
            <Icon className={`w-6 h-6 ${color}`} />
        </div>
        <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
        <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
    </div>
);

/* ═══════════════════════════════════════════════════════════════════════════ */
const LandingPage: React.FC = () => {
    const { isSignedIn, isLoaded } = useAuth();

    const featuresSection = useInView();
    const stepsSection    = useInView();
    const statsSection    = useInView();
    const techSection     = useInView();
    const ctaSection      = useInView();

    // Typewriter effect for hero headline
    const words = ['GitHub Actions', 'GitLab CI', 'Bitbucket Pipelines'];
    const [wordIdx, setWordIdx] = useState(0);
    const [charIdx, setCharIdx] = useState(0);
    const [deleting, setDeleting] = useState(false);
    const [displayed, setDisplayed] = useState('');

    useEffect(() => {
        const current = words[wordIdx];
        let timeout: ReturnType<typeof setTimeout>;
        if (!deleting && charIdx <= current.length) {
            timeout = setTimeout(() => {
                setDisplayed(current.slice(0, charIdx));
                setCharIdx(c => c + 1);
            }, 80);
        } else if (deleting && charIdx >= 0) {
            timeout = setTimeout(() => {
                setDisplayed(current.slice(0, charIdx));
                setCharIdx(c => c - 1);
            }, 45);
        } else if (charIdx > current.length) {
            timeout = setTimeout(() => setDeleting(true), 1800);
        } else {
            setDeleting(false);
            setWordIdx(i => (i + 1) % words.length);
            setCharIdx(0);
        }
        return () => clearTimeout(timeout);
    }, [charIdx, deleting, wordIdx]);

    if (isLoaded && isSignedIn) return <Navigate to="/dashboard" replace />;

    return (
        <div className="min-h-screen bg-[#050b18] text-white overflow-x-hidden">

            {/* ── Global CSS animations injected ─────────────────────────── */}
            <style>{`
                @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
                @keyframes glow  { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
                @keyframes slideIn { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform:none; } }
                @keyframes pulse-ring { 0% { transform: scale(1); opacity:0.8; } 100% { transform: scale(2.2); opacity:0; } }
                @keyframes beam { 0%,100% { opacity:0.2; } 50% { opacity:0.7; } }
                .animate-slideIn { animation: slideIn 0.8s ease forwards; }
            `}</style>

            {/* ── Sticky nav ─────────────────────────────────────────────── */}
            <nav className="sticky top-0 z-50 border-b border-white/5 bg-[#050b18]/80 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-700 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/30">
                            <Activity className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">CI/CD Hub</span>
                    </div>
                    <div className="hidden md:flex items-center gap-8 text-sm text-gray-400">
                        <a href="#features" className="hover:text-white transition-colors">Features</a>
                        <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
                        <a href="#tech" className="hover:text-white transition-colors">Stack</a>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link to="/sign-in" className="px-4 py-2 text-sm text-gray-300 hover:text-white transition-colors">Sign In</Link>
                        <Link to="/sign-up" className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 hover:scale-105">
                            Get Started →
                        </Link>
                    </div>
                </div>
            </nav>

            {/* ── Hero ───────────────────────────────────────────────────── */}
            <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden px-6 pt-8">

                {/* Background radial glow */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-violet-600/10 rounded-full blur-[120px]" style={{ animation: 'glow 4s ease-in-out infinite' }} />
                    <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-blue-600/8 rounded-full blur-[100px]" style={{ animation: 'glow 5s ease-in-out infinite 1s' }} />
                    {/* Grid overlay */}
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(139,92,246,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.04)_1px,transparent_1px)] bg-[size:60px_60px]" />
                </div>

                <div className="relative max-w-7xl mx-auto w-full">
                    <div className="grid lg:grid-cols-2 gap-16 items-center">

                        {/* Left: Copy */}
                        <div className="animate-slideIn">
                            {/* Badge */}
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-300 text-xs font-semibold mb-6 tracking-wide">
                                <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                                Real-time CI/CD Monitoring Platform
                            </div>

                            <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight mb-6">
                                <span className="bg-gradient-to-r from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
                                    One Dashboard.<br />All Your Pipelines.
                                </span>
                            </h1>

                            {/* Typewriter */}
                            <div className="flex items-center gap-2 mb-6">
                                <span className="text-xl text-gray-400">Monitor</span>
                                <span className="text-xl font-bold text-violet-400 min-w-[280px]">
                                    {displayed}<span className="animate-pulse">|</span>
                                </span>
                            </div>

                            <p className="text-gray-400 text-lg leading-relaxed mb-8 max-w-lg">
                                Aggregate builds, deployments, and alerts from GitHub, GitLab, and Bitbucket into a single intelligent hub. Catch failures before they matter.
                            </p>

                            <div className="flex flex-wrap items-center gap-4">
                                <Link to="/sign-up" className="inline-flex items-center gap-2 px-7 py-3.5 bg-violet-600 hover:bg-violet-500 rounded-xl font-bold text-base transition-all shadow-xl shadow-violet-600/30 hover:shadow-violet-600/50 hover:scale-105">
                                    Start for Free <ArrowRight className="w-5 h-5" />
                                </Link>
                                <Link to="/sign-in" className="inline-flex items-center gap-2 px-7 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-semibold text-sm transition-all backdrop-blur-sm">
                                    Sign In <ChevronRight className="w-4 h-4 text-gray-400" />
                                </Link>
                            </div>

                            {/* Social proof */}
                            <div className="mt-8 flex items-center gap-4 text-sm text-gray-500">
                                <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => <span key={i} className="text-yellow-400 text-sm">★</span>)}
                                </div>
                                <span>Built with <span className="text-violet-400 font-medium">TypeScript + Prisma + React</span></span>
                            </div>
                        </div>

                        {/* Right: Live pipeline preview */}
                        <div className="relative" style={{ animation: 'slideIn 1s ease 0.3s both' }}>
                            {/* Main card */}
                            <div className="relative bg-slate-900/80 border border-slate-700/60 rounded-2xl p-5 backdrop-blur-xl shadow-2xl shadow-black/50">
                                {/* Fake topbar */}
                                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                    </div>
                                    <span className="text-xs text-gray-500 font-mono">CI/CD Hub — Pipeline Monitor</span>
                                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                </div>

                                {/* Search bar mock */}
                                <div className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg mb-4">
                                    <Search className="w-3.5 h-3.5 text-gray-500" />
                                    <span className="text-xs text-gray-500">Search pipelines, deployments...</span>
                                </div>

                                {/* Pipeline cards */}
                                <div className="space-y-2.5">
                                    <PipelineCard status="success" name="Backend API Build" repo="org/backend-service" time="2m ago" delay="0s" />
                                    <PipelineCard status="running" name="Frontend Deploy" repo="org/frontend-web" time="Running" delay="0.5s" />
                                    <PipelineCard status="failed"  name="Mobile Integration" repo="org/mobile-app" time="4m ago" delay="1s" />
                                    <PipelineCard status="success" name="Data Pipeline ETL" repo="org/data-service" time="12m ago" delay="1.5s" />
                                </div>

                                {/* Bottom metrics strip */}
                                <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center">
                                    {[
                                        { label: 'Success Rate', value: '94%', color: 'text-emerald-400' },
                                        { label: 'Avg Duration', value: '3m 12s', color: 'text-violet-400' },
                                        { label: 'Active Runs', value: '2', color: 'text-yellow-400' },
                                    ].map(m => (
                                        <div key={m.label}>
                                            <p className={`text-base font-bold ${m.color}`}>{m.value}</p>
                                            <p className="text-xs text-gray-600">{m.label}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Floating notification badge */}
                            <div className="absolute -top-4 -right-4 flex items-center gap-2 px-3 py-2 bg-red-500/90 backdrop-blur-sm rounded-xl shadow-lg text-xs font-bold text-white"
                                style={{ animation: 'float 3s ease-in-out infinite' }}>
                                <Bell className="w-3.5 h-3.5" /> Pipeline Failed
                            </div>

                            {/* Floating analytics badge */}
                            <div className="absolute -bottom-4 -left-4 flex items-center gap-2 px-3 py-2 bg-violet-600/90 backdrop-blur-sm rounded-xl shadow-lg text-xs font-bold text-white"
                                style={{ animation: 'float 3.5s ease-in-out infinite 0.5s' }}>
                                <BarChart3 className="w-3.5 h-3.5" /> Analytics Live
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Stats band ─────────────────────────────────────────────── */}
            <section className="py-16 border-y border-white/5 bg-white/[0.02]" ref={statsSection.ref}>
                <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                    {[
                        { val: 3,    suf: '+',  label: 'Git Providers', color: 'text-violet-400' },
                        { val: 100,  suf: '%',  label: 'Real-time Data', color: 'text-emerald-400' },
                        { val: 256,  suf: '-bit', label: 'Token Encryption', color: 'text-blue-400' },
                        { val: 10,   suf: '+',  label: 'Feature Phases', color: 'text-yellow-400' },
                    ].map(s => (
                        <div key={s.label} style={{ opacity: statsSection.inView ? 1 : 0, transform: statsSection.inView ? 'none' : 'translateY(20px)', transition: 'all 0.6s ease' }}>
                            <p className={`text-4xl font-extrabold ${s.color}`}>
                                <Counter to={s.val} suffix={s.suf} />
                            </p>
                            <p className="text-gray-500 text-sm mt-1">{s.label}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── Features ───────────────────────────────────────────────── */}
            <section id="features" className="py-24 px-6" ref={featuresSection.ref}>
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16" style={{ opacity: featuresSection.inView ? 1 : 0, transform: featuresSection.inView ? 'none' : 'translateY(20px)', transition: 'all 0.6s ease' }}>
                        <p className="text-violet-400 text-sm font-semibold uppercase tracking-widest mb-3">Capabilities</p>
                        <h2 className="text-4xl font-extrabold text-white mb-4">Everything in one place</h2>
                        <p className="text-gray-400 max-w-xl mx-auto">No more tab-switching between GitHub, GitLab, and Bitbucket. CI/CD Hub unifies it all.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[
                            { icon: Activity,    title: 'Real-time SSE Updates',    desc: 'Server-Sent Events stream pipeline state changes to your browser instantly — no polling, no refresh needed.', color: 'text-emerald-400', bg: 'bg-emerald-500/8', border: 'border-emerald-500/20' },
                            { icon: Github,      title: 'Multi-Platform OAuth',     desc: 'One-click OAuth with GitHub, GitLab, and Bitbucket. Tokens are stored with AES-256-GCM encryption at rest.', color: 'text-violet-400', bg: 'bg-violet-500/8', border: 'border-violet-500/20' },
                            { icon: Search,      title: 'Unified Global Search',    desc: 'Debounced full-text search across pipelines, deployments, and all your monitored repositories simultaneously.', color: 'text-blue-400', bg: 'bg-blue-500/8', border: 'border-blue-500/20' },
                            { icon: BarChart3,   title: 'Analytics Dashboard',      desc: 'Success rate trends, build frequency charts, average durations, and longest-running job analysis across 14 days.', color: 'text-yellow-400', bg: 'bg-yellow-500/8', border: 'border-yellow-500/20' },
                            { icon: Bell,        title: 'Smart Notifications',      desc: 'Auto-alerts for pipeline failures, stuck runs (> 30 min), and fresh deployments. Polled every 60 seconds.', color: 'text-red-400', bg: 'bg-red-500/8', border: 'border-red-500/20' },
                            { icon: Webhook,     title: 'Auto Webhook Setup',       desc: 'Webhooks on GitHub, GitLab, and Bitbucket are automatically registered when you add a repo to monitor.', color: 'text-cyan-400', bg: 'bg-cyan-500/8', border: 'border-cyan-500/20' },
                            { icon: Shield,      title: 'AES-256 Encryption',       desc: 'OAuth access tokens are encrypted before hitting the database. Rate limiting + Helmet guard every endpoint.', color: 'text-pink-400', bg: 'bg-pink-500/8', border: 'border-pink-500/20' },
                            { icon: TrendingUp,  title: 'Deployment Tracking',      desc: 'Track every deployment event across environments with commit hash, branch, status, and triggered-by metadata.', color: 'text-orange-400', bg: 'bg-orange-500/8', border: 'border-orange-500/20' },
                            { icon: Lock,        title: 'Clerk Auth + RBAC',        desc: 'Social login with GitHub/GitLab identity via Clerk. Every API route is protected with JWT middleware.', color: 'text-slate-300', bg: 'bg-slate-500/8', border: 'border-slate-500/20' },
                        ].map((f, i) => (
                            <Feature key={f.title} {...f} inView={featuresSection.inView} delay={i * 70} />
                        ))}
                    </div>
                </div>
            </section>

            {/* ── How it works ───────────────────────────────────────────── */}
            <section id="how-it-works" className="py-24 px-6 bg-gradient-to-b from-violet-950/10 to-transparent" ref={stepsSection.ref}>
                <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
                    {/* Left: steps */}
                    <div>
                        <p className="text-violet-400 text-sm font-semibold uppercase tracking-widest mb-3">How it works</p>
                        <h2 className="text-4xl font-extrabold text-white mb-10">From zero to monitoring<br/>in three steps</h2>
                        <div className="space-y-0">
                            {[
                                { icon: Github,     title: 'Connect your Git provider',    desc: 'Sign in with GitHub, GitLab, or Bitbucket via OAuth. CI/CD Hub syncs your identity and securely stores your access token with AES-256 encryption.' },
                                { icon: FolderGit2, title: 'Choose repos to monitor',      desc: 'Browse all your repositories from the Integrations page. Click "+" to add any repo — webhooks are registered automatically on the provider.' },
                                { icon: Activity,   title: 'Sync, track, and get alerted', desc: 'Hit Sync to pull pipeline runs from GitHub Actions, GitLab CI, or Bitbucket Pipelines. Watch status update in real-time through Server-Sent Events.' },
                            ].map((s, i) => (
                                <Step key={s.title} n={String(i + 1)} icon={s.icon} title={s.title} desc={s.desc} inView={stepsSection.inView} delay={i * 150} />
                            ))}
                        </div>
                    </div>

                    {/* Right: terminal-style card */}
                    <div style={{ opacity: stepsSection.inView ? 1 : 0, transform: stepsSection.inView ? 'none' : 'translateX(40px)', transition: 'all 0.8s ease 0.3s' }}>
                        <div className="bg-[#0d1117] border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl shadow-black/60">
                            {/* Tab bar */}
                            <div className="flex items-center gap-1 px-4 py-3 bg-slate-900/80 border-b border-slate-800">
                                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                                <span className="ml-3 text-xs text-gray-500 font-mono">webhook_handler.ts</span>
                            </div>
                            {/* Code */}
                            <div className="p-5 font-mono text-xs leading-6 text-gray-300 space-y-0.5">
                                <p><span className="text-gray-600">1  </span><span className="text-pink-400">app</span>.<span className="text-blue-400">post</span>(<span className="text-emerald-300">'/api/webhooks/github'</span>, <span className="text-yellow-300">async</span> (req, res) =&gt; {'{'}</p>
                                <p><span className="text-gray-600">2  </span>  <span className="text-purple-400">const</span> event = req.headers[<span className="text-emerald-300">'x-github-event'</span>];</p>
                                <p><span className="text-gray-600">3  </span>  <span className="text-blue-400">if</span> (event === <span className="text-emerald-300">'workflow_run'</span>) {'{'}</p>
                                <p><span className="text-gray-600">4  </span>    <span className="text-purple-400">await</span> <span className="text-blue-400">upsertPipelineRun</span>(req.body);</p>
                                <p><span className="text-gray-600">5  </span>    <span className="text-pink-400">broadcastSSE</span>(<span className="text-emerald-300">'pipeline.updated'</span>, run);</p>
                                <p><span className="text-gray-600">6  </span>  {'}'}</p>
                                <p><span className="text-gray-600">7  </span>  res.json({'{'} <span className="text-yellow-300">received</span>: <span className="text-orange-300">true</span> {'}'});</p>
                                <p><span className="text-gray-600">8  </span>{'}'});</p>
                                {/* SSE flash */}
                                <div className="mt-3 pt-3 border-t border-slate-800 text-xs">
                                    <p className="text-gray-600"># Server-Sent Event fired to all connected clients</p>
                                    <p className="text-emerald-400 mt-1">▸ event: pipeline.updated</p>
                                    <p className="text-gray-400">  data: {'{ "pipelineId": "clx2...", "status": "SUCCESS" }'}</p>
                                    <p className="text-violet-400 mt-1">▸ UI re-renders instantly. No polling.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Tech Stack ─────────────────────────────────────────────── */}
            <section id="tech" className="py-24 px-6" ref={techSection.ref}>
                <div className="max-w-5xl mx-auto text-center">
                    <p className="text-violet-400 text-sm font-semibold uppercase tracking-widest mb-3">Technology Stack</p>
                    <h2 className="text-4xl font-extrabold text-white mb-4">Built with modern tools</h2>
                    <p className="text-gray-400 mb-12 max-w-lg mx-auto">Production-grade technologies chosen for performance, type safety, and developer experience.</p>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {[
                            { name: 'React + Vite',      desc: 'Frontend',          color: 'from-cyan-500 to-blue-600' },
                            { name: 'TypeScript',        desc: 'Type Safety',       color: 'from-blue-500 to-indigo-600' },
                            { name: 'Express.js',        desc: 'Backend API',       color: 'from-gray-500 to-slate-600' },
                            { name: 'Prisma ORM',        desc: 'Database Layer',    color: 'from-teal-500 to-emerald-600' },
                            { name: 'PostgreSQL',        desc: 'on Supabase',       color: 'from-blue-600 to-purple-600' },
                            { name: 'Clerk Auth',        desc: 'Identity',          color: 'from-violet-500 to-purple-700' },
                            { name: 'Tailwind CSS',      desc: 'Styling',           color: 'from-sky-500 to-cyan-600' },
                            { name: 'AES-256-GCM',       desc: 'Encryption',        color: 'from-rose-500 to-red-600' },
                        ].map((t, i) => (
                            <div key={t.name}
                                className="p-4 bg-white/3 border border-white/8 rounded-xl backdrop-blur-sm hover:bg-white/6 hover:scale-105 transition-all duration-300 cursor-default"
                                style={{ opacity: techSection.inView ? 1 : 0, transform: techSection.inView ? 'none' : 'translateY(20px)', transition: `all 0.5s ease ${i * 60}ms` }}>
                                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${t.color} flex items-center justify-center mb-2 mx-auto shadow-lg`}>
                                    <span className="text-white text-xs font-bold">{t.name[0]}</span>
                                </div>
                                <p className="text-sm font-bold text-white">{t.name}</p>
                                <p className="text-xs text-gray-500">{t.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Architecture diagram ────────────────────────────────────── */}
            <section className="py-20 px-6 bg-gradient-to-b from-transparent via-violet-950/10 to-transparent">
                <div className="max-w-4xl mx-auto text-center">
                    <p className="text-violet-400 text-sm font-semibold uppercase tracking-widest mb-3">Architecture</p>
                    <h2 className="text-3xl font-extrabold text-white mb-10">System flow at a glance</h2>

                    <div className="relative flex flex-col md:flex-row items-center justify-between gap-4">
                        {[
                            { icon: Github,     label: 'GitHub /\nGitLab /\nBitbucket', color: 'border-gray-600 bg-gray-800/50' },
                            { icon: Webhook,    label: 'Webhooks &\nOAuth API',           color: 'border-violet-600/50 bg-violet-900/20' },
                            { icon: Activity,   label: 'Express +\nPrisma Backend',      color: 'border-violet-600/50 bg-violet-900/20' },
                            { icon: RefreshCw,  label: 'SSE\nReal-time',                 color: 'border-blue-600/50 bg-blue-900/20' },
                            { icon: BarChart3,  label: 'React\nDashboard',               color: 'border-emerald-600/50 bg-emerald-900/20' },
                        ].map((node, i) => {
                            const Icon = node.icon;
                            return (
                                <React.Fragment key={node.label}>
                                    <div className={`flex flex-col items-center gap-2 p-4 rounded-xl border ${node.color} min-w-[100px] flex-shrink-0`}>
                                        <Icon className="w-6 h-6 text-white" />
                                        <p className="text-xs text-gray-300 font-medium leading-tight whitespace-pre-line">{node.label}</p>
                                    </div>
                                    {i < 4 && (
                                        <div className="flex-1 flex items-center justify-center text-violet-500">
                                            <div className="hidden md:block w-full h-px bg-gradient-to-r from-violet-600/30 via-violet-500/60 to-violet-600/30 relative">
                                                <ArrowRight className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 text-violet-400" />
                                            </div>
                                            <ArrowRight className="md:hidden w-4 h-4 rotate-90 text-violet-500" />
                                        </div>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ── CTA ────────────────────────────────────────────────────── */}
            <section className="py-24 px-6" ref={ctaSection.ref}>
                <div className="max-w-3xl mx-auto text-center"
                    style={{ opacity: ctaSection.inView ? 1 : 0, transform: ctaSection.inView ? 'none' : 'translateY(30px)', transition: 'all 0.7s ease' }}>
                    {/* Glowing ring */}
                    <div className="relative inline-flex items-center justify-center mb-8">
                        <div className="w-20 h-20 rounded-full bg-violet-600/20 border border-violet-500/40 flex items-center justify-center relative">
                            <div className="absolute inset-0 rounded-full border border-violet-500/20" style={{ animation: 'pulse-ring 2s ease-out infinite' }} />
                            <Zap className="w-8 h-8 text-violet-400" />
                        </div>
                    </div>

                    <h2 className="text-5xl font-extrabold text-white mb-5">
                        Ready to get <span className="bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">started?</span>
                    </h2>
                    <p className="text-gray-400 text-lg mb-10 max-w-xl mx-auto">
                        Connect your first Git provider in under 60 seconds. No credit card. No setup headaches.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link to="/sign-up"
                            className="inline-flex items-center gap-2 px-8 py-4 bg-violet-600 hover:bg-violet-500 text-white font-bold text-lg rounded-xl transition-all shadow-2xl shadow-violet-600/30 hover:shadow-violet-500/50 hover:scale-105">
                            Create Free Account <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link to="/sign-in"
                            className="inline-flex items-center gap-2 px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl font-semibold text-base transition-all">
                            Already have an account <ExternalLink className="w-4 h-4 text-gray-400" />
                        </Link>
                    </div>

                    {/* checkmarks */}
                    <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-gray-500">
                        {['OAuth with GitHub & GitLab', 'AES-256 Token Encryption', 'Real-time SSE Streaming', 'Auto Webhook Registration'].map(item => (
                            <div key={item} className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span>{item}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Footer ─────────────────────────────────────────────────── */}
            <footer className="border-t border-white/5 py-10 px-6">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-gradient-to-br from-violet-500 to-purple-700 rounded-lg flex items-center justify-center">
                            <Activity className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-bold text-white">CI/CD Hub</span>
                        <span className="text-gray-600 text-xs ml-2">© 2026 · All rights reserved</span>
                    </div>
                    <div className="flex items-center gap-6 text-sm text-gray-500">
                        <span>Built with React + Express + Prisma + PostgreSQL</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                        <Link to="/sign-in" className="hover:text-white transition-colors">Sign In</Link>
                        <Link to="/sign-up" className="px-4 py-1.5 bg-violet-600/20 border border-violet-500/30 rounded-lg hover:bg-violet-600/30 text-violet-300 transition-colors font-medium">Get Started</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
