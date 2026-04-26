import { Request, Response } from 'express';
import { DeploymentAggregatorService } from '../services/deployment-aggregator.service';
import { prisma, isDbError } from '../lib/prisma';
import { Provider } from '@prisma/client';

/**
 * Deployments Controller
 * 
 * Handles HTTP requests for deployment data
 */

export class DeploymentsController {
    /**
     * GET /api/deployments
     * 
     * Fetch aggregated deployments from all providers
     */
    static async getDeployments(req: Request, res: Response): Promise<void> {
        try {
            const { limit } = req.query;
            const clerkUserId = req.auth!.userId;
            const limitNum = limit ? parseInt(limit as string, 10) : undefined;

            let deployments: any[] = [];

            // Try DB first — fall back gracefully if DB is unreachable
            try {
                const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
                if (user) {
                    deployments = await prisma.deployment.findMany({
                        where: { userId: user.id },
                        orderBy: { timestamp: 'desc' },
                        take: limitNum,
                    });
                }
            } catch (dbError: any) {
                console.warn('DB unavailable, using aggregator fallback:', dbError?.message);
            }

            // If DB returned data, send it
            if (deployments.length > 0) {
                const result = {
                    deployments: deployments.map((d: any) => ({
                        id: d.id,
                        provider: d.provider.toLowerCase(),
                        projectName: d.projectName,
                        environment: d.environment,
                        status: d.status.toLowerCase(),
                        commitHash: d.commitHash,
                        timestamp: d.timestamp,
                        url: d.url || '',
                        branch: d.branch || undefined,
                        deployedBy: d.deployedBy || undefined,
                    })),
                    total: deployments.length,
                    sources: {
                        github: deployments.filter((d: any) => d.provider === 'GITHUB').length,
                        gitlab: deployments.filter((d: any) => d.provider === 'GITLAB').length,
                        bitbucket: deployments.filter((d: any) => d.provider === 'BITBUCKET').length,
                    },
                };
                res.status(200).json({ success: true, data: result });
                return;
            }

            // Fallback: try live API aggregator
            const aggregator = new DeploymentAggregatorService(false);
            const result = await aggregator.getAggregatedDeployments(limitNum);
            res.status(200).json({ success: true, data: result });

        } catch (error: any) {
            console.error('Error in getDeployments controller:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch deployments' });
        }
    }

    /**
     * GET /api/deployments/:provider
     * 
     * Fetch deployments from a specific provider
     */
    static async getDeploymentsByProvider(req: Request, res: Response): Promise<void> {
        try {
            const { provider } = req.params;
            const { limit } = req.query;
            const clerkUserId = req.auth!.userId;
            
            const validProviders = ['github', 'gitlab', 'bitbucket'];
            if (!validProviders.includes(provider.toLowerCase())) {
                res.status(400).json({ success: false, error: 'Invalid provider' });
                return;
            }

            const limitNum = limit ? parseInt(limit as string, 10) : undefined;

            let user: any = null;
            try {
                user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            } catch (dbErr) {
                if (isDbError(dbErr)) {
                    // DB is down — fall back directly to live API aggregator
                    const aggregator = new DeploymentAggregatorService(false);
                    const result = await aggregator.getDeploymentsByProvider(provider as any, limitNum);
                    res.status(200).json({ success: true, data: result });
                    return;
                }
                throw dbErr;
            }

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            // 1. Fetch from DB
            const dbProvider = provider.toUpperCase() as Provider;
            let deployments = await prisma.deployment.findMany({
                where: { userId: user.id, provider: dbProvider },
                orderBy: { timestamp: 'desc' },
                take: limitNum,
            });

            // 2. Fallback to API if empty
            if (deployments.length === 0) {
                const aggregator = new DeploymentAggregatorService(false);
                const result = await aggregator.getDeploymentsByProvider(provider as any, limitNum);
                res.status(200).json({ success: true, data: result });
                return;
            }

            const result = deployments.map((d: any) => ({
                id: d.id,
                provider: d.provider.toLowerCase(),
                projectName: d.projectName,
                environment: d.environment,
                status: d.status.toLowerCase(),
                commitHash: d.commitHash,
                timestamp: d.timestamp,
                url: d.url || '',
                branch: d.branch || undefined,
                deployedBy: d.deployedBy || undefined,
            }));

            res.status(200).json({ success: true, data: result });
        } catch (error: any) {
            if (isDbError(error)) {
                console.warn('DB unavailable in getDeploymentsByProvider — using aggregator fallback');
                try {
                    const aggregator = new DeploymentAggregatorService(false);
                    const result = await aggregator.getDeploymentsByProvider(req.params.provider as any);
                    res.status(200).json({ success: true, data: result });
                } catch {
                    res.status(200).json({ success: true, data: [] });
                }
                return;
            }
            console.error('Error in getDeploymentsByProvider controller:', error);
            res.status(500).json({ success: false, error: 'Failed' });
        }
    }
}
