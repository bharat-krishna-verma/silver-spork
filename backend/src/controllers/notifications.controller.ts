import { Request, Response } from 'express';
import { prisma, isDbError } from '../lib/prisma';

/**
 * NotificationsController
 *
 * Generates real-time notifications by querying the DB for:
 * - Failed pipeline runs in the last 24 hours
 * - Long-running pipelines (running for > 30 minutes, possible hang)
 * - Recent successful deployments
 */
export class NotificationsController {

    static async getNotifications(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const since30m = new Date(Date.now() - 30 * 60 * 1000);

            // Run all queries in parallel
            const [failedRuns, stuckRuns, recentDeployments] = await Promise.all([
                // Failed runs in last 24h
                prisma.pipelineRun.findMany({
                    where: {
                        status: 'FAILURE',
                        startedAt: { gte: since24h },
                        pipeline: { userId: user.id },
                    },
                    include: {
                        pipeline: { select: { name: true, repoFullName: true, provider: true } },
                    },
                    orderBy: { startedAt: 'desc' },
                    take: 10,
                }),

                // Possibly stuck: still RUNNING for > 30 minutes
                prisma.pipelineRun.findMany({
                    where: {
                        status: 'RUNNING',
                        startedAt: { lte: since30m },
                        pipeline: { userId: user.id },
                    },
                    include: {
                        pipeline: { select: { name: true, repoFullName: true } },
                    },
                    take: 5,
                }),

                // Successful deployments in last 24h
                prisma.deployment.findMany({
                    where: {
                        status: 'SUCCESS',
                        timestamp: { gte: since24h },
                        userId: user.id,
                    },
                    orderBy: { timestamp: 'desc' },
                    take: 5,
                }),
            ]);

            const notifications: Notification[] = [];

            // Build failure notifications
            failedRuns.forEach((run: any) => {
                notifications.push({
                    id: `fail-${run.id}`,
                    type: 'failure',
                    title: `Pipeline Failed: ${run.pipeline.name}`,
                    message: `${run.pipeline.repoFullName} · commit ${run.commitHash?.substring(0, 7) ?? '?'}`,
                    timestamp: run.startedAt.toISOString(),
                    provider: run.pipeline.provider,
                    link: `/pipelines`,
                });
            });

            // Build stuck-run warnings
            stuckRuns.forEach((run: any) => {
                const runningMins = Math.round((Date.now() - run.startedAt.getTime()) / 60000);
                notifications.push({
                    id: `stuck-${run.id}`,
                    type: 'warning',
                    title: `Pipeline Possibly Stuck: ${run.pipeline.name}`,
                    message: `Running for over ${runningMins} minutes — may need attention`,
                    timestamp: run.startedAt.toISOString(),
                    provider: null,
                    link: `/pipelines`,
                });
            });

            // Build deployment success notifications
            recentDeployments.forEach((dep: any) => {
                notifications.push({
                    id: `deploy-${dep.id}`,
                    type: 'success',
                    title: `Deployment Succeeded: ${dep.projectName}`,
                    message: `Environment: ${dep.environment} · commit ${dep.commitHash?.substring(0, 7) ?? '?'}`,
                    timestamp: dep.timestamp.toISOString(),
                    provider: dep.provider,
                    link: `/deployments`,
                });
            });

            // Sort by most recent first
            notifications.sort(
                (a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            );

            res.json({
                success: true,
                data: notifications,
                unreadCount: notifications.length,
            });
        } catch (error: any) {
            if (isDbError(error)) {
                console.warn('DB unavailable in getNotifications — returning empty list');
                res.json({ success: true, data: [], unreadCount: 0, message: 'Database temporarily unavailable' });
                return;
            }
            console.error('Error fetching notifications:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
        }
    }
}

// Type helper (not exported as a TypeScript type to Prisma — just local shape)
interface Notification {
    id: string;
    type: 'failure' | 'warning' | 'success' | 'info';
    title: string;
    message: string;
    timestamp: string;
    provider: string | null;
    link: string;
}
