import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { Provider, PipelineStatus, DeploymentStatus } from '@prisma/client';
import { sseManager } from '../services/sse.service';

/**
 * GitLab Webhook Controller
 * 
 * Handles incoming events from GitLab (Pipelines, Deployments).
 */

export class GitLabWebhookController {

    static async handleWebhook(req: Request, res: Response): Promise<void> {
        try {
            // 1. Verify Webhook Token (configured in GitLab)
            const gitlabToken = req.headers['x-gitlab-token'] as string;
            const secret = process.env.GITLAB_WEBHOOK_SECRET;

            if (secret && gitlabToken !== secret) {
                console.error('Invalid GitLab webhook token');
                res.status(401).json({ error: 'Unauthorized: Invalid token' });
                return;
            }

            const event = req.headers['x-gitlab-event'] as string;
            const payload = req.body;

            console.log(`[GitLab Webhook] Received event: ${event}`);

            // 2. Process based on event type
            if (event === 'Pipeline Hook') {
                await GitLabWebhookController.processPipelineHook(payload);
            } else if (event === 'Deployment Hook') {
                await GitLabWebhookController.processDeploymentHook(payload);
            } else if (event === 'System Hook') {
                console.log('GitLab System Hook received.');
            }

            res.status(200).json({ success: true });
        } catch (error) {
            console.error('GitLab Webhook Error:', error);
            res.status(500).json({ error: 'Webhook processing failed' });
        }
    }

    private static async processPipelineHook(payload: any): Promise<void> {
        const objAttr = payload.object_attributes;
        if (!objAttr) return;

        const project = payload.project;
        const externalId = String(project.id);
        const runExternalId = String(objAttr.id);

        const monitoredProject = await (prisma as any).monitoredProject.findFirst({
            where: {
                provider: Provider.GITLAB,
                externalId: externalId,
                isActive: true,
            }
        });

        if (!monitoredProject) {
            console.log(`[GitLab Webhook] Ignoring pipeline hook for unmonitored project ID: ${externalId}`);
            return;
        }

        let status: PipelineStatus = PipelineStatus.PENDING;
        if (['running'].includes(objAttr.status)) status = PipelineStatus.RUNNING;
        else if (['success'].includes(objAttr.status)) status = PipelineStatus.SUCCESS;
        else if (['failed'].includes(objAttr.status)) status = PipelineStatus.FAILURE;
        else if (['canceled'].includes(objAttr.status)) status = PipelineStatus.CANCELLED;

        const startedAt = objAttr.created_at ? new Date(objAttr.created_at) : new Date();
        const finishedAt = objAttr.finished_at ? new Date(objAttr.finished_at) : null;
        const durationSecs = objAttr.duration || null;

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
                name: project.name || 'GitLab Pipeline',
                repoName: project.path,
                repoOwner: project.namespace,
                repoFullName: project.path_with_namespace,
                branch: project.default_branch || 'main',
                provider: Provider.GITLAB,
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
                htmlUrl: `${project.web_url}/-/pipelines/${objAttr.id}`
            },
            create: {
                pipelineId: pipeline.id,
                externalId: runExternalId,
                status: status,
                commitHash: payload.commit?.id ? payload.commit.id.slice(0, 7) : 'unknown',
                commitMessage: payload.commit?.message?.split('\n')[0] || null,
                branch: objAttr.ref || 'main',
                triggeredBy: payload.user?.username || null,
                startedAt: startedAt,
                finishedAt: finishedAt,
                durationSecs: durationSecs,
                htmlUrl: `${project.web_url}/-/pipelines/${objAttr.id}`
            }
        });

        // Broadcast Event
        await sseManager.broadcastToDatabaseUser(monitoredProject.userId, 'pipeline.updated', pipeline);

        console.log(`[GitLab Webhook] Synced pipeline run ${runExternalId} -> status: ${status}`);
    }

    private static async processDeploymentHook(payload: any): Promise<void> {
        const project = payload.project;
        const externalId = String(payload.deployment_id || payload.id); 

        const monitoredProject = await (prisma as any).monitoredProject.findFirst({
            where: {
                provider: Provider.GITLAB,
                externalId: String(project.id),
                isActive: true,
            }
        });

        if (!monitoredProject) return;

        let status: DeploymentStatus = DeploymentStatus.PENDING;
        if (payload.status === 'success') status = DeploymentStatus.SUCCESS;
        else if (['failed', 'canceled'].includes(payload.status)) status = DeploymentStatus.FAILURE;

        const environment = payload.environment || 'production';
        const timestamp = new Date(); // Usually webhook doesn't pass created_at at root level for deployments, so use now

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
                url: payload.environment_external_url || undefined
            },
            create: {
                userId: monitoredProject.userId,
                integrationId: monitoredProject.integrationId,
                externalId: externalId,
                provider: Provider.GITLAB,
                projectName: project.name,
                environment: environment,
                status: status,
                commitHash: payload.short_sha || 'unknown',
                branch: payload.ref || 'main',
                deployedBy: payload.user?.username || null,
                url: payload.environment_external_url || null,
                timestamp: timestamp
            }
        });

        // Broadcast Event
        await sseManager.broadcastToDatabaseUser(monitoredProject.userId, 'deployment.updated', savedDeployment);

        console.log(`[GitLab Webhook] Synced deployment ${externalId} -> status: ${status}`);
    }
}
