/**
 * Type Definitions for CI/CD Dashboard
 */

export type PipelineStatus = 'success' | 'failed' | 'running' | 'pending';

export interface Pipeline {
    id: number;
    name: string;
    status: PipelineStatus;
    commit: string;
    time: string;
    duration: string;
}

export interface NavItem {
    icon: any; // Lucide icon component
    label: string;
    active: boolean;
    path?: string;
}

export interface UserProfile {
    name: string;
    email: string;
    avatarUrl?: string;
}

export interface MetricData {
    successRate: number;
    avgDuration: string;
    totalBuilds?: number;
}

export interface QuickStat {
    label: string;
    value: number;
    icon: any;
    color: 'success' | 'failed' | 'running';
}

export interface ActiveRun {
    id: string;
    name: string;
    commit: string;
    progress: number;
    startedAt: string;
    estimatedRemaining: string;
}
