import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { sseManager } from '../services/sse.service';

const router = Router();

/**
 * GET /api/events
 * Standard SSE Connection Endpoint for Real-time webhooks
 */
router.get('/', requireAuth, (req, res) => {
    // We already passed Clerk Auth, grab their ID
    const clerkUserId = req.auth!.userId;

    // Establish Server-Sent Events headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    // Keep proxy servers from cutting connection
    res.setHeader('X-Accel-Buffering', 'no');
    
    // Register this valid connection inside our global pool
    sseManager.addClient(clerkUserId, res);

    // To prevent timeout drops in some routers, send an initial heartbeat immediately
    res.write(':\n\n'); 

    // Handle standard browser close event
    req.on('close', () => {
        sseManager.removeClient(clerkUserId, res);
    });
});

export default router;
