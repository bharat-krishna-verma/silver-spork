import axios from 'axios';
import {
    UnifiedDeployment,
    GitHubDeployment,
    GitHubDeploymentStatus,
} from '../types/deployment.types';

/**
 * GitHub Deployments Service
 * 
 * Fetches deployment data from GitHub Actions API
 */

export class GitHubDeploymentsService {
    private token: string;
    private owner: string;
    private repo: string;

    constructor(token?: string, owner?: string, repo?: string) {
        this.token = token || process.env.GITHUB_TOKEN || '';
        this.owner = owner || process.env.GITHUB_REPO_OWNER || '';
        this.repo = repo || process.env.GITHUB_REPO_NAME || '';
    }

    /**
     * Fetch deployments from GitHub API
     */
    async fetchDeployments(limit: number = 10): Promise<UnifiedDeployment[]> {
        if (!this.token || !this.owner || !this.repo) {
            console.warn('GitHub credentials not configured, skipping GitHub deployments');
            return [];
        }

        try {
            const response = await axios.get<GitHubDeployment[]>(
                `https://api.github.com/repos/${this.owner}/${this.repo}/deployments`,
                {
                    headers: {
                        Authorization: `Bearer ${this.token}`,
                        Accept: 'application/vnd.github+json',
                        'X-GitHub-Api-Version': '2022-11-28',
                    },
                    params: {
                        per_page: limit,
                    },
                }
            );

            const deployments = response.data;

            // Fetch statuses for each deployment and transform
            const unifiedDeployments = await Promise.all(
                deployments.map(deployment => this.transformDeployment(deployment))
            );

            return unifiedDeployments;
        } catch (error: any) {
            console.error('Error fetching GitHub deployments:', error.message);
            if (error.response) {
                console.error('GitHub API Error:', error.response.data);
            }
            return [];
        }
    }

    /**
     * Transform GitHub deployment to unified format
     */
    private async transformDeployment(
        deployment: GitHubDeployment
    ): Promise<UnifiedDeployment> {
        // Fetch deployment status
        const status = await this.fetchDeploymentStatus(deployment.id);

        return {
            id: `gh-${deployment.id}`,
            provider: 'github',
            projectName: this.repo,
            environment: deployment.environment || 'production',
            status: this.mapGitHubStatus(status?.state),
            commitHash: deployment.sha.substring(0, 7),
            timestamp: new Date(deployment.created_at),
            url: `https://github.com/${this.owner}/${this.repo}/deployments/${deployment.id}`,
            branch: deployment.ref,
            deployedBy: status?.creator?.login,
        };
    }

    /**
     * Fetch the latest deployment status
     */
    private async fetchDeploymentStatus(
        deploymentId: number
    ): Promise<GitHubDeploymentStatus | null> {
        try {
            const response = await axios.get<GitHubDeploymentStatus[]>(
                `https://api.github.com/repos/${this.owner}/${this.repo}/deployments/${deploymentId}/statuses`,
                {
                    headers: {
                        Authorization: `Bearer ${this.token}`,
                        Accept: 'application/vnd.github+json',
                        'X-GitHub-Api-Version': '2022-11-28',
                    },
                }
            );

            // Return the most recent status (first in array)
            return response.data[0] || null;
        } catch (error) {
            console.error(`Error fetching status for deployment ${deploymentId}`);
            return null;
        }
    }

    /**
     * Map GitHub status to unified status
     */
    private mapGitHubStatus(
        state?: string
    ): 'success' | 'failure' | 'pending' {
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
