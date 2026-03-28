import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { IntegrationsController } from '../controllers/integrations.controller';

/**
 * Integrations Routes
 *
 * All routes require a valid Clerk session token (requireAuth).
 *
 * GET    /api/integrations          → list all integrations (auto-syncs from Clerk)
 * POST   /api/integrations/sync     → manually re-sync tokens from Clerk
 * DELETE /api/integrations/:id      → soft-disconnect an integration
 * PUT    /api/integrations/:id/reconnect → re-activate a disconnected integration
 */

const router = Router();

router.get(  '/',                       requireAuth, IntegrationsController.getIntegrations);
router.post( '/sync',                   requireAuth, IntegrationsController.syncIntegrations);
router.delete('/:id',                   requireAuth, IntegrationsController.disconnectIntegration);
router.put(  '/:id/reconnect',          requireAuth, IntegrationsController.reconnectIntegration);

export default router;
