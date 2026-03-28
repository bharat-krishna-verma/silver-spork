import axios from 'axios';
import { prisma } from '../lib/prisma';
import { Provider, PipelineStatus } from '@prisma/client';
import { decryptToken } from '../utils/crypto.util';

type MonitoredProject = { id: string; userId: string; integrationId: string; fullName: string; externalId: string; defaultBranch: string; name: string; };

export const resolveBitbucketToken = async (clerkUserId: string): Promise<string | null> => {
    const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
    if (user) {
        const integration = await prisma.integration.findFirst({
            where: { userId: user.id, provider: Provider.BITBUCKET, isActive: true },
        });
        if (integration?.accessToken) return decryptToken(integration.accessToken);
    }
    return process.env.BITBUCKET_TOKEN || null;
};

const mapStatus = (state: any): PipelineStatus => {
    const type = state?.type; // e.g., 'pipeline_state_completed'
    const result = state?.result?.name; // e.g., 'SUCCESSFUL', 'FAILED', 'STOPPED'
    
    if (type === 'pipeline_state_in_progress') return PipelineStatus.RUNNING;
    if (type === 'pipeline_state_pending') return PipelineStatus.PENDING;

    switch (result) {
        case 'SUCCESSFUL': return PipelineStatus.SUCCESS;
        case 'FAILED':     return PipelineStatus.FAILURE;
        case 'STOPPED':    return PipelineStatus.CANCELLED;
        default:           return PipelineStatus.PENDING;
    }
};

export const syncBitbucketMonitoredProject = async (
    clerkUserId: string,
    project:     MonitoredProject,
): Promise<{ runs: number }> => {
    const token = await resolveBitbucketToken(clerkUserId);
    if (!token) throw new Error('No Bitbucket token. Connect your Bitbucket account first.');

    const headers = { Authorization: `Bearer ${token}` };
    const [workspace, repoSlug] = project.fullName.split('/');

    // Ensure pipeline row exists
    const pipeline = await (prisma as any).pipeline.upsert({
        where:  { integrationId_externalId: { integrationId: project.integrationId, externalId: project.externalId } },
        update: { name: project.name, monitoredProjectId: project.id },
        create: {
            userId:             project.userId,
            integrationId:      project.integrationId,
            monitoredProjectId: project.id,
            externalId:         project.externalId,
            name:               project.name,
            repoName:           repoSlug,
            repoOwner:          workspace,
            repoFullName:       project.fullName,
            branch:             project.defaultBranch,
            provider:           Provider.BITBUCKET,
            status:             PipelineStatus.PENDING,
        },
    });

    let runs: any[] = [];
    try {
        // Fetch 30 most recent pipelines
        const res = await axios.get(
            `https://api.bitbucket.org/2.0/repositories/${workspace}/${repoSlug}/pipelines?sort=-created_on&pagelen=30`,
            { headers }
        );
        runs = res.data?.values || [];
    } catch (err: any) {
        if (err.response?.status === 404) {
            // Repos without pipelines enabled return 404
            return { runs: 0 };
        }
        console.error(`Bitbucket sync failed for ${project.fullName}:`, err.message);
        return { runs: 0 };
    }

    for (const run of runs) {
        const status      = mapStatus(run.state);
        const startedAt   = new Date(run.created_on);
        const finishedAt  = run.completed_on ? new Date(run.completed_on) : null;
        const durationSecs = run.build_seconds ?? null;

        await prisma.pipelineRun.upsert({
            where:  { pipelineId_externalId: { pipelineId: pipeline.id, externalId: String(run.uuid) } },
            update: { status, finishedAt, durationSecs },
            create: {
                pipelineId:    pipeline.id,
                externalId:    String(run.uuid),
                status,
                commitHash:    run.target?.commit?.hash?.slice(0, 7) ?? 'unknown',
                commitMessage: run.target?.commit?.message?.split('\n')[0] ?? null,
                branch:        run.target?.ref_name ?? project.defaultBranch,
                triggeredBy:   run.creator?.display_name ?? null,
                startedAt,
                finishedAt,
                durationSecs,
                htmlUrl:       `https://bitbucket.org/${workspace}/${repoSlug}/pipelines/results/${run.build_number}`,
            },
        });

        // Update overall pipeline status using latest run
        await prisma.pipeline.update({
            where: { id: pipeline.id },
            data:  { status, lastRunAt: startedAt },
        });
    }

    return { runs: runs.length };
};
