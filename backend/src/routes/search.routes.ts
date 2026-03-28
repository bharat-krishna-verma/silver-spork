import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { SearchController } from '../controllers/search.controller';

const router = Router();

// Route: /api/search?q=query
router.get('/', requireAuth, SearchController.search);

export default router;
