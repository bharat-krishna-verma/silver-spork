import { Pipeline } from '../types/dashboard.types';

/**
 * Mock Data for Dashboard
 * 
 * In production, this would be replaced with API calls
 */

export const MOCK_PIPELINES: Pipeline[] = [
    {
        id: 1,
        name: 'Backend-API',
        status: 'success',
        commit: 'a3f2c1d',
        time: '2m ago',
        duration: '3m 24s',
    },
    {
        id: 2,
        name: 'Frontend-Web',
        status: 'success',
        commit: 'b7e9f4a',
        time: '5m ago',
        duration: '2m 18s',
    },
    {
        id: 3,
        name: 'Mobile-App',
        status: 'failed',
        commit: 'c1d8e2b',
        time: '12m ago',
        duration: '4m 52s',
    },
    {
        id: 4,
        name: 'Data-Pipeline',
        status: 'running',
        commit: 'd4a7b3c',
        time: '1m ago',
        duration: '1m 45s',
    },
];

export const MOCK_LOGS = [
    '✓ Installing dependencies...',
    '✓ Running tests (142 passed)',
    '✓ Building production bundle...',
    '→ Deploying to AWS S3...',
    '⚡ Invalidating CloudFront cache...',
];

export const MOCK_METRICS = {
    successRate: 94,
    avgDuration: '3m 12s',
    totalBuilds: 50,
};

export const MOCK_ACTIVE_RUN = {
    id: 'd4a7b3c',
    name: 'Deploy to AWS',
    commit: 'd4a7b3c',
    progress: 67,
    startedAt: '1m 45s ago',
    estimatedRemaining: '~1m 20s',
};

export const MOCK_QUICK_STATS = [
    { label: 'Successful', value: 47, color: 'success' as const },
    { label: 'Failed', value: 3, color: 'failed' as const },
    { label: 'Running', value: 2, color: 'running' as const },
];
