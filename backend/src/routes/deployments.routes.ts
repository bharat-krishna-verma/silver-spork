import { Router } from 'express';
import { DeploymentsController } from '../controllers/deployments.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

/**
 * Deployments Routes
 * 
 * Routes for fetching deployment data from multiple providers
 */

// GET /api/deployments - Get all deployments from all providers
router.get('/', requireAuth, DeploymentsController.getDeployments);

// GET /api/deployments/:provider - Get deployments from specific provider
router.get('/:provider', requireAuth, DeploymentsController.getDeploymentsByProvider);

export default router;
