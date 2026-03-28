import axios from 'axios';
import { UnifiedDeployment, GitLabDeployment } from '../types/deployment.types';

/**
 * GitLab Deployments Service
 * 
 * Fetches deployment data from GitLab API
 */

export class GitLabDeploymentsService {
    private token: string;
    private projectId: string;

    constructor(token?: string, projectId?: string) {
        this.token = token || process.env.GITLAB_TOKEN || '';
        this.projectId = projectId || process.env.GITLAB_PROJECT_ID || '';
    }

    /**
     * Fetch deployments from GitLab API
     */
    async fetchDeployments(limit: number = 10): Promise<UnifiedDeployment[]> {
        if (!this.token || !this.projectId) {
            console.warn('GitLab credentials not configured, skipping GitLab deployments');
            return [];
        }

        try {
            const response = await axios.get<GitLabDeployment[]>(
                `https://gitlab.com/api/v4/projects/${this.projectId}/deployments`,
                {
                    headers: {
                        'PRIVATE-TOKEN': this.token,
                    },
                    params: {
                        per_page: limit,
                        order_by: 'created_at',
                        sort: 'desc',
                    },
                }
            );

            const deployments = response.data;

            // Transform to unified format
            return deployments.map(deployment => this.transformDeployment(deployment));
        } catch (error: any) {
            console.error('Error fetching GitLab deployments:', error.message);
            if (error.response) {
                console.error('GitLab API Error:', error.response.data);
            }
            return [];
        }
    }

    /**
     * Transform GitLab deployment to unified format
     */
    private transformDeployment(deployment: GitLabDeployment): UnifiedDeployment {
        return {
            id: `gl-${deployment.id}`,
            provider: 'gitlab',
            projectName: this.extractProjectName(deployment),
            environment: deployment.environment.name || 'production',
            status: this.mapGitLabStatus(deployment.status),
            commitHash: deployment.sha.substring(0, 7),
            timestamp: new Date(deployment.created_at),
            url: deployment.deployable?.web_url || deployment.environment.external_url || '#',
            branch: deployment.ref,
            deployedBy: deployment.user?.username,
        };
    }

    /**
     * Extract project name from deployment data
     */
    private extractProjectName(deployment: GitLabDeployment): string {
        // Try to get project name from deployable name or use project ID
        if (deployment.deployable?.name) {
            return deployment.deployable.name.split(':')[0] || `project-${this.projectId}`;
        }
        return `project-${this.projectId}`;
    }

    /**
     * Map GitLab status to unified status
     */
    private mapGitLabStatus(
        status: string
    ): 'success' | 'failure' | 'pending' {
        switch (status) {
            case 'success':
                return 'success';
            case 'failed':
            case 'canceled':
                return 'failure';
            case 'created':
            case 'running':
            default:
                return 'pending';
        }
    }
}
