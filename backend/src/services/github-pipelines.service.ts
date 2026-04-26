import axios from 'axios';
import { prisma } from '../lib/prisma';
import { Provider, PipelineStatus, DeploymentStatus } from '@prisma/client';
import { decryptToken } from '../utils/crypto.util';

// Inline type until IDE picks up regenerated Prisma client
type MonitoredProject = { id: string; userId: string; integrationId: string; fullName: string; externalId: string; defaultBranch: string; name: string; };

const GITHUB_API = 'https://api.github.com';

const HEADERS = (token: string) => ({
    Authorization:          `Bearer ${token}`,
    Accept:                 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
});

const mapStatus = (status: string, conclusion: string | null): PipelineStatus => {
    if (status === 'completed') {
        switch (conclusion) {
            case 'success':   return PipelineStatus.SUCCESS;
            case 'failure':   return PipelineStatus.FAILURE;
            case 'cancelled': return PipelineStatus.CANCELLED;
            default:          return PipelineStatus.FAILURE;
        }
    }
    return status === 'in_progress' ? PipelineStatus.RUNNING : PipelineStatus.PENDING;
};

/** Resolve best GitHub token for a Clerk user (OAuth → env var fallback) */
export const resolveGitHubToken = async (clerkUserId: string): Promise<string | null> => {
    const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
    if (user) {
        const integration = await prisma.integration.findFirst({
            where: { userId: user.id, provider: Provider.GITHUB, isActive: true },
        });
        if (integration?.accessToken) return decryptToken(integration.accessToken);
    }
    return process.env.GITHUB_TOKEN || null;
};

/**
 * Sync a single monitored GitHub project (repo).
 * Fetches workflows + the 30 most recent runs and upserts into DB.
 */
export const syncGitHubMonitoredProject = async (
    clerkUserId: string,
    project:     MonitoredProject,
): Promise<{ workflows: number; runs: number }> => {
    const token = await resolveGitHubToken(clerkUserId);
    if (!token) throw new Error('No GitHub token. Set GITHUB_TOKEN in .env or connect GitHub in Integrations.');

    const h = HEADERS(token);
    const [owner, repo] = project.fullName.split('/');

    // ── Workflows ──────────────────────────────────────────────────────────
    const wfRes = await axios.get(
        `${GITHUB_API}/repos/${owner}/${repo}/actions/workflows`,
        { headers: h },
    );
    const workflows: any[] = wfRes.data.workflows ?? [];

    for (const wf of workflows) {
        await (prisma as any).pipeline.upsert({
            where:  { integrationId_externalId: { integrationId: project.integrationId, externalId: String(wf.id) } },
            update: { name: wf.name, monitoredProjectId: project.id },
            create: {
                userId:             project.userId,
                integrationId:      project.integrationId,
                monitoredProjectId: project.id,
                externalId:         String(wf.id),
                name:               wf.name,
                repoName:           repo,
                repoOwner:          owner,
                repoFullName:       project.fullName,
                branch:             project.defaultBranch,
                provider:           Provider.GITHUB,
                status:             PipelineStatus.PENDING,
            },
        });
    }

    // ── Runs ───────────────────────────────────────────────────────────────
    const runsRes = await axios.get(
        `${GITHUB_API}/repos/${owner}/${repo}/actions/runs?per_page=30`,
        { headers: h },
    );
    const runs: any[] = runsRes.data.workflow_runs ?? [];

    for (const run of runs) {
        const pipeline = await (prisma as any).pipeline.findFirst({
            where: { integrationId: project.integrationId, externalId: String(run.workflow_id) },
        });
        if (!pipeline) continue;

        const status = mapStatus(run.status, run.conclusion);

        await prisma.pipelineRun.upsert({
            where:  { pipelineId_externalId: { pipelineId: pipeline.id, externalId: String(run.id) } },
            update: {
                status,
                finishedAt:   run.updated_at ? new Date(run.updated_at) : null,
                durationSecs: run.run_duration_ms ? Math.round(run.run_duration_ms / 1000) : null,
            },
            create: {
                pipelineId:    pipeline.id,
                externalId:    String(run.id),
                status,
                commitHash:    run.head_sha?.slice(0, 7) ?? 'unknown',
                commitMessage: run.head_commit?.message?.split('\n')[0] ?? null,
                branch:        run.head_branch ?? project.defaultBranch,
                triggeredBy:   run.triggering_actor?.login ?? null,
                startedAt:     new Date(run.created_at),
                finishedAt:    run.updated_at ? new Date(run.updated_at) : null,
                durationSecs:  run.run_duration_ms ? Math.round(run.run_duration_ms / 1000) : null,
                logsUrl:       run.logs_url,
                htmlUrl:       run.html_url,
            },
        });

        await prisma.pipeline.update({
            where: { id: pipeline.id },
            data:  { status, lastRunAt: new Date(run.created_at) },
        });
    }

    return { workflows: workflows.length, runs: runs.length };
};

/**
 * Sync GitHub Deployments for a monitored project.
 * Fetches the latest 30 deployments from the GitHub Deployments API
 * and upserts them into the `deployment` table.
 */
export const syncGitHubDeployments = async (
    clerkUserId: string,
    project: MonitoredProject,
): Promise<{ deployments: number }> => {
    const token = await resolveGitHubToken(clerkUserId);
    if (!token) {
        console.warn('[GitHub] No token — skipping deployment sync');
        return { deployments: 0 };
    }

    const h = HEADERS(token);
    const [owner, repo] = project.fullName.split('/');

    try {
        // Fetch up to 30 recent deployments
        const deplRes = await axios.get(
            `${GITHUB_API}/repos/${owner}/${repo}/deployments?per_page=30`,
            { headers: h },
        );
        const ghDeployments: any[] = deplRes.data ?? [];

        let synced = 0;
        for (const dep of ghDeployments) {
            // Fetch the latest deployment status
            let status: DeploymentStatus = DeploymentStatus.PENDING;
            let targetUrl: string | null = null;
            let deployedBy: string | null = dep.creator?.login ?? null;
            let statusTimestamp = new Date(dep.created_at);

            try {
                const statusRes = await axios.get(
                    `${GITHUB_API}/repos/${owner}/${repo}/deployments/${dep.id}/statuses?per_page=1`,
                    { headers: h },
                );
                const latest = statusRes.data[0];
                if (latest) {
                    if (latest.state === 'success')                         status = DeploymentStatus.SUCCESS;
                    else if (['failure', 'error'].includes(latest.state))   status = DeploymentStatus.FAILURE;
                    else if (latest.state === 'in_progress')                status = DeploymentStatus.PENDING;
                    targetUrl      = latest.target_url || latest.log_url || null;
                    deployedBy     = latest.creator?.login ?? deployedBy;
                    statusTimestamp = new Date(latest.created_at);
                }
            } catch {
                // status stays PENDING if statuses endpoint fails
            }

            await prisma.deployment.upsert({
                where: {
                    integrationId_externalId: {
                        integrationId: project.integrationId,
                        externalId:    String(dep.id),
                    },
                },
                update: { status, timestamp: statusTimestamp, url: targetUrl ?? undefined },
                create: {
                    userId:        project.userId,
                    integrationId: project.integrationId,
                    externalId:    String(dep.id),
                    provider:      Provider.GITHUB,
                    projectName:   repo,
                    environment:   dep.environment || 'production',
                    status,
                    commitHash:    dep.sha ? dep.sha.slice(0, 7) : 'unknown',
                    branch:        dep.ref || project.defaultBranch,
                    deployedBy,
                    url:           targetUrl,
                    timestamp:     statusTimestamp,
                },
            });
            synced++;
        }

        console.log(`[GitHub] Synced ${synced} deployments for ${project.fullName}`);
        return { deployments: synced };
    } catch (err: any) {
        console.warn(`[GitHub] Deployment sync failed for ${project.fullName}:`, err?.message);
        return { deployments: 0 };
    }
};
