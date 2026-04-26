import { Request, Response, NextFunction } from 'express';
import { clerkClient } from '@clerk/clerk-sdk-node';
import { prisma } from '../lib/prisma';

/**
 * Authentication Middleware
 *
 * Validates Clerk session tokens from the Authorization header.
 * Decodes the JWT to extract the session ID (sid), then verifies
 * the full session with Clerk using verifySession(sessionId, token).
 */

// Extend Express Request type to include auth data
declare global {
    namespace Express {
        interface Request {
            auth?: {
                userId: string;
                sessionId: string;
                user?: any;
            };
        }
    }
}

/**
 * Decode a Clerk JWT to extract sid (session ID) and sub (user ID).
 * Does NOT verify the signature — just reads the payload.
 */
const decodeJwtPayload = (token: string): { sid?: string; sub?: string } | null => {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const payload = Buffer.from(parts[1], 'base64url').toString('utf-8');
        return JSON.parse(payload);
    } catch {
        return null;
    }
};

/**
 * requireAuth Middleware
 *
 * Validates the Bearer token from the Authorization header.
 * Decodes the JWT to get the session ID, then verifies with Clerk.
 *
 * Usage:
 * router.get('/protected', requireAuth, (req, res) => {
 *   const userId = req.auth!.userId;
 * });
 */
export const requireAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({
                error: 'Unauthorized',
                message: 'Missing or invalid Authorization header',
            });
            return;
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Decode JWT to extract the session ID (sid claim)
        const jwtPayload = decodeJwtPayload(token);
        if (!jwtPayload || !jwtPayload.sid) {
            res.status(401).json({
                error: 'Unauthorized',
                message: 'Invalid token format — missing session ID',
            });
            return;
        }

        // Verify JWT with Clerk's verifyToken method
        try {
            const decoded = await clerkClient.verifyToken(token);

            if (!decoded || !decoded.sub) {
                res.status(401).json({
                    error: 'Unauthorized',
                    message: 'Invalid or expired session token',
                });
                return;
            }

            req.auth = {
                userId: decoded.sub,
                sessionId: decoded.sid as string,
            };

            // Auto-upsert user into the DB — non-fatal if DB is unreachable
            try {
                await prisma.user.upsert({
                    where: { clerkId: decoded.sub },
                    update: {},
                    create: { clerkId: decoded.sub, email: '', firstName: '', lastName: '' },
                });
            } catch (dbError: any) {
                console.warn('DB upsert failed (non-fatal):', dbError?.message);
            }

            next();
        } catch (clerkError: any) {
            console.error('Clerk token verification error:', clerkError?.message);
            res.status(401).json({
                error: 'Unauthorized',
                message: 'Token verification failed',
            });
        }
    } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authentication check failed',
        });
    }
};

/**
 * optionalAuth Middleware
 *
 * Similar to requireAuth but doesn't fail if no token is provided.
 * Useful for routes that have different behavior for authenticated users.
 */
export const optionalAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            next();
            return;
        }

        const token = authHeader.substring(7);
        const jwtPayload = decodeJwtPayload(token);

        if (jwtPayload?.sid) {
            try {
                const decoded = await clerkClient.verifyToken(token);
                if (decoded && decoded.sub) {
                    req.auth = {
                        userId: decoded.sub,
                        sessionId: decoded.sid as string,
                    };
                }
            } catch (clerkError) {
                console.warn('Optional auth token invalid:', clerkError);
            }
        }

        next();
    } catch (error) {
        console.error('Optional auth middleware error:', error);
        next();
    }
};
