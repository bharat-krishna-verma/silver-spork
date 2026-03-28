import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { AnalyticsController } from '../controllers/analytics.controller';

const router = Router();

/**
 * All analytics endpoints are prefixed with API_URL/api/analytics
 */

// Global Dashboard Metrics
router.get('/', requireAuth, AnalyticsController.getDashboardMetrics);

export default router;
