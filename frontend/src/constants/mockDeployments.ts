import { UnifiedDeployment } from '../types/deployment.types';

/**
 * Mock Deployments Data (Frontend)
 * 
 * Fallback data for testing UI without backend
 */

export const MOCK_DEPLOYMENTS: UnifiedDeployment[] = [
    {
        id: 'gh-1',
        provider: 'github',
        projectName: 'backend-api',
        environment: 'production',
        status: 'success',
        commitHash: 'a1b2c3d',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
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
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000),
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
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000),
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
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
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
        timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000),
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
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
        url: 'https://gitlab.com/example/auth-service/-/deployments/901',
        branch: 'main',
        deployedBy: 'security-team',
    },
];
