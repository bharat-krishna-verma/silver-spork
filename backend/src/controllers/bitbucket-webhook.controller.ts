import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { Provider, PipelineStatus, DeploymentStatus } from '@prisma/client';
import { sseManager } from '../services/sse.service';

/**
 * Bitbucket Webhook Controller
 * 
 * Handles incoming push/pipeline events from Bitbucket.
 */

export class BitbucketWebhookController {

    static async handleWebhook(req: Request, res: Response): Promise<void> {
        try {
            // Verify token if needed (Bitbucket sends it as query param depending on setup)
            // Or rely on X-Hub-Signature if Bitbucket supports HMAC, but normally it relies on Secret in Query Param.
            // Let's assume URL query ?secret=xxxx
            const secret = process.env.BITBUCKET_WEBHOOK_SECRET;
            if (secret && req.query.secret !== secret) {
                console.error('Invalid Bitbucket webhook secret in query');
                res.status(401).json({ error: 'Unauthorized: Invalid secret' });
                return;
            }

            const event = req.headers['x-event-key'] as string;
            const payload = req.body;

            console.log(`[Bitbucket Webhook] Received event: ${event}`);

            // Bitbucket events start with 'repo:' or 'pullrequest:'
            if (event === 'repo:commit_status_updated' || event === 'repo:push') {
                // If it's a push or status update that involves pipelines...
                // Actually Bitbucket Pipelines emit 'repo:commit_status_created' / 'updated' for pipeline runs.
                await BitbucketWebhookController.processCommitStatus(payload);
            }

            res.status(200).json({ success: true });
        } catch (error) {
            console.error('Bitbucket Webhook Error:', error);
            res.status(500).json({ error: 'Webhook processing failed' });
        }
    }

    private static async processCommitStatus(payload: any): Promise<void> {
        const commitStatus = payload.commit_status;
        if (!commitStatus || commitStatus.type !== 'build') return;

        const repo = payload.repository;
        const externalId = String(repo.uuid); // Bitbucket UUIDs
        let statusStr = commitStatus.state; // 'SUCCESSFUL', 'FAILED', 'INPROGRESS', 'STOPPED'

        const monitoredProject = await (prisma as any).monitoredProject.findFirst({
            where: {
                provider: Provider.BITBUCKET,
                externalId: externalId,
                isActive: true,
            }
        });

        if (!monitoredProject) {
            console.log(`[Bitbucket Webhook] Ignoring run config for unmonitored repo: ${repo.full_name}`);
            return;
        }

        let status: PipelineStatus = PipelineStatus.PENDING;
        if (statusStr === 'INPROGRESS') status = PipelineStatus.RUNNING;
        else if (statusStr === 'SUCCESSFUL') status = PipelineStatus.SUCCESS;
        else if (statusStr === 'FAILED') status = PipelineStatus.FAILURE;
        else if (statusStr === 'STOPPED') status = PipelineStatus.CANCELLED;

        const startedAt = commitStatus.created_on ? new Date(commitStatus.created_on) : new Date();
        const finishedAt = commitStatus.updated_on ? new Date(commitStatus.updated_on) : null;
        let durationSecs = null;
        if (finishedAt && status !== PipelineStatus.RUNNING && status !== PipelineStatus.PENDING) {
            durationSecs = Math.floor((finishedAt.getTime() - startedAt.getTime()) / 1000);
        }

        const runExternalId = String(commitStatus.uuid || commitStatus.key);

        const pipeline = await (prisma as any).pipeline.upsert({
            where: {
                integrationId_externalId: {
                    integrationId: monitoredProject.integrationId,
                    externalId: externalId
                }
            },
            update: {
                status: status,
                lastRunAt: startedAt,
                monitoredProjectId: monitoredProject.id
            },
            create: {
                userId: monitoredProject.userId,
                integrationId: monitoredProject.integrationId,
                monitoredProjectId: monitoredProject.id,
                externalId: externalId,
                name: repo.name || 'Bitbucket Pipeline',
                repoName: repo.name,
                repoOwner: repo.owner?.username || 'unknown',
                repoFullName: repo.full_name,
                branch: commitStatus.refname || 'main',
                provider: Provider.BITBUCKET,
                status: status,
                lastRunAt: startedAt
            }
        });

        await prisma.pipelineRun.upsert({
            where: {
                pipelineId_externalId: {
                    pipelineId: pipeline.id,
                    externalId: runExternalId
                }
            },
            update: {
                status: status,
                finishedAt: finishedAt,
                durationSecs: durationSecs,
                htmlUrl: commitStatus.url
            },
            create: {
                pipelineId: pipeline.id,
                externalId: runExternalId,
                status: status,
                commitHash: commitStatus.commit?.hash?.slice(0, 7) || 'unknown',
                commitMessage: null,
                branch: commitStatus.refname || 'main',
                triggeredBy: payload.actor?.nickname || null,
                startedAt: startedAt,
                finishedAt: finishedAt,
                durationSecs: durationSecs,
                htmlUrl: commitStatus.url
            }
        });

        // Broadcast Event
        await sseManager.broadcastToDatabaseUser(monitoredProject.userId, 'pipeline.updated', pipeline);

        console.log(`[Bitbucket Webhook] Synced pipeline run ${runExternalId} -> status: ${status}`);
    }
}
