import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import pipelinesRouter          from './routes/pipelines.routes';
import deploymentsRouter        from './routes/deployments.routes';
import integrationsRouter       from './routes/integrations.routes';
import monitoredProjectsRouter  from './routes/monitored-projects.routes';
import eventsRouter             from './routes/events.routes';
import analyticsRouter          from './routes/analytics.routes';
import settingsRouter           from './routes/settings.routes';
import searchRouter             from './routes/search.routes';
import notificationsRouter      from './routes/notifications.routes';
import { requireAuth }          from './middleware/auth.middleware';
import { globalErrorHandler }   from './middleware/error.middleware';
import { MonitoredProjectsController } from './controllers/monitored-projects.controller';
import { handleClerkWebhook }   from './controllers/webhook.controller';
import { GitHubWebhookController } from './controllers/github-webhook.controller';
import { GitLabWebhookController } from './controllers/gitlab-webhook.controller';
import { BitbucketWebhookController } from './controllers/bitbucket-webhook.controller';

// Load environment variables
dotenv.config();

// ── Env validation ────────────────────────────────────────────────────────────
const REQUIRED_ENV_VARS = ['CLERK_SECRET_KEY'];
const missingVars = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
if (missingVars.length > 0) {
    console.warn(`⚠️  Missing required env vars: ${missingVars.join(', ')}`);
    console.warn('   Some features may not work correctly.');
}

const OPTIONAL_ENV_VARS = [
    'GITHUB_TOKEN',
    'GITLAB_TOKEN',
    'CLERK_WEBHOOK_SECRET',
];
const missingOptional = OPTIONAL_ENV_VARS.filter((key) => !process.env[key]);
if (missingOptional.length > 0) {
    console.info(`ℹ️  Optional env vars not set: ${missingOptional.join(', ')}`);
}
// ─────────────────────────────────────────────────────────────────────────────

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// Rate Limiting (Basic DDOS protection)
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 150 : 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests, please try again later.' },
});

// Apply rate limiting to all /api routes
app.use('/api', apiLimiter);

// CORS configuration
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
    })
);

// Body parsing middleware
// For webhooks we need the raw body for Svix signature verification.
// We store the raw string on req.rawBody BEFORE parsing to JSON.
app.use(
    '/api/webhooks',
    express.raw({ type: 'application/json' }),
    (req: any, res, next) => {
        if (req.body && Buffer.isBuffer(req.body)) {
            req.rawBody = req.body.toString('utf-8'); // keep original bytes as string
            req.body = JSON.parse(req.rawBody);       // also expose as parsed JSON
        }
        next();
    }
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Webhook routes (must be before other routes)
app.post('/api/webhooks/clerk', handleClerkWebhook);

app.post('/api/webhooks/github', GitHubWebhookController.handleWebhook);
app.post('/api/webhooks/gitlab', GitLabWebhookController.handleWebhook);
app.post('/api/webhooks/bitbucket', BitbucketWebhookController.handleWebhook);

// API routes
app.use('/api/pipelines',           pipelinesRouter);
app.use('/api/deployments',         deploymentsRouter);
app.use('/api/integrations',        integrationsRouter);
app.use('/api/monitored-projects',  monitoredProjectsRouter);
app.use('/api/events',              eventsRouter);
app.use('/api/analytics',           analyticsRouter);
app.use('/api/settings',            settingsRouter);
app.use('/api/search',              searchRouter);
app.use('/api/notifications',       notificationsRouter);

// Nested: browse available repos for a given integration
app.get('/api/integrations/:integrationId/repos', requireAuth, MonitoredProjectsController.listAvailableRepos);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// Global Error Handler
app.use(globalErrorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔐 Clerk configured: ${!!process.env.CLERK_SECRET_KEY}`);
});

export default app;
