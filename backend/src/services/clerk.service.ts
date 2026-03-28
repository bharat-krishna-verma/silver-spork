import { clerkClient } from '@clerk/clerk-sdk-node';
import { prisma } from '../lib/prisma';

/**
 * Clerk Service
 *
 * Handles Clerk webhook events and syncs user data to PostgreSQL via Prisma.
 * Called from webhook.controller.ts when user.created / user.updated / user.deleted fires.
 */

/**
 * Sync user from Clerk to PostgreSQL
 *
 * Uses Prisma upsert — safe to call multiple times (idempotent).
 * Also auto-creates a UserSettings row if this is a new user.
 */
export const syncUserToDatabase = async (clerkUserId: string): Promise<void> => {
    try {
        // Fetch fresh user data from Clerk
        const clerkUser = await clerkClient.users.getUser(clerkUserId);

        const email =
            clerkUser.emailAddresses.find(
                (e) => e.id === clerkUser.primaryEmailAddressId
            )?.emailAddress || '';

        // Upsert user row
        const user = await prisma.user.upsert({
            where: { clerkId: clerkUserId },
            update: {
                email,
                firstName: clerkUser.firstName,
                lastName:  clerkUser.lastName,
                avatarUrl: clerkUser.imageUrl,
            },
            create: {
                clerkId:   clerkUserId,
                email,
                firstName: clerkUser.firstName,
                lastName:  clerkUser.lastName,
                avatarUrl: clerkUser.imageUrl,
            },
        });

        // Auto-create UserSettings row for new users (upsert = safe to repeat)
        await prisma.userSettings.upsert({
            where:  { userId: user.id },
            update: {},                   // Don't overwrite existing prefs on update
            create: { userId: user.id },
        });

        console.log(`✓ User synced to database: ${clerkUserId} (${email})`);
    } catch (error) {
        console.error('Error syncing user to database:', error);
        throw error;
    }
};

/**
 * Delete user from database
 *
 * Cascade delete removes integrations, pipelines, runs, deployments, settings.
 */
export const deleteUserFromDatabase = async (clerkUserId: string): Promise<void> => {
    try {
        await prisma.user.delete({
            where: { clerkId: clerkUserId },
        });
        console.log(`✓ User deleted from database: ${clerkUserId}`);
    } catch (error: any) {
        // P2025 = record not found — safe to ignore (already deleted)
        if (error?.code === 'P2025') {
            console.warn(`User ${clerkUserId} not found in DB, skipping delete`);
            return;
        }
        console.error('Error deleting user from database:', error);
        throw error;
    }
};

/**
 * Get user by Clerk ID
 */
export const getUserByClerkId = async (clerkUserId: string) => {
    return prisma.user.findUnique({
        where:   { clerkId: clerkUserId },
        include: { settings: true },
    });
};

/**
 * Ensure user exists — creates if missing.
 * Useful as a fallback in API routes when webhooks aren't configured yet.
 */
export const ensureUserExists = async (clerkUserId: string): Promise<void> => {
    const existing = await getUserByClerkId(clerkUserId);
    if (!existing) {
        await syncUserToDatabase(clerkUserId);
    }
};
