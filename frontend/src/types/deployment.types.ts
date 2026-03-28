/**
 * Unified Deployment Types (Frontend)
 * 
 * Matches backend deployment types
 */

export interface UnifiedDeployment {
    id: string;
    provider: 'github' | 'gitlab';
    projectName: string;
    environment: string;
    status: 'success' | 'failure' | 'pending';
    commitHash: string;
    timestamp: Date | string;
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
    };
}

export interface DeploymentsAPIResponse {
    success: boolean;
    data: DeploymentResponse;
    mock?: boolean;
}
