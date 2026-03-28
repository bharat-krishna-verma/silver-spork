import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { NotificationsController } from '../controllers/notifications.controller';

const router = Router();

// GET /api/notifications — returns real-time notifications derived from DB
router.get('/', requireAuth, NotificationsController.getNotifications);

export default router;
