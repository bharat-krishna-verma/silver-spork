import axios from 'axios';
import { prisma } from '../lib/prisma';
import { Provider } from '@prisma/client';
import { resolveGitHubToken } from './github-pipelines.service';
import { resolveGitLabToken }  from './gitlab-pipelines.service';
import { resolveBitbucketToken } from './bitbucket-pipelines.service';

/**
 * Repo Discovery Service
 *
 * Fetches available repos/projects from each platform API
 * so the user can choose which ones to monitor.
 * Returns a normalised list — the frontend shows this in a picker modal.
 */

export interface AvailableRepo {
    externalId:    string;
    name:          string;
    fullName:      string;
    description:   string | null;
    defaultBranch: string;
    avatarUrl:     string | null;
    isPrivate:     boolean;
    lastActivity:  string | null;    // ISO date
    isMonitored:   boolean;          // already in monitored_projects table?
}

// ─── GitHub ──────────────────────────────────────────────────────────────────

export const discoverGitHubRepos = async (
    clerkUserId:   string,
    integrationId: string,
): Promise<AvailableRepo[]> => {
    const token = await resolveGitHubToken(clerkUserId);
    if (!token) throw new Error('No GitHub token. Connect your GitHub account first.');

    let res;
    try {
        res = await axios.get(
            'https://api.github.com/user/repos?per_page=100&sort=pushed&direction=desc&affiliation=owner,collaborator,organization_member',
            {
                headers: {
                    Authorization:          `Bearer ${token}`,
                    Accept:                 'application/vnd.github+json',
                    'X-GitHub-Api-Version': '2022-11-28',
                },
            },
        );
    } catch (err: any) {
        if (err.response?.status === 403 || err.response?.status === 401) {
            throw new Error(`Request failed with status code ${err.response.status}. Make sure your token has repo scope.`);
        }
        throw new Error(err.response?.data?.message || err.message);
    }

    // Fetch already-monitored external IDs for diff
    const monitored = await (prisma as any).monitoredProject.findMany({
        where:  { integrationId },
        select: { externalId: true },
    });
    const monitoredIds = new Set(monitored.map((m: any) => m.externalId));

    return (res.data as any[]).map((r) => ({
        externalId:    String(r.id),
        name:          r.name          as string,
        fullName:      r.full_name     as string,
        description:   r.description   as string | null,
        defaultBranch: r.default_branch as string,
        avatarUrl:     r.owner.avatar_url ?? null,
        isPrivate:     r.private       as boolean,
        lastActivity:  r.pushed_at     as string | null,
        isMonitored:   monitoredIds.has(String(r.id)),
    }));
};

// ─── GitLab ───────────────────────────────────────────────────────────────────

export const discoverGitLabProjects = async (
    clerkUserId:   string,
    integrationId: string,
): Promise<AvailableRepo[]> => {
    const token = await resolveGitLabToken(clerkUserId);
    if (!token) throw new Error('No GitLab token. Connect your GitLab account first.');

    let res;
    try {
        res = await axios.get(
            'https://gitlab.com/api/v4/projects?membership=true&per_page=100&order_by=last_activity_at&sort=desc',
            { headers: { Authorization: `Bearer ${token}` } },
        );
    } catch (err: any) {
        if (err.response?.status === 403 || err.response?.status === 401) {
            throw new Error(`Request failed with status code ${err.response.status}. Make sure your token has api/read_api scope.`);
        }
        throw new Error(err.response?.data?.message || err.message);
    }

    const monitored = await (prisma as any).monitoredProject.findMany({
        where:  { integrationId },
        select: { externalId: true },
    });
    const monitoredIds = new Set(monitored.map((m: any) => m.externalId));

    return (res.data as any[]).map((p) => ({
        externalId:    String(p.id),
        name:          p.name                 as string,
        fullName:      p.path_with_namespace  as string,
        description:   p.description          as string | null,
        defaultBranch: p.default_branch ?? 'main',
        avatarUrl:     p.avatar_url           ?? null,
        isPrivate:     p.visibility !== 'public',
        lastActivity:  p.last_activity_at     as string | null,
        isMonitored:   monitoredIds.has(String(p.id)),
    }));
};

// ─── Bitbucket ────────────────────────────────────────────────────────────────

export const discoverBitbucketRepos = async (
    clerkUserId:   string,
    integrationId: string,
): Promise<AvailableRepo[]> => {
    const token = await resolveBitbucketToken(clerkUserId);
    if (!token) throw new Error('No Bitbucket token. Connect your Bitbucket account first.');

    let res;
    try {
        res = await axios.get(
            'https://api.bitbucket.org/2.0/repositories?pagelen=100',
            { headers: { Authorization: `Bearer ${token}` } },
        );
    } catch (err: any) {
        if (err.response?.status === 403 || err.response?.status === 401) {
            throw new Error(`Request failed with status code ${err.response.status}. Make sure your token has repo scope.`);
        }
        throw new Error(err.response?.data?.error?.message || err.message);
    }

    const monitored = await (prisma as any).monitoredProject.findMany({
        where:  { integrationId },
        select: { externalId: true },
    });
    const monitoredIds = new Set(monitored.map((m: any) => m.externalId));

    const values = res.data?.values || [];

    return values.map((b: any) => ({
        externalId:    String(b.uuid),
        name:          b.name                 as string,
        fullName:      b.full_name            as string,
        description:   b.description          as string | null,
        defaultBranch: b.mainbranch?.name     ?? 'main',
        avatarUrl:     b.links?.avatar?.href  ?? null,
        isPrivate:     b.is_private           as boolean,
        lastActivity:  b.updated_on           as string | null,
        isMonitored:   monitoredIds.has(String(b.uuid)),
    }));
};
