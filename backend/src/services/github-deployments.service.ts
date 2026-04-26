import axios from 'axios';
import {
    UnifiedDeployment,
    GitHubDeployment,
    GitHubDeploymentStatus,
} from '../types/deployment.types';

/**
 * GitHub Deployments Service
 *
 * Auto-discovers ALL user repositories and aggregates deployment data
 * from every repo that has deployments, instead of a single hardcoded repo.
 */

export class GitHubDeploymentsService {
    private token: string;

    constructor(token?: string) {
        this.token = token || process.env.GITHUB_TOKEN || '';
    }

    private get headers() {
        return {
            Authorization: `Bearer ${this.token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
        };
    }

    /**
     * Fetch all repos the authenticated user has access to.
     */
    private async fetchAllRepos(): Promise<{ owner: string; repo: string }[]> {
        const repos: { owner: string; repo: string }[] = [];
        let page = 1;

        while (true) {
            const res = await axios.get('https://api.github.com/user/repos', {
                headers: this.headers,
                params: { per_page: 100, page, sort: 'updated' },
            });

            const batch: any[] = res.data;
            if (!batch || batch.length === 0) break;

            for (const r of batch) {
                repos.push({ owner: r.owner.login, repo: r.name });
            }

            // If we got fewer than 100, we're on the last page
            if (batch.length < 100) break;
            page++;
        }

        return repos;
    }

    /**
     * Fetch deployments for a single repo.
     * Returns empty array (does NOT throw) if the repo has none or access fails.
     */
    private async fetchRepoDeployments(
        owner: string,
        repo: string,
        perRepo: number,
    ): Promise<UnifiedDeployment[]> {
        try {
            const res = await axios.get<GitHubDeployment[]>(
                `https://api.github.com/repos/${owner}/${repo}/deployments`,
                {
                    headers: this.headers,
                    params: { per_page: perRepo },
                }
            );

            const deployments: GitHubDeployment[] = res.data;
            if (!deployments || deployments.length === 0) return [];

            // Fetch statuses in parallel (max 5 concurrent per repo to avoid rate-limits)
            const results: UnifiedDeployment[] = [];
            const chunkSize = 5;
            for (let i = 0; i < deployments.length; i += chunkSize) {
                const chunk = deployments.slice(i, i + chunkSize);
                const settled = await Promise.allSettled(
                    chunk.map(d => this.transformDeployment(d, owner, repo))
                );
                for (const r of settled) {
                    if (r.status === 'fulfilled') results.push(r.value);
                }
            }
            return results;
        } catch (err: any) {
            // 404 = no deployments for this repo — silently skip
            if (err?.response?.status === 404) return [];
            console.warn(`[GitHub] Could not fetch deployments for ${owner}/${repo}:`, err?.message);
            return [];
        }
    }

    /**
     * Fetch aggregated deployments from ALL user repos.
     * Scans every repo for deployments concurrently (max 5 repos at a time).
     *
     * @param limit   Max total deployments to return (default: all)
     * @param perRepo Max deployments per repo to fetch (default: 30)
     */
    async fetchDeployments(limit?: number, perRepo: number = 30): Promise<UnifiedDeployment[]> {
        if (!this.token) {
            console.warn('[GitHub] No token configured — skipping deployment fetch');
            return [];
        }

        let repos: { owner: string; repo: string }[];
        try {
            repos = await this.fetchAllRepos();
        } catch (err: any) {
            console.error('[GitHub] Failed to fetch repo list:', err?.message);
            return [];
        }

        if (repos.length === 0) return [];

        // Process repos in batches of 5 to avoid rate-limiting
        const allDeployments: UnifiedDeployment[] = [];
        const batchSize = 5;

        for (let i = 0; i < repos.length; i += batchSize) {
            const batch = repos.slice(i, i + batchSize);
            const settled = await Promise.allSettled(
                batch.map(({ owner, repo }) =>
                    this.fetchRepoDeployments(owner, repo, perRepo)
                )
            );
            for (const r of settled) {
                if (r.status === 'fulfilled') allDeployments.push(...r.value);
            }
        }

        // Sort newest → oldest
        allDeployments.sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );

        return limit ? allDeployments.slice(0, limit) : allDeployments;
    }

    /**
     * Transform a single GitHub deployment into the unified format,
     * fetching its latest status.
     */
    private async transformDeployment(
        deployment: GitHubDeployment,
        owner: string,
        repo: string,
    ): Promise<UnifiedDeployment> {
        const status = await this.fetchDeploymentStatus(owner, repo, deployment.id);

        return {
            id: `gh-${deployment.id}`,
            provider: 'github',
            projectName: repo,
            environment: deployment.environment || 'production',
            status: this.mapGitHubStatus(status?.state),
            commitHash: deployment.sha.substring(0, 7),
            timestamp: new Date(deployment.created_at),
            url: `https://github.com/${owner}/${repo}/deployments/${deployment.id}`,
            branch: deployment.ref,
            deployedBy: status?.creator?.login ?? (deployment as any).creator?.login,
        };
    }

    /**
     * Fetch the latest deployment status for a given deployment.
     */
    private async fetchDeploymentStatus(
        owner: string,
        repo: string,
        deploymentId: number,
    ): Promise<GitHubDeploymentStatus | null> {
        try {
            const res = await axios.get<GitHubDeploymentStatus[]>(
                `https://api.github.com/repos/${owner}/${repo}/deployments/${deploymentId}/statuses`,
                {
                    headers: this.headers,
                    params: { per_page: 1 },
                }
            );
            return res.data[0] || null;
        } catch {
            return null;
        }
    }

    /**
     * Map GitHub deployment state to the unified status.
     */
    private mapGitHubStatus(state?: string): 'success' | 'failure' | 'pending' {
        switch (state) {
            case 'success':
                return 'success';
            case 'failure':
            case 'error':
                return 'failure';
            case 'pending':
            case 'queued':
            case 'in_progress':
            default:
                return 'pending';
        }
    }
}
