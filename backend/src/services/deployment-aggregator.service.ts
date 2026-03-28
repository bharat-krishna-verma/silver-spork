import { UnifiedDeployment, DeploymentResponse } from '../types/deployment.types';
import { GitHubDeploymentsService } from './github-deployments.service';
import { GitLabDeploymentsService } from './gitlab-deployments.service';
import { MockDeploymentsService } from './mock-deployments.service';

/**
 * Deployment Aggregator Service
 * 
 * Aggregates deployments from multiple providers (GitHub, GitLab)
 * and returns a unified, sorted list
 */

export class DeploymentAggregatorService {
    private githubService: GitHubDeploymentsService;
    private gitlabService: GitLabDeploymentsService;
    private useMock: boolean;

    constructor(useMock: boolean = false) {
        this.useMock = useMock || process.env.USE_MOCK_DEPLOYMENTS === 'true';
        this.githubService = new GitHubDeploymentsService();
        this.gitlabService = new GitLabDeploymentsService();
    }

    /**
     * Fetch and aggregate deployments from all providers
     */
    async getAggregatedDeployments(limit?: number): Promise<DeploymentResponse> {
        // Use mock data if configured
        if (this.useMock) {
            const mockDeployments = await MockDeploymentsService.getMockDeployments(limit);
            return {
                deployments: mockDeployments,
                total: mockDeployments.length,
                sources: {
                    github: mockDeployments.filter(d => d.provider === 'github').length,
                    gitlab: mockDeployments.filter(d => d.provider === 'gitlab').length,
                    bitbucket: 0,
                },
            };
        }

        try {
            // Fetch from both providers concurrently
            const [githubDeployments, gitlabDeployments] = await Promise.all([
                this.githubService.fetchDeployments(limit),
                this.gitlabService.fetchDeployments(limit),
            ]);

            // Merge deployments
            const allDeployments = [...githubDeployments, ...gitlabDeployments];

            // Sort by timestamp (newest first) — wrap in new Date() to handle both
            // Date objects and ISO strings safely
            const sortedDeployments = allDeployments.sort(
                (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            );

            // Apply limit if specified
            const limitedDeployments = limit
                ? sortedDeployments.slice(0, limit)
                : sortedDeployments;

            return {
                deployments: limitedDeployments,
                total: limitedDeployments.length,
                sources: {
                    github: githubDeployments.length,
                    gitlab: gitlabDeployments.length,
                    bitbucket: 0,
                },
            };
        } catch (error) {
            console.error('Error aggregating deployments:', error);
            throw new Error('Failed to fetch deployments');
        }
    }

    /**
     * Get deployments from a specific provider
     */
    async getDeploymentsByProvider(
        provider: 'github' | 'gitlab' | 'bitbucket' | string,
        limit?: number
    ): Promise<UnifiedDeployment[]> {
        if (this.useMock) {
            return MockDeploymentsService.getMockDeploymentsByProvider(provider as any, limit);
        }

        if (provider === 'github') {
            return this.githubService.fetchDeployments(limit);
        } else {
            return this.gitlabService.fetchDeployments(limit);
        }
    }
}
