import { Request, Response } from 'express';
import { Webhook } from 'svix';
import {
    syncUserToDatabase,
    deleteUserFromDatabase,
} from '../services/clerk.service';

/**
 * Webhook Controller
 *
 * Handles Clerk webhook events for user synchronization.
 *
 * Supported events:
 * - user.created: Sync new user to database
 * - user.updated: Update user in database
 * - user.deleted: Remove user from database
 */

interface WebhookEvent {
    type: string;
    data: {
        id: string;
        [key: string]: any;
    };
}

/**
 * Clerk Webhook Handler
 *
 * Verifies webhook signature using the ORIGINAL raw request body
 * (stored on req.rawBody by server.ts middleware) and processes events.
 *
 * Setup in Clerk Dashboard:
 * 1. Go to Webhooks -> Add Endpoint
 * 2. URL: https://your-domain.com/api/webhooks/clerk
 * 3. Subscribe to: user.created, user.updated, user.deleted
 * 4. Copy the signing secret to CLERK_WEBHOOK_SECRET env var
 */
export const handleClerkWebhook = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

        if (!webhookSecret) {
            console.error('Missing CLERK_WEBHOOK_SECRET environment variable');
            res.status(500).json({ error: 'Webhook secret not configured' });
            return;
        }

        // Get Svix headers for verification
        const svix_id = req.headers['svix-id'] as string;
        const svix_timestamp = req.headers['svix-timestamp'] as string;
        const svix_signature = req.headers['svix-signature'] as string;

        if (!svix_id || !svix_timestamp || !svix_signature) {
            res.status(400).json({ error: 'Missing Svix headers' });
            return;
        }

        // Use the raw body string stored by server.ts middleware for signature verification.
        // Re-stringifying req.body (already parsed JSON) would alter the bytes and break verification.
        const rawBody = (req as any).rawBody;
        if (!rawBody) {
            res.status(400).json({ error: 'Missing raw request body' });
            return;
        }

        // Verify webhook signature against original raw bytes
        const wh = new Webhook(webhookSecret);
        let evt: WebhookEvent;

        try {
            evt = wh.verify(rawBody, {
                'svix-id': svix_id,
                'svix-timestamp': svix_timestamp,
                'svix-signature': svix_signature,
            }) as WebhookEvent;
        } catch (err) {
            console.error('Webhook verification failed:', err);
            res.status(400).json({ error: 'Invalid webhook signature' });
            return;
        }

        // Process the event
        const { type, data } = evt;
        const userId = data.id;

        console.log(`📥 Webhook received: ${type} for user ${userId}`);

        switch (type) {
            case 'user.created':
            case 'user.updated':
                await syncUserToDatabase(userId);
                break;

            case 'user.deleted':
                await deleteUserFromDatabase(userId);
                break;

            default:
                console.log(`ℹ️  Unhandled webhook event type: ${type}`);
        }

        res.status(200).json({ success: true });
    } catch (error) {
        console.error('Webhook handler error:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
};
