import { Request, Response } from 'express';
import { prisma }                   from '../lib/prisma';
import { discoverGitHubRepos, discoverGitLabProjects, discoverBitbucketRepos } from '../services/repo-discovery.service';
import { WebhookRegistrationService } from '../services/webhook-registration.service';
import { Provider } from '@prisma/client';

/**
 * Monitored Projects Controller
 *
 * Handles the user-controlled whitelist of repos to monitor.
 *
 * GET  /api/integrations/:integrationId/repos   → list available repos from the platform
 * GET  /api/monitored-projects                  → list all repos this user is monitoring
 * POST /api/monitored-projects                  → add a repo to monitor
 * DELETE /api/monitored-projects/:id            → remove a repo from monitoring
 */
export class MonitoredProjectsController {

    /**
     * GET /api/integrations/:integrationId/repos
     *
     * Fetches available repos/projects from the connected platform (GitHub/GitLab).
     * Each item includes isMonitored=true/false so the UI can show current status.
     */
    static async listAvailableRepos(req: Request, res: Response): Promise<void> {
        try {
            const { integrationId } = req.params;
            const clerkUserId       = req.auth!.userId;

            // Verify integration belongs to this user
            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            if (!user) { res.status(404).json({ success: false, error: 'User not found' }); return; }

            const integration = await prisma.integration.findFirst({
                where: { id: integrationId, userId: user.id },
            });
            if (!integration) { res.status(404).json({ success: false, error: 'Integration not found' }); return; }

            let repos;
            if (integration.provider === Provider.GITHUB) {
                repos = await discoverGitHubRepos(clerkUserId, integrationId);
            } else if (integration.provider === Provider.GITLAB) {
                repos = await discoverGitLabProjects(clerkUserId, integrationId);
            } else if (integration.provider === Provider.BITBUCKET) {
                repos = await discoverBitbucketRepos(clerkUserId, integrationId);
            } else {
                res.status(400).json({ success: false, error: `Repo discovery not yet supported for ${integration.provider}` });
                return;
            }

            res.json({ success: true, data: repos, provider: integration.provider, accountName: integration.accountName });
        } catch (error: any) {
            console.error('Error listing repos:', error);
            res.status(500).json({ success: false, error: error.message || 'Failed to list repos' });
        }
    }

    /**
     * GET /api/monitored-projects
     *
     * Returns all repos the user is currently monitoring, with their pipeline counts.
     */
    static async listMonitoredProjects(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            if (!user) { res.json({ success: true, data: [] }); return; }

            const projects = await prisma.monitoredProject.findMany({
                where:   { userId: user.id, isActive: true },
                orderBy: { createdAt: 'desc' },
                include: {
                    integration: { select: { accountName: true, provider: true } },
                    _count:      { select: { pipelines: true } },
                },
            });

            res.json({ success: true, data: projects });
        } catch (error: any) {
            console.error('Error listing monitored projects:', error);
            res.status(500).json({ success: false, error: 'Failed to list monitored projects' });
        }
    }

    /**
     * POST /api/monitored-projects
     *
     * Adds a repo to the monitored list.
     * Body: { integrationId, externalId, name, fullName, defaultBranch, description, avatarUrl }
     */
    static async addMonitoredProject(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const { integrationId, externalId, name, fullName, defaultBranch, description, avatarUrl } = req.body;

            if (!integrationId || !externalId || !name || !fullName) {
                res.status(400).json({ success: false, error: 'Missing required fields: integrationId, externalId, name, fullName' });
                return;
            }

            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            if (!user) { res.status(404).json({ success: false, error: 'User not found' }); return; }

            // Verify integration belongs to this user and get provider
            const integration = await prisma.integration.findFirst({
                where: { id: integrationId, userId: user.id },
            });
            if (!integration) { res.status(404).json({ success: false, error: 'Integration not found' }); return; }

            const project = await prisma.monitoredProject.upsert({
                where: {
                    integrationId_externalId: { integrationId, externalId: String(externalId) },
                },
                update: { isActive: true, name, fullName, description, avatarUrl, defaultBranch: defaultBranch ?? 'main' },
                create: {
                    userId:        user.id,
                    integrationId,
                    externalId:    String(externalId),
                    name,
                    fullName,
                    provider:      integration.provider,
                    defaultBranch: defaultBranch ?? 'main',
                    description,
                    avatarUrl,
                    isActive:      true,
                },
            });

            // Auto-register CI webhook for this repository so we get push updates!
            await WebhookRegistrationService.registerWebhook(
                integration.provider,
                integration.id,
                fullName,
                String(externalId)
            );

            res.status(201).json({ success: true, data: project, message: `Now monitoring ${fullName}` });
        } catch (error: any) {
            console.error('Error adding monitored project:', error);
            res.status(500).json({ success: false, error: 'Failed to add project' });
        }
    }

    /**
     * DELETE /api/monitored-projects/:id
     *
     * Removes a repo from monitoring. Also deletes its pipelines + runs from the DB.
     */
    static async removeMonitoredProject(req: Request, res: Response): Promise<void> {
        try {
            const { id }      = req.params;
            const clerkUserId = req.auth!.userId;

            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            if (!user) { res.status(404).json({ success: false, error: 'User not found' }); return; }

            const project = await prisma.monitoredProject.findFirst({
                where: { id, userId: user.id },
            });
            if (!project) { res.status(404).json({ success: false, error: 'Project not found' }); return; }

            // Auto-unregister CI webhook
            await WebhookRegistrationService.unregisterWebhook(
                project.provider,
                project.integrationId,
                project.fullName,
                project.externalId
            );

            // Delete the project — cascades to pipelines + runs via DB FK
            await prisma.monitoredProject.delete({ where: { id } });

            res.json({ success: true, message: `Stopped monitoring ${project.fullName}` });
        } catch (error: any) {
            console.error('Error removing monitored project:', error);
            res.status(500).json({ success: false, error: 'Failed to remove project' });
        }
    }
}
