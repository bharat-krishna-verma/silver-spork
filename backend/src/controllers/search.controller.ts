import { Request, Response } from 'express';
import { prisma, isDbError } from '../lib/prisma';

export class SearchController {
    /**
     * GET /api/search?q="..."
     * Performs a global unified search across multiple models for the authenticated user.
     */
    static async search(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const query = (req.query.q as string) || '';
            const dbUser = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            
            if (!dbUser || !query.trim()) {
                res.json({ success: true, data: { pipelines: [], deployments: [], projects: [] } });
                return;
            }

            const q = query.trim();

            // Parallel queries to fetch matching content from Pipielines, Deployments, and Projects
            const [pipelines, deployments, projects] = await Promise.all([
                prisma.pipeline.findMany({
                    where: {
                        userId: dbUser.id,
                        OR: [
                            { name: { contains: q, mode: 'insensitive' } },
                            { repoFullName: { contains: q, mode: 'insensitive' } },
                            {
                                runs: {
                                    some: {
                                        OR: [
                                            { commitMessage: { contains: q, mode: 'insensitive' } },
                                            { commitHash: { contains: q, mode: 'insensitive' } },
                                            { branch: { contains: q, mode: 'insensitive' } }
                                        ]
                                    }
                                }
                            }
                        ]
                    },
                    include: { runs: { take: 1, orderBy: { startedAt: 'desc' } } },
                    take: 5
                }),
                prisma.deployment.findMany({
                    where: {
                        userId: dbUser.id,
                        OR: [
                            { projectName: { contains: q, mode: 'insensitive' } },
                            { environment: { contains: q, mode: 'insensitive' } },
                            { commitHash: { contains: q, mode: 'insensitive' } }
                        ]
                    },
                    take: 5,
                    orderBy: { timestamp: 'desc' }
                }),
                (prisma as any).monitoredProject.findMany({
                    where: {
                        userId: dbUser.id,
                        OR: [
                            { name: { contains: q, mode: 'insensitive' } },
                            { fullName: { contains: q, mode: 'insensitive' } }
                        ]
                    },
                    take: 5
                })
            ]);

            res.json({ success: true, data: { pipelines, deployments, projects } });
        } catch (error: any) {
            if (isDbError(error)) {
                console.warn('DB unavailable in search — returning empty results');
                res.json({ success: true, data: { pipelines: [], deployments: [], projects: [] } });
                return;
            }
            console.error('Search error:', error);
            res.status(500).json({ success: false, error: 'Database search failed' });
        }
    }
}
