import { Request, Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { Provider, PipelineStatus, DeploymentStatus } from '@prisma/client';
import { sseManager } from '../services/sse.service';

/**
 * GitHub Webhook Controller
 * 
 * Handles incoming push/pipeline/deployment events from GitHub.
 */

export class GitHubWebhookController {
    
    /**
     * Handle incoming GitHub webhook payloads
     */
    static async handleWebhook(req: Request, res: Response): Promise<void> {
        try {
            // 1. Verify Webhook Signature
            const rawBody = (req as any).rawBody;
            const signature = req.headers['x-hub-signature-256'] as string;
            // The secret we configured in GitHub when creating the webhook
            const secret = process.env.GITHUB_WEBHOOK_SECRET;

            if (secret && signature) {
                const hmac = crypto.createHmac('sha256', secret);
                const digest = 'sha256=' + hmac.update(rawBody).digest('hex');
                if (signature !== digest) {
                    console.error('Invalid GitHub webhook signature');
                    res.status(401).json({ error: 'Unauthorized: Invalid signature' });
                    return;
                }
            }

            const event = req.headers['x-github-event'] as string;
            const payload = req.body;

            console.log(`[GitHub Webhook] Received event: ${event}`);

            // 2. Process based on event type
            if (event === 'workflow_run') {
                await GitHubWebhookController.processWorkflowRun(payload);
            } else if (event === 'deployment_status') {
                await GitHubWebhookController.processDeploymentStatus(payload);
            } else if (event === 'ping') {
                console.log('GitHub Ping received!');
            }

            res.status(200).json({ success: true });
        } catch (error) {
            console.error('GitHub Webhook Error:', error);
            res.status(500).json({ error: 'Webhook processing failed' });
        }
    }

    /**
     * Process a 'workflow_run' event
     * Updates Pipeline and PipelineRun records
     */
    private static async processWorkflowRun(payload: any): Promise<void> {
        const run = payload.workflow_run;
        if (!run) return;

        const repoOwner = payload.repository.owner.login;
        const repoName = payload.repository.name;
        const externalId = String(run.workflow_id);
        const runExternalId = String(run.id);
        const fullName = `${repoOwner}/${repoName}`;

        // Find MonitoredProject to see if we care about this webhook
        const monitoredProject = await (prisma as any).monitoredProject.findFirst({
            where: {
                provider: Provider.GITHUB,
                fullName: fullName,
                isActive: true,
            }
        });

        if (!monitoredProject) {
            console.log(`[GitHub Webhook] Ignoring workflow run config for unmonitored repo: ${fullName}`);
            return;
        }

        // Map status
        let status: PipelineStatus = PipelineStatus.PENDING;
        if (run.status === 'in_progress') status = PipelineStatus.RUNNING;
        else if (run.status === 'completed') {
            if (run.conclusion === 'success') status = PipelineStatus.SUCCESS;
            else if (run.conclusion === 'failure') status = PipelineStatus.FAILURE;
            else if (run.conclusion === 'cancelled') status = PipelineStatus.CANCELLED;
        }

        const startedAt = new Date(run.created_at);
        const finishedAt = run.updated_at ? new Date(run.updated_at) : null;
        let durationSecs = null;
        if (finishedAt && status !== PipelineStatus.RUNNING && status !== PipelineStatus.PENDING) {
            durationSecs = Math.floor((finishedAt.getTime() - startedAt.getTime()) / 1000);
        }

        // Ensure Pipeline exists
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
                name: run.name || 'GitHub Workflow',
                repoName: repoName,
                repoOwner: repoOwner,
                repoFullName: fullName,
                branch: run.head_branch || 'main',
                provider: Provider.GITHUB,
                status: status,
                lastRunAt: startedAt
            }
        });

        // Insert/Update Run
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
                htmlUrl: run.html_url
            },
            create: {
                pipelineId: pipeline.id,
                externalId: runExternalId,
                status: status,
                commitHash: run.head_sha ? run.head_sha.slice(0, 7) : 'unknown',
                commitMessage: run.head_commit?.message?.split('\n')[0] || null,
                branch: run.head_branch || 'main',
                triggeredBy: run.actor?.login || null,
                startedAt: startedAt,
                finishedAt: finishedAt,
                durationSecs: durationSecs,
                htmlUrl: run.html_url
            }
        });

        // 3. Broadcast Real-Time Event!
        await sseManager.broadcastToDatabaseUser(monitoredProject.userId, 'pipeline.updated', pipeline);

        console.log(`[GitHub Webhook] Synced workflow run ${runExternalId} -> status: ${status}`);
    }

    /**
     * Process a 'deployment_status' event
     * Inserts/Updates Deployments representing real deployments
     */
    private static async processDeploymentStatus(payload: any): Promise<void> {
        const deployment = payload.deployment;
        const statusObj = payload.deployment_status;
        if (!deployment || !statusObj) return;

        const repoOwner = payload.repository.owner.login;
        const repoName = payload.repository.name;
        const externalId = String(deployment.id);
        const fullName = `${repoOwner}/${repoName}`;

        const monitoredProject = await (prisma as any).monitoredProject.findFirst({
            where: {
                provider: Provider.GITHUB,
                fullName: fullName,
                isActive: true,
            }
        });

        if (!monitoredProject) return;

        // Map Status
        const ghState = statusObj.state;
        let status: DeploymentStatus = DeploymentStatus.PENDING;
        if (ghState === 'success') status = DeploymentStatus.SUCCESS;
        else if (['failure', 'error'].includes(ghState)) status = DeploymentStatus.FAILURE;

        const environment = deployment.environment || 'production';
        const timestamp = new Date(statusObj.created_at || deployment.created_at);

        const savedDeployment = await prisma.deployment.upsert({
            where: {
                integrationId_externalId: {
                    integrationId: monitoredProject.integrationId,
                    externalId: externalId,
                }
            },
            update: {
                status: status,
                timestamp: timestamp,
                url: statusObj.target_url || statusObj.log_url || undefined
            },
            create: {
                userId: monitoredProject.userId,
                integrationId: monitoredProject.integrationId,
                externalId: externalId,
                provider: Provider.GITHUB,
                projectName: repoName,
                environment: environment,
                status: status,
                commitHash: deployment.sha ? deployment.sha.slice(0, 7) : 'unknown',
                branch: deployment.ref || 'main',
                deployedBy: deployment.creator?.login || null,
                url: statusObj.target_url || statusObj.log_url || null,
                timestamp: timestamp
            }
        });

        // Broadcast Real-Time Event
        await sseManager.broadcastToDatabaseUser(monitoredProject.userId, 'deployment.updated', savedDeployment);

        console.log(`[GitHub Webhook] Synced deployment ${externalId} -> status: ${status}`);
    }
}
