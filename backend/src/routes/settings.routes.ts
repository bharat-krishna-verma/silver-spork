import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { SettingsController } from '../controllers/settings.controller';

const router = Router();

// Route: /api/settings
router.get('/', requireAuth, SettingsController.getSettings);
router.put('/', requireAuth, SettingsController.updateSettings);

export default router;
