import { Response } from 'express';
import { prisma } from '../lib/prisma';

/**
 * Server Sent Events Manager
 * Holds all active open HTTP connections per user so we can emit live updates.
 */

class SSEManager {
    // Map of Clerk User ID to an array of open Request responses (multiple tabs)
    private clients: Map<string, Response[]> = new Map();

    /**
     * Store new browser tab connection
     */
    addClient(clerkUserId: string, res: Response) {
        if (!this.clients.has(clerkUserId)) {
            this.clients.set(clerkUserId, []);
        }
        this.clients.get(clerkUserId)?.push(res);
        console.log(`[SSE] Device connected for user ${clerkUserId}. Total tabs: ${this.clients.get(clerkUserId)?.length}`);
    }

    /**
     * Remove closed browser tab
     */
    removeClient(clerkUserId: string, res: Response) {
        const userClients = this.clients.get(clerkUserId);
        if (userClients) {
            const index = userClients.indexOf(res);
            if (index !== -1) {
                userClients.splice(index, 1);
            }
            if (userClients.length === 0) {
                this.clients.delete(clerkUserId);
            }
            console.log(`[SSE] Device disconnected for user ${clerkUserId}.`);
        }
    }

    /**
     * Broadcast an event only to a specific user id
     */
    sendToUser(clerkUserId: string, eventType: string, payload: any) {
        const userClients = this.clients.get(clerkUserId);
        if (userClients && userClients.length > 0) {
            const dataString = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
            userClients.forEach(res => {
                res.write(dataString);
                // Flush if supported/configured
                if (typeof (res as any).flush === 'function') {
                    (res as any).flush();
                }
            });
        }
    }

    /**
     * Convenience wrapper finding native clerk ID from their DB user string
     * Used when our Webhooks receive a database `userId`
     */
    async broadcastToDatabaseUser(dbUserId: string, eventType: string, payload: any) {
        try {
            const dbUser = await prisma.user.findUnique({ where: { id: dbUserId } });
            if (dbUser?.clerkId) {
                this.sendToUser(dbUser.clerkId, eventType, payload);
            }
        } catch (error) {
            console.error(`[SSE] Broadcast DB Lookup Error:`, error);
        }
    }
}

export const sseManager = new SSEManager();
