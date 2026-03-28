import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { MonitoredProjectsController } from '../controllers/monitored-projects.controller';

/**
 * Monitored Projects Routes
 *
 * GET    /api/integrations/:integrationId/repos  → browse available repos from that platform
 * GET    /api/monitored-projects                 → list all currently monitored repos
 * POST   /api/monitored-projects                 → add a repo to monitor
 * DELETE /api/monitored-projects/:id             → stop monitoring a repo
 */
const router = Router();

router.get(   '/',    requireAuth, MonitoredProjectsController.listMonitoredProjects);
router.post(  '/',    requireAuth, MonitoredProjectsController.addMonitoredProject);
router.delete('/:id', requireAuth, MonitoredProjectsController.removeMonitoredProject);

export default router;
