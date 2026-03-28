import axios from 'axios';
import { prisma } from '../lib/prisma';
import { Provider, PipelineStatus } from '@prisma/client';
import { decryptToken } from '../utils/crypto.util';

type MonitoredProject = { id: string; userId: string; integrationId: string; fullName: string; externalId: string; defaultBranch: string; name: string; };

const GITLAB_API = 'https://gitlab.com/api/v4';

const mapStatus = (status: string): PipelineStatus => {
    switch (status) {
        case 'success':   return PipelineStatus.SUCCESS;
        case 'failed':    return PipelineStatus.FAILURE;
        case 'running':   return PipelineStatus.RUNNING;
        case 'canceled':
        case 'skipped':   return PipelineStatus.CANCELLED;
        default:          return PipelineStatus.PENDING;
    }
};

/** Resolve best GitLab token for a Clerk user (OAuth → env var fallback) */
export const resolveGitLabToken = async (clerkUserId: string): Promise<string | null> => {
    const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
    if (user) {
        const integration = await prisma.integration.findFirst({
            where: { userId: user.id, provider: Provider.GITLAB, isActive: true },
        });
        if (integration?.accessToken) return decryptToken(integration.accessToken);
    }
    return process.env.GITLAB_TOKEN || null;
};

/**
 * Sync a single monitored GitLab project.
 * Fetches the 30 most recent pipeline runs and upserts into DB.
 */
export const syncGitLabMonitoredProject = async (
    clerkUserId: string,
    project:     MonitoredProject,
): Promise<{ runs: number }> => {
    const token = await resolveGitLabToken(clerkUserId);
    if (!token) throw new Error('No GitLab token. Set GITLAB_TOKEN in .env or connect GitLab in Integrations.');

    const headers    = { Authorization: `Bearer ${token}` };
    const projectId  = project.externalId;
    const [repoOwner, repoName] = project.fullName.includes('/')
        ? project.fullName.split('/')
        : ['unknown', project.fullName];

    // Upsert the Pipeline row (one per GitLab project)
    const pipeline = await (prisma as any).pipeline.upsert({
        where:  { integrationId_externalId: { integrationId: project.integrationId, externalId: projectId } },
        update: { name: project.name, monitoredProjectId: project.id },
        create: {
            userId:             project.userId,
            integrationId:      project.integrationId,
            monitoredProjectId: project.id,
            externalId:         projectId,
            name:               project.name,
            repoName,
            repoOwner,
            repoFullName:       project.fullName,
            branch:             project.defaultBranch,
            provider:           Provider.GITLAB,
            status:             PipelineStatus.PENDING,
        },
    });

    // Fetch recent runs
    let runs: any[] = [];
    try {
        const res = await axios.get(
            `${GITLAB_API}/projects/${projectId}/pipelines?per_page=30&order_by=id&sort=desc`,
            { headers },
        );
        runs = res.data ?? [];
    } catch {
        return { runs: 0 };
    }

    for (const run of runs) {
        const status      = mapStatus(run.status);
        const startedAt   = new Date(run.created_at);
        const finishedAt  = run.updated_at ? new Date(run.updated_at) : null;
        const durationSecs = finishedAt
            ? Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000))
            : null;

        await prisma.pipelineRun.upsert({
            where:  { pipelineId_externalId: { pipelineId: pipeline.id, externalId: String(run.id) } },
            update: { status, finishedAt },
            create: {
                pipelineId:    pipeline.id,
                externalId:    String(run.id),
                status,
                commitHash:    run.sha?.slice(0, 7) ?? 'unknown',
                commitMessage: null,
                branch:        run.ref ?? project.defaultBranch,
                triggeredBy:   run.user?.name ?? null,
                startedAt,
                finishedAt,
                durationSecs,
                htmlUrl:       run.web_url,
            },
        });

        await prisma.pipeline.update({
            where: { id: pipeline.id },
            data:  { status, lastRunAt: startedAt },
        });
    }

    return { runs: runs.length };
};
