import { Request, Response } from 'express';
import { prisma, isDbError }               from '../lib/prisma';
import { syncGitHubMonitoredProject, syncGitHubDeployments } from '../services/github-pipelines.service';
import { syncGitLabMonitoredProject }      from '../services/gitlab-pipelines.service';
import { syncBitbucketMonitoredProject } from '../services/bitbucket-pipelines.service';
import { Provider } from '@prisma/client';

/**
 * Pipelines Controller
 *
 * All routes require requireAuth middleware — req.auth.userId is the Clerk user ID.
 *
 * Routes:
 *   GET  /api/pipelines              → list pipelines from DB
 *   POST /api/pipelines/sync         → trigger GitHub + GitLab fetch → upsert to DB
 *   GET  /api/pipelines/:id          → get one pipeline with recent runs
 *   GET  /api/pipelines/:id/runs     → get paginated run history for a pipeline
 *   GET  /api/pipelines/:id/runs/:runId → get a single run detail
 */
export class PipelinesController {

    /**
     * GET /api/pipelines
     * Returns pipelines from DB. Auto-syncs if DB is empty for this user.
     */
    static async getPipelines(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            let user: any = null;
            try {
                user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            } catch (dbErr) {
                if (isDbError(dbErr)) {
                    console.warn('DB unavailable in getPipelines — returning empty list');
                    res.json({ success: true, data: [], message: 'Database temporarily unavailable' });
                    return;
                }
                throw dbErr;
            }

            if (!user) {
                res.json({ success: true, data: [], message: 'User not found in DB' });
                return;
            }

            const count = await prisma.pipeline.count({ where: { userId: user.id } });

            // Auto-sync on first load if DB is empty
            if (count === 0) {
                try {
                    await PipelinesController._runSync(clerkUserId);
                } catch (syncErr: any) {
                    console.warn('Auto-sync failed on first load:', syncErr?.message);
                }
            }

            const pipelines = await prisma.pipeline.findMany({
                where:   { userId: user.id },
                orderBy: { lastRunAt: 'desc' },
                include: {
                    _count:    { select: { runs: true } },
                    runs: {
                        orderBy: { startedAt: 'desc' },
                        take:    1, // latest run for status
                    },
                },
            });

            res.json({ success: true, data: pipelines });
        } catch (error: any) {
            if (isDbError(error)) {
                console.warn('DB unavailable in getPipelines — returning empty list');
                res.json({ success: true, data: [], message: 'Database temporarily unavailable' });
                return;
            }
            console.error('Error fetching pipelines:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch pipelines' });
        }
    }

    /**
     * GET /api/pipelines/:id
     * Returns one pipeline with its 10 most recent runs.
     */
    static async getPipelineById(req: Request, res: Response): Promise<void> {
        try {
            const { id }      = req.params;
            const clerkUserId = req.auth!.userId;
            let user: any = null;
            try {
                user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            } catch (dbErr) {
                if (isDbError(dbErr)) {
                    res.status(503).json({ success: false, error: 'Database temporarily unavailable' });
                    return;
                }
                throw dbErr;
            }

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            const pipeline = await prisma.pipeline.findFirst({
                where:   { id, userId: user.id },  // ownership check
                include: {
                    integration: { select: { accountName: true, provider: true } },
                    runs: {
                        orderBy: { startedAt: 'desc' },
                        take:    10,
                    },
                    _count: { select: { runs: true } },
                },
            });

            if (!pipeline) {
                res.status(404).json({ success: false, error: 'Pipeline not found' });
                return;
            }

            res.json({ success: true, data: pipeline });
        } catch (error: any) {
            if (isDbError(error)) {
                res.status(503).json({ success: false, error: 'Database temporarily unavailable' });
                return;
            }
            console.error('Error fetching pipeline:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch pipeline' });
        }
    }

    /**
     * GET /api/pipelines/:id/runs
     * Returns paginated run history for a pipeline.
     * Query: ?page=1&limit=20
     */
    static async getPipelineRuns(req: Request, res: Response): Promise<void> {
        try {
            const { id }      = req.params;
            const clerkUserId = req.auth!.userId;
            const page        = Math.max(1, parseInt(req.query.page as string) || 1);
            const limit       = Math.min(50, parseInt(req.query.limit as string) || 20);

            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            // Verify pipeline belongs to user
            const pipeline = await prisma.pipeline.findFirst({
                where: { id, userId: user.id },
            });
            if (!pipeline) {
                res.status(404).json({ success: false, error: 'Pipeline not found' });
                return;
            }

            const [runs, total] = await Promise.all([
                prisma.pipelineRun.findMany({
                    where:   { pipelineId: id },
                    orderBy: { startedAt: 'desc' },
                    skip:    (page - 1) * limit,
                    take:    limit,
                }),
                prisma.pipelineRun.count({ where: { pipelineId: id } }),
            ]);

            res.json({
                success: true,
                data:    runs,
                meta:    {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                },
            });
        } catch (error: any) {
            if (isDbError(error)) {
                res.json({ success: true, data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 }, message: 'Database temporarily unavailable' });
                return;
            }
            console.error('Error fetching pipeline runs:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch pipeline runs' });
        }
    }

    /**
     * GET /api/pipelines/:id/runs/:runId
     * Returns a single pipeline run by ID.
     */
    static async getRunById(req: Request, res: Response): Promise<void> {
        try {
            const { id, runId } = req.params;
            const clerkUserId   = req.auth!.userId;
            const user          = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            // Verify pipeline belongs to user
            const pipeline = await prisma.pipeline.findFirst({
                where: { id, userId: user.id },
            });
            if (!pipeline) {
                res.status(404).json({ success: false, error: 'Pipeline not found' });
                return;
            }

            const run = await prisma.pipelineRun.findFirst({
                where: { id: runId, pipelineId: id },
            });

            if (!run) {
                res.status(404).json({ success: false, error: 'Run not found' });
                return;
            }

            res.json({ success: true, data: { ...run, pipeline } });
        } catch (error: any) {
            if (isDbError(error)) {
                res.status(503).json({ success: false, error: 'Database temporarily unavailable' });
                return;
            }
            console.error('Error fetching run:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch run' });
        }
    }

    /**
     * POST /api/pipelines/sync
     * Triggers a full sync of GitHub + GitLab data for the current user.
     * Uses env vars for repo configuration (Phase 4 will add UI for this).
     */
    static async syncPipelines(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const results     = await PipelinesController._runSync(clerkUserId);

            // Return updated pipeline list after sync
            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            const pipelines = user
                ? await prisma.pipeline.findMany({
                    where:   { userId: user.id },
                    orderBy: { lastRunAt: 'desc' },
                    include: { _count: { select: { runs: true } } },
                  })
                : [];

            res.json({
                success: true,
                message: 'Sync complete',
                synced:  results,
                data:    pipelines,
            });
        } catch (error: any) {
            if (isDbError(error)) {
                res.status(503).json({ success: false, error: 'Database temporarily unavailable — sync skipped' });
                return;
            }
            console.error('Sync error:', error);
            res.status(500).json({ success: false, error: error.message || 'Sync failed' });
        }
    }

    /**
     * Internal sync runner.
     *
     * Iterates all MonitoredProject records for the user (the repos they chose
     * to watch) and calls the appropriate provider sync function for each one.
     * No auto-discovery of repos — user controls what gets synced.
     */
    static async _runSync(clerkUserId: string): Promise<Record<string, string>> {
        const results: Record<string, string> = {};

        const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
        if (!user) return { error: 'User not in DB' };

        const monitored = await (prisma as any).monitoredProject.findMany({
            where: { userId: user.id, isActive: true },
        });

        if (monitored.length === 0) {
            return {
                info: 'No projects monitored yet. Go to Integrations → Browse Repos to add projects.',
            };
        }

        let ghSynced = 0, glSynced = 0, bbSynced = 0, errors = 0;

        for (const project of monitored) {
            try {
                if (project.provider === 'GITHUB') {
                    await syncGitHubMonitoredProject(clerkUserId, project);
                    // Also sync deployments so the Deployments page shows real data
                    await syncGitHubDeployments(clerkUserId, project);
                    ghSynced++;
                } else if (project.provider === 'GITLAB') {
                    await syncGitLabMonitoredProject(clerkUserId, project);
                    glSynced++;
                } else if (project.provider === 'BITBUCKET') {
                    await syncBitbucketMonitoredProject(clerkUserId, project);
                    bbSynced++;
                }
            } catch (err: any) {
                console.warn(`Sync failed for ${project.fullName}:`, err?.message);
                errors++;
            }
        }

        if (ghSynced) results.github = `✓ ${ghSynced} GitHub repo(s) synced`;
        if (glSynced) results.gitlab = `✓ ${glSynced} GitLab project(s) synced`;
        if (errors)   results.errors = `✗ ${errors} project(s) failed`;

        return results;
    }

    /**
     * DELETE /api/pipelines/:id
     * Removes a pipeline and all its runs from the DB (not from the provider).
     */
    static async deletePipeline(req: Request, res: Response): Promise<void> {
        try {
            const { id }      = req.params;
            const clerkUserId = req.auth!.userId;
            const user        = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            await prisma.pipeline.delete({ where: { id, userId: user.id } });
            res.json({ success: true, message: 'Pipeline removed' });
        } catch (error: any) {
            if (isDbError(error)) {
                res.status(503).json({ success: false, error: 'Database temporarily unavailable' });
                return;
            }
            console.error('Error deleting pipeline:', error);
            res.status(500).json({ success: false, error: 'Failed to delete pipeline' });
        }
    }
}
