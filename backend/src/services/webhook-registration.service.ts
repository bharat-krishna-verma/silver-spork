import axios from 'axios';
import { prisma } from '../lib/prisma';
import { Provider } from '@prisma/client';
import { decryptToken } from '../utils/crypto.util';

/**
 * Webhook Registration Service
 * 
 * Automatically creates and deletes webhooks on the provider's API
 * when a user starts or stops monitoring a repository.
 */

export class WebhookRegistrationService {

    /**
     * URL of our express server that receives webhooks
     * Requires WEBHOOK_BASE_URL in production (e.g. https://api.my-cicd-hub.com)
     */
    static getBaseUrl(): string {
        return process.env.WEBHOOK_BASE_URL || 'http://localhost:3000';
    }

    /**
     * Register a webhook when monitoring begins
     */
    static async registerWebhook(
        provider: Provider,
        integrationId: string,
        fullName: string,
        externalId: string
    ): Promise<boolean> {
        const baseUrl = this.getBaseUrl();
        if (baseUrl.includes('localhost') && process.env.NODE_ENV !== 'development') {
            console.warn(`[WebhookRegistration] Cannot register webhook to localhost in prod.`);
            return false;
        }

        try {
            const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
            if (!integration || !integration.accessToken) return false;
            const token = decryptToken(integration.accessToken);

            if (provider === Provider.GITHUB) {
                return await this.registerGitHub(token, fullName, baseUrl);
            } else if (provider === Provider.GITLAB) {
                return await this.registerGitLab(token, externalId, baseUrl);
            } else if (provider === Provider.BITBUCKET) {
                return await this.registerBitbucket(token, fullName, baseUrl);
            }

            return false;
        } catch (error: any) {
            console.error(`[WebhookRegistration] Failed to register ${provider} webhook for ${fullName}:`, error.message);
            // We return false instead of throwing so it doesn't break repo addition completely
            return false;
        }
    }

    /**
     * Delete a webhook when monitoring stops
     * Note: Full hook management requires storing hook IDs. Since we aren't storing hook IDs
     * on MonitoredProject right now to keep the schema simple, we'll try to find our specific URL and delete it.
     */
    static async unregisterWebhook(
        provider: Provider,
        integrationId: string,
        fullName: string,
        externalId: string
    ): Promise<boolean> {
        try {
            const baseUrl = this.getBaseUrl();
            const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
            if (!integration || !integration.accessToken) return false;
            const token = decryptToken(integration.accessToken);

            if (provider === Provider.GITHUB) {
                return await this.unregisterGitHub(token, fullName, baseUrl);
            } else if (provider === Provider.GITLAB) {
                return await this.unregisterGitLab(token, externalId, baseUrl);
            } else if (provider === Provider.BITBUCKET) {
                return await this.unregisterBitbucket(token, fullName, baseUrl);
            }

            return false;
        } catch (error: any) {
            console.error(`[WebhookRegistration] Failed to unregister ${provider} webhook for ${fullName}:`, error.message);
            return false;
        }
    }

    // --- GitHub ---

    private static async registerGitHub(token: string, fullName: string, baseUrl: string): Promise<boolean> {
        const url = `${baseUrl}/api/webhooks/github`;
        const secret = process.env.GITHUB_WEBHOOK_SECRET || 'cicd-hub-secret';
        
        // Check if exists
        const { data: hooks } = await axios.get(`https://api.github.com/repos/${fullName}/hooks`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (hooks.find((h: any) => h.config.url === url)) return true;

        await axios.post(`https://api.github.com/repos/${fullName}/hooks`, {
            name: 'web',
            active: true,
            events: ['workflow_run', 'deployment', 'deployment_status'],
            config: {
                url,
                content_type: 'json',
                secret
            }
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`[WebhookRegistration] Registered GitHub webhook on ${fullName}`);
        return true;
    }

    private static async unregisterGitHub(token: string, fullName: string, baseUrl: string): Promise<boolean> {
        const url = `${baseUrl}/api/webhooks/github`;
        const { data: hooks } = await axios.get(`https://api.github.com/repos/${fullName}/hooks`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const activeHook = hooks.find((h: any) => h.config.url === url);
        if (activeHook) {
            await axios.delete(`https://api.github.com/repos/${fullName}/hooks/${activeHook.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log(`[WebhookRegistration] Unregistered GitHub webhook on ${fullName}`);
            return true;
        }
        return false;
    }

    // --- GitLab ---

    private static async registerGitLab(token: string, externalId: string, baseUrl: string): Promise<boolean> {
        const url = `${baseUrl}/api/webhooks/gitlab`;
        const secret = process.env.GITLAB_WEBHOOK_SECRET || 'cicd-hub-secret';

        const { data: hooks } = await axios.get(`https://gitlab.com/api/v4/projects/${externalId}/hooks`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (hooks.find((h: any) => h.url === url)) return true;

        await axios.post(`https://gitlab.com/api/v4/projects/${externalId}/hooks`, {
            url,
            push_events: false,
            pipeline_events: true,
            deployment_events: true,
            token: secret
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`[WebhookRegistration] Registered GitLab webhook on Project ${externalId}`);
        return true;
    }

    private static async unregisterGitLab(token: string, externalId: string, baseUrl: string): Promise<boolean> {
        const url = `${baseUrl}/api/webhooks/gitlab`;
        const { data: hooks } = await axios.get(`https://gitlab.com/api/v4/projects/${externalId}/hooks`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const activeHook = hooks.find((h: any) => h.url === url);
        if (activeHook) {
            await axios.delete(`https://gitlab.com/api/v4/projects/${externalId}/hooks/${activeHook.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log(`[WebhookRegistration] Unregistered GitLab webhook on Project ${externalId}`);
            return true;
        }
        return false;
    }

    // --- Bitbucket ---

    private static async registerBitbucket(token: string, fullName: string, baseUrl: string): Promise<boolean> {
        const secret = process.env.BITBUCKET_WEBHOOK_SECRET || 'cicd-hub-secret';
        const url = `${baseUrl}/api/webhooks/bitbucket?secret=${secret}`; // Bitbucket uses query param
        
        const [workspace, repoSlug] = fullName.split('/');
        
        const { data: hooksData } = await axios.get(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repoSlug}/hooks`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (hooksData.values.find((h: any) => h.url === url)) return true;

        await axios.post(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repoSlug}/hooks`, {
            description: 'CI/CD Hub Monitor',
            url,
            active: true,
            events: [
                'repo:commit_status_updated',
                'repo:commit_status_created',
                'repo:push'
            ]
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`[WebhookRegistration] Registered Bitbucket webhook on ${fullName}`);
        return true;
    }

    private static async unregisterBitbucket(token: string, fullName: string, baseUrl: string): Promise<boolean> {
        const secret = process.env.BITBUCKET_WEBHOOK_SECRET || 'cicd-hub-secret';
        const url = `${baseUrl}/api/webhooks/bitbucket?secret=${secret}`;
        
        const [workspace, repoSlug] = fullName.split('/');
        
        const { data: hooksData } = await axios.get(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repoSlug}/hooks`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const activeHook = hooksData.values.find((h: any) => h.url === url);
        if (activeHook) {
            await axios.delete(`https://api.bitbucket.org/2.0/repositories/${workspace}/${repoSlug}/hooks/${activeHook.uuid}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log(`[WebhookRegistration] Unregistered Bitbucket webhook on ${fullName}`);
            return true;
        }
        return false;
    }
}
