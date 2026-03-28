import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { PipelinesController } from '../controllers/pipelines.controller';

/**
 * Pipelines Routes
 *
 * All routes are protected by requireAuth (valid Clerk session token required).
 *
 * GET  /api/pipelines               → list pipelines from DB (auto-syncs if empty)
 * POST /api/pipelines/sync          → trigger full GitHub + GitLab sync
 * GET  /api/pipelines/:id           → pipeline detail with recent runs
 * GET  /api/pipelines/:id/runs      → paginated run history (?page&limit)
 * GET  /api/pipelines/:id/runs/:runId → single run detail
 * DELETE /api/pipelines/:id         → remove pipeline from DB
 */

const router = Router();

// IMPORTANT: /sync must be registered BEFORE /:id to avoid route conflict
router.post(  '/sync',                 requireAuth, PipelinesController.syncPipelines);

router.get(   '/',                     requireAuth, PipelinesController.getPipelines);
router.get(   '/:id',                  requireAuth, PipelinesController.getPipelineById);
router.get(   '/:id/runs',             requireAuth, PipelinesController.getPipelineRuns);
router.get(   '/:id/runs/:runId',      requireAuth, PipelinesController.getRunById);
router.delete('/:id',                  requireAuth, PipelinesController.deletePipeline);

export default router;
