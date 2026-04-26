import { Request, Response } from 'express';
import {
    syncOAuthTokensFromClerk,
    getIntegrationsForUser,
    disconnectIntegration,
} from '../services/oauth-token.service';
import { prisma, isDbError } from '../lib/prisma';

/**
 * Integrations Controller
 *
 * Handles CRUD for user CI/CD platform integrations.
 * All routes require authentication (requireAuth middleware).
 */
export class IntegrationsController {

    /**
     * GET /api/integrations
     *
     * 1. Syncs latest OAuth tokens from Clerk into the DB
     * 2. Returns all integrations for the current user
     */
    static async getIntegrations(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;

            // Pull fresh tokens from Clerk → update Integration table
            try {
                await syncOAuthTokensFromClerk(clerkUserId);
            } catch (syncErr: any) {
                // Non-fatal — return whatever is in DB even if Clerk sync fails
                console.warn('Clerk token sync warning:', syncErr?.message);
            }

            const integrations = await getIntegrationsForUser(clerkUserId);

            res.json({ success: true, data: integrations });
        } catch (error: any) {
            console.error('Error fetching integrations (details):', error?.message, error?.stack, error);
            res.status(500).json({ success: false, error: 'Failed to fetch integrations' });
        }
    }

    /**
     * POST /api/integrations/sync
     *
     * Manually triggers a re-sync of OAuth tokens from Clerk.
     * Useful after the user connects a new provider in Clerk's user profile.
     */
    static async syncIntegrations(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            await syncOAuthTokensFromClerk(clerkUserId);
            const integrations = await getIntegrationsForUser(clerkUserId);

            res.json({
                success: true,
                data:    integrations,
                message: 'Integrations synced from Clerk',
            });
        } catch (error: any) {
            console.error('Error syncing integrations (details):', error?.message, error?.stack, error);
            res.status(500).json({ success: false, error: 'Failed to sync integrations', details: error?.message });
        }
    }

    /**
     * DELETE /api/integrations/:id
     *
     * Soft-disconnects an integration (marks isActive = false).
     * Tokens are NOT deleted — user can re-activate by calling sync again.
     * To fully revoke, the user should do so in Clerk's Account Portal.
     */
    static async disconnectIntegration(req: Request, res: Response): Promise<void> {
        try {
            const { id }       = req.params;
            const clerkUserId  = req.auth!.userId;

            // Verify ownership before deleting
            let user: any = null;
            try {
                user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            } catch (dbErr) {
                if (isDbError(dbErr)) {
                    res.status(503).json({ success: false, error: 'Database temporarily unavailable' });
                    return;
                }
                throw dbErr;
            }
            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            const integration = await prisma.integration.findFirst({
                where: { id, userId: user.id },
            });

            if (!integration) {
                res.status(404).json({ success: false, error: 'Integration not found' });
                return;
            }

            await disconnectIntegration(id, clerkUserId);

            res.json({ success: true, message: 'Integration disconnected' });
        } catch (error: any) {
            console.error('Error disconnecting integration:', error);
            res.status(500).json({ success: false, error: 'Failed to disconnect integration' });
        }
    }

    /**
     * PUT /api/integrations/:id/reconnect
     *
     * Re-activates a previously disconnected integration.
     */
    static async reconnectIntegration(req: Request, res: Response): Promise<void> {
        try {
            const { id }      = req.params;
            const clerkUserId = req.auth!.userId;

            let user: any = null;
            try {
                user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
            } catch (dbErr) {
                if (isDbError(dbErr)) {
                    res.status(503).json({ success: false, error: 'Database temporarily unavailable' });
                    return;
                }
                throw dbErr;
            }
            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            await prisma.integration.update({
                where: { id, userId: user.id },
                data:  { isActive: true },
            });

            res.json({ success: true, message: 'Integration reconnected' });
        } catch (error: any) {
            console.error('Error reconnecting integration:', error);
            res.status(500).json({ success: false, error: 'Failed to reconnect integration' });
        }
    }
}
