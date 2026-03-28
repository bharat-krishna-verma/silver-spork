import { UnifiedDeployment } from '../types/deployment.types';

/**
 * Mock Deployments Service
 * 
 * Provides sample deployment data for testing without real API calls
 */

export const MOCK_DEPLOYMENTS: UnifiedDeployment[] = [
    {
        id: 'gh-1',
        provider: 'github',
        projectName: 'backend-api',
        environment: 'production',
        status: 'success',
        commitHash: 'a1b2c3d',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        url: 'https://github.com/example/backend-api/actions/runs/123456',
        branch: 'main',
        deployedBy: 'john-doe',
    },
    {
        id: 'gl-1',
        provider: 'gitlab',
        projectName: 'frontend-app',
        environment: 'staging',
        status: 'failure',
        commitHash: 'x9y8z7w',
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
        url: 'https://gitlab.com/example/frontend-app/-/deployments/789',
        branch: 'develop',
        deployedBy: 'jane-smith',
    },
    {
        id: 'gh-2',
        provider: 'github',
        projectName: 'mobile-app',
        environment: 'production',
        status: 'success',
        commitHash: 'p4q5r6s',
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
        url: 'https://github.com/example/mobile-app/actions/runs/234567',
        branch: 'release',
        deployedBy: 'deploy-bot',
    },
    {
        id: 'gl-2',
        provider: 'gitlab',
        projectName: 'api-gateway',
        environment: 'development',
        status: 'pending',
        commitHash: 'm7n8o9p',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        url: 'https://gitlab.com/example/api-gateway/-/deployments/890',
        branch: 'feature/new-endpoint',
        deployedBy: 'alice-dev',
    },
    {
        id: 'gh-3',
        provider: 'github',
        projectName: 'data-pipeline',
        environment: 'staging',
        status: 'success',
        commitHash: 't1u2v3w',
        timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
        url: 'https://github.com/example/data-pipeline/actions/runs/345678',
        branch: 'staging',
        deployedBy: 'bob-engineer',
    },
    {
        id: 'gl-3',
        provider: 'gitlab',
        projectName: 'auth-service',
        environment: 'production',
        status: 'success',
        commitHash: 'k4l5m6n',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        url: 'https://gitlab.com/example/auth-service/-/deployments/901',
        branch: 'main',
        deployedBy: 'security-team',
    },
    {
        id: 'gh-4',
        provider: 'github',
        projectName: 'notification-service',
        environment: 'production',
        status: 'failure',
        commitHash: 'h7i8j9k',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
        url: 'https://github.com/example/notification-service/actions/runs/456789',
        branch: 'hotfix',
        deployedBy: 'ops-team',
    },
    {
        id: 'gl-4',
        provider: 'gitlab',
        projectName: 'analytics-dashboard',
        environment: 'staging',
        status: 'success',
        commitHash: 'e1f2g3h',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        url: 'https://gitlab.com/example/analytics-dashboard/-/deployments/912',
        branch: 'develop',
        deployedBy: 'data-team',
    },
];

export class MockDeploymentsService {
    /**
     * Get mock deployments
     * @param limit - Maximum number of deployments to return
     * @returns Array of mock deployments
     */
    static async getMockDeployments(limit?: number): Promise<UnifiedDeployment[]> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const deployments = [...MOCK_DEPLOYMENTS].sort(
            (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
        );

        return limit ? deployments.slice(0, limit) : deployments;
    }

    /**
     * Get mock deployments by provider
     */
    static async getMockDeploymentsByProvider(
        provider: 'github' | 'gitlab',
        limit?: number
    ): Promise<UnifiedDeployment[]> {
        const deployments = MOCK_DEPLOYMENTS
            .filter(d => d.provider === provider)
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

        return limit ? deployments.slice(0, limit) : deployments;
    }
}
