/**
 * Unified Deployment Types
 * 
 * Standardized interfaces for deployment data from multiple providers
 */

export interface UnifiedDeployment {
    id: string;
    provider: 'github' | 'gitlab' | 'bitbucket';
    projectName: string;
    environment: string; // 'production', 'staging', 'development', etc.
    status: 'success' | 'failure' | 'pending';
    commitHash: string;
    timestamp: Date;
    url: string;
    branch?: string;
    deployedBy?: string;
}

export interface DeploymentResponse {
    deployments: UnifiedDeployment[];
    total: number;
    sources: {
        github: number;
        gitlab: number;
        bitbucket: number;
    };
}

// GitHub API Types
export interface GitHubDeployment {
    id: number;
    node_id: string;
    sha: string;
    ref: string;
    task: string;
    environment: string;
    created_at: string;
    updated_at: string;
    statuses_url: string;
    repository_url: string;
}

export interface GitHubDeploymentStatus {
    id: number;
    state: 'error' | 'failure' | 'inactive' | 'pending' | 'success' | 'queued' | 'in_progress';
    creator: {
        login: string;
    };
    description: string;
    environment: string;
    target_url: string;
    created_at: string;
    updated_at: string;
}

// GitLab API Types
export interface GitLabDeployment {
    id: number;
    iid: number;
    ref: string;
    sha: string;
    created_at: string;
    updated_at: string;
    user: {
        username: string;
        name: string;
    };
    environment: {
        name: string;
        external_url: string;
    };
    deployable: {
        id: number;
        status: 'created' | 'pending' | 'running' | 'success' | 'failed' | 'canceled' | 'skipped';
        stage: string;
        name: string;
        ref: string;
        web_url: string;
    };
    status: 'created' | 'running' | 'success' | 'failed' | 'canceled';
}
