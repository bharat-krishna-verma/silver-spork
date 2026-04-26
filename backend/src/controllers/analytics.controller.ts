import { Request, Response } from 'express';
import { prisma, isDbError } from '../lib/prisma';

export class AnalyticsController {
    /**
     * GET /api/analytics
     * Fetches real CI/CD metrics over three time boundaries (Today, Last 7 Days, Last 14 Days)
     */
    static async getDashboardMetrics(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            // Define Time Boundaries
            const now = new Date();
            
            const startOfToday = new Date(now);
            startOfToday.setHours(0, 0, 0, 0);

            const startOf7Days = new Date(now);
            startOf7Days.setDate(now.getDate() - 7);

            const startOf14Days = new Date(now);
            startOf14Days.setDate(now.getDate() - 14);

            // Fetch all runs belonging to user's pipelines inside the maximum window
            const runs = await prisma.pipelineRun.findMany({
                where: {
                    startedAt: { gte: startOf14Days },
                    pipeline: { userId: user.id }
                },
                include: {
                    pipeline: { select: { name: true, repoFullName: true } }
                },
                orderBy: { startedAt: 'desc' },
            });

            // 1. buildComparison (Total counts per period)
            const runsToday = runs.filter((r: any) => r.startedAt >= startOfToday);
            const runs7Days = runs.filter((r: any) => r.startedAt >= startOf7Days);

            const buildComparison = [
                { period: 'Today', count: runsToday.length },
                { period: 'Last 7 Days', count: runs7Days.length },
                { period: 'Last 14 Days', count: runs.length },
            ];

            // 2. buildBreakdown (Lifetime or 14-day Status Tally)
            let successCount = 0, failureCount = 0, unstableCount = 0, abortedCount = 0, warningCount = 0;
            runs.forEach((r: any) => {
                if (r.status === 'SUCCESS') successCount++;
                else if (r.status === 'FAILURE') failureCount++;
                else if (r.status === 'CANCELLED') abortedCount++;
                else if (r.status === 'PENDING' || r.status === 'RUNNING') unstableCount++;
                else warningCount++;
            });

            const buildBreakdown = [
                { name: 'SUCCESS', value: successCount, color: '#10b981' },
                { name: 'FAILURE', value: failureCount, color: '#ef4444' },
                { name: 'UNSTABLE', value: unstableCount, color: '#eab308' },
                { name: 'ABORTED', value: abortedCount, color: '#6b7280' },
                { name: 'WARNING', value: warningCount, color: '#f97316' },
            ].filter(b => b.value > 0); // Hide zeros to make chart cleaner

            // Force at least one item so Donut Chart renders if Empty
            if (buildBreakdown.length === 0) {
                buildBreakdown.push({ name: 'NO DATA', value: 1, color: '#334155' });
            }

            // 3. Recent Builds / Commits
            const recent10 = runs.slice(0, 10);
            const recentBuilds = recent10.map((r: any) => ({
                id: r.id.substring(r.id.length - 6).toUpperCase(), // short ID
                status: r.status.toLowerCase(),
                date: r.startedAt.toLocaleString(),
                name: r.pipeline.name
            }));

            const recentCommits = recent10.map((r: any) => ({
                hash: r.commitHash.substring(0, 7),
                author: r.triggeredBy || 'Auto',
                message: r.commitMessage ? (r.commitMessage.length > 25 ? r.commitMessage.substring(0, 25) + '...' : r.commitMessage) : 'Deploy',
            }));

            // 4. Group runs into chronological Daily frequency
            const groupByDay = (runList: typeof runs, daysLength: number) => {
                const map = new Map();
                // Initialize buckets
                for (let i = daysLength - 1; i >= 0; i--) {
                    const d = new Date(now);
                    d.setDate(d.getDate() - i);
                    const label = `${d.getMonth() + 1}/${d.getDate()}`;
                    if (!map.has(label)) map.set(label, { day: label, success: 0, failure: 0, aborted: 0, durations: [] });
                }

                runList.forEach((r: any) => {
                    const d = r.startedAt;
                    const label = `${d.getMonth() + 1}/${d.getDate()}`;
                    if (map.has(label)) {
                        const obj = map.get(label);
                        if (r.status === 'SUCCESS') obj.success++;
                        if (r.status === 'FAILURE') obj.failure++;
                        if (r.status === 'CANCELLED') obj.aborted++;
                        if (r.durationSecs) obj.durations.push(r.durationSecs);
                    }
                });

                return Array.from(map.values()).map((o: any) => ({
                    day: o.day,
                    success: o.success,
                    failure: o.failure,
                    aborted: o.aborted,
                    duration: o.durations.length > 0 ? (o.durations.reduce((a:number,b:number)=>a+b,0)/o.durations.length/60) : 0 // Avg minutes
                }));
            };

            const daily14 = groupByDay(runs, 14);
            const daily7 = daily14.slice(-7);

            // Mock "Today" by hour
            const todayByHour = [
                { time: '00:00', success: 0, failure: 0, aborted: 0, duration: 0 },
                { time: '04:00', success: 0, failure: 0, aborted: 0, duration: 0 },
                { time: '08:00', success: 0, failure: 0, aborted: 0, duration: 0 },
                { time: '12:00', success: 0, failure: 0, aborted: 0, duration: 0 },
                { time: '16:00', success: 0, failure: 0, aborted: 0, duration: 0 },
                { time: '20:00', success: 0, failure: 0, aborted: 0, duration: 0 },
            ];

            runsToday.forEach((r: any) => {
                const hour = r.startedAt.getHours();
                const bucket = Math.floor(hour / 4);
                if (todayByHour[bucket]) {
                    if (r.status === 'SUCCESS') todayByHour[bucket].success++;
                    if (r.status === 'FAILURE') todayByHour[bucket].failure++;
                    if (r.status === 'CANCELLED') todayByHour[bucket].aborted++;
                }
            });

            const buildFrequency = {
                today: todayByHour,
                last7Days: daily7,
                last14Days: daily14
            };

            const buildDuration = buildFrequency; // Re-use buckets since we mapped duration map too

            // 5. Longest Builds
            const longestBuilds = runs.filter((r: any) => r.durationSecs)
                .sort((a: any, b: any) => (b.durationSecs || 0) - (a.durationSecs || 0))
                .slice(0, 10)
                .map((r: any) => ({
                    build: r.pipeline.name,
                    duration: (r.durationSecs || 0) / 60, // Mins
                    date: r.startedAt.toLocaleDateString(),
                    status: r.status,
                }));

            res.json({
                success: true,
                data: {
                    buildComparison,
                    buildBreakdown,
                    recentBuilds,
                    recentCommits,
                    buildFrequency,
                    buildDuration,
                    longestBuilds
                }
            });
        } catch (error: any) {
            if (isDbError(error)) {
                console.warn('DB unavailable in analytics — returning empty metrics');
                const emptyBreakdown = [{ name: 'NO DATA', value: 1, color: '#334155' }];
                const emptyFreq = { today: [], last7Days: [], last14Days: [] };
                res.json({
                    success: true,
                    data: {
                        buildComparison: [
                            { period: 'Today', count: 0 },
                            { period: 'Last 7 Days', count: 0 },
                            { period: 'Last 14 Days', count: 0 },
                        ],
                        buildBreakdown: emptyBreakdown,
                        recentBuilds: [],
                        recentCommits: [],
                        buildFrequency: emptyFreq,
                        buildDuration: emptyFreq,
                        longestBuilds: [],
                    },
                    message: 'Database temporarily unavailable',
                });
                return;
            }
            console.error('Error fetching analytics:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch analytics metrics' });
        }
    }
}
