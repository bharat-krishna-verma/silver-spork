import { clerkClient } from '@clerk/clerk-sdk-node';
import { prisma } from '../lib/prisma';
import { Provider } from '@prisma/client';
import { encryptToken } from '../utils/crypto.util';

/**
 * OAuth Token Service
 *
 * Retrieves OAuth access tokens from Clerk for connected social providers
 * (GitHub, GitLab, Bitbucket) and syncs them into our Integration table.
 *
 * Flow:
 * 1. User signs in / signs up via Clerk social login
 * 2. Clerk stores their OAuth access token
 * 3. We call syncOAuthTokensFromClerk() to pull those tokens and save them
 *    into our `integrations` table, keyed by userId + provider + accountName
 */

// Maps Clerk's OAuth strategy identifier → our Provider enum
const CLERK_STRATEGY_TO_PROVIDER: Record<string, Provider> = {
    oauth_github:    Provider.GITHUB,
    oauth_gitlab:    Provider.GITLAB,
    oauth_bitbucket: Provider.BITBUCKET,
};

// Human-readable provider labels
export const PROVIDER_LABELS: Record<Provider, string> = {
    GITHUB:    'GitHub',
    GITLAB:    'GitLab',
    BITBUCKET: 'Bitbucket',
    JENKINS:   'Jenkins',
};

/**
 * Sync all OAuth tokens from Clerk → Integration table
 *
 * Called after sign-in and from GET /api/integrations so the table
 * always reflects the current Clerk social connections.
 */
export const syncOAuthTokensFromClerk = async (clerkUserId: string): Promise<void> => {
    const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
    if (!user) throw new Error(`User not found in DB: ${clerkUserId}`);

    // Fetch full Clerk user to get their external (OAuth) accounts
    const clerkUser = await clerkClient.users.getUser(clerkUserId);

    for (const externalAccount of clerkUser.externalAccounts) {
        const strategy  = externalAccount.provider;           // e.g. "oauth_github"
        const provider  = CLERK_STRATEGY_TO_PROVIDER[strategy];

        if (!provider) continue; // Skip unknown / unsupported providers

        // Derive a human-readable account name
        const accountName =
            externalAccount.username ||
            externalAccount.emailAddress ||
            externalAccount.id;

        try {
            // Retrieve the live OAuth access token from Clerk
            const tokenResponse = await clerkClient.users.getUserOauthAccessToken(
                clerkUserId,
                strategy as Parameters<typeof clerkClient.users.getUserOauthAccessToken>[1],
            );

            const accessToken = tokenResponse[0]?.token;
            if (!accessToken) {
                console.warn(`No token returned for ${strategy}, skipping`);
                continue;
            }

            // Encrypt the token at rest securely before hitting DB
            const encryptedAccessToken = encryptToken(accessToken);

            // Upsert into our integrations table
            await prisma.integration.upsert({
                where: {
                    userId_provider_accountName: { userId: user.id, provider, accountName },
                },
                update: {
                    accessToken: encryptedAccessToken,
                    isActive: true,
                    updatedAt: new Date(),
                },
                create: {
                    userId: user.id,
                    provider,
                    accountName,
                    accessToken: encryptedAccessToken,
                    isActive: true,
                },
            });

            console.log(`✓ Synced ${PROVIDER_LABELS[provider]} token for ${accountName}`);
        } catch (err: any) {
            // Token not granted — user signed in with this provider but revoked scope
            console.warn(`Could not retrieve token for ${strategy}:`, err?.message ?? err);
        }
    }
};

/**
 * Get all active integrations for a user (from DB, no Clerk call)
 */
export const getIntegrationsForUser = async (clerkUserId: string) => {
    const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
    if (!user) return [];

    return prisma.integration.findMany({
        where:   { userId: user.id },
        orderBy: { createdAt: 'asc' },
        select: {
            id:          true,
            provider:    true,
            accountName: true,
            repoCount:   true,
            isActive:    true,
            createdAt:   true,
            updatedAt:   true,
            // ⚠️ accessToken is intentionally excluded from API responses
        },
    });
};

/**
 * Mark an integration as inactive (soft-disconnect)
 * The Clerk OAuth connection itself is managed in Clerk's user profile
 */
export const disconnectIntegration = async (
    integrationId: string,
    clerkUserId:   string,
): Promise<void> => {
    const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
    if (!user) throw new Error('User not found');

    await prisma.integration.update({
        where: { id: integrationId, userId: user.id }, // userId check = ownership guard
        data:  { isActive: false },
    });
};
