import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';

export class SettingsController {
    /**
     * GET /api/settings
     * Fetches the user's settings. Creates default settings if they don't exist yet.
     */
    static async getSettings(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            let settings = await prisma.userSettings.findUnique({
                where: { userId: user.id }
            });

            // If no settings exist yet, create defaults
            if (!settings) {
                settings = await prisma.userSettings.create({
                    data: { userId: user.id }
                });
            }

            res.json({ success: true, data: settings });
        } catch (error: any) {
            console.error('Error fetching settings:', error);
            res.status(500).json({ success: false, error: 'Failed to fetch settings' });
        }
    }

    /**
     * PUT /api/settings
     * Updates the user's settings with the provided payload.
     */
    static async updateSettings(req: Request, res: Response): Promise<void> {
        try {
            const clerkUserId = req.auth!.userId;
            const updates = req.body;

            const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });

            if (!user) {
                res.status(404).json({ success: false, error: 'User not found' });
                return;
            }

            // Remove any id or userId from updates just to be safe
            delete updates.id;
            delete updates.userId;
            delete updates.updatedAt;

            const settings = await prisma.userSettings.upsert({
                where: { userId: user.id },
                update: updates,
                create: { userId: user.id, ...updates }
            });

            res.json({ success: true, data: settings, message: 'Settings updated successfully' });
        } catch (error: any) {
            console.error('Error updating settings:', error);
            res.status(500).json({ success: false, error: 'Failed to update settings' });
        }
    }
}
