/**
 * Pipeline Sample Data Seeder
 *
 * Seeds realistic pipeline data into the database.
 * - Finds your actual user (first user in DB, or creates demo user as fallback)
 * - Creates GitHub + GitLab integrations
 * - Creates 6 pipelines across both providers with varied statuses
 * - Creates 5-10 runs per pipeline with realistic commit messages/durations
 *
 * Run: npm run db:seed-pipelines
 */

import 'dotenv/config';
import { PrismaClient, Provider, PipelineStatus } from '@prisma/client';

const prisma = new PrismaClient();

// ─── Helpers ──────────────────────────────────────────────────────────────────

function minsAgo(mins: number) {
    return new Date(Date.now() - mins * 60 * 1000);
}

function secsToHuman(secs: number) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const COMMIT_MESSAGES = [
    'fix: resolve null pointer in auth middleware',
    'feat: add Redis caching layer for API responses',
    'chore: bump dependencies to latest versions',
    'fix: correct CORS headers for production domain',
    'feat: implement rate limiting on public endpoints',
    'refactor: extract service layer from controllers',
    'fix: handle edge case in pagination logic',
    'feat: add Prometheus metrics endpoint',
    'chore: update Docker base image to node:20-alpine',
    'fix: resolve memory leak in WebSocket handler',
    'feat: add database connection pooling',
    'test: increase unit test coverage to 85%',
    'fix: sanitize user input before DB writes',
    'feat: implement JWT refresh token rotation',
    'chore: configure ESLint strict mode',
    'feat: add GraphQL subscriptions support',
    'fix: prevent race condition in file upload handler',
    'refactor: migrate from callbacks to async/await',
    'feat: add OpenAPI/Swagger documentation',
    'fix: correct timezone handling in scheduler',
];

const COMMIT_HASHES = [
    'a3f2c1d', 'b7e9f4a', 'c1d8e2b', 'd4a7b3c', 'e5f6a1b',
    'f7g8h2c', '1a2b3c4', '5d6e7f8', '9a0b1c2', '3d4e5f6',
    '7g8h9i0', '2j3k4l5', '6m7n8o9', '0p1q2r3', '4s5t6u7',
    '8v9w0x1', 'y2z3a4b', 'c5d6e7f', 'g8h9i0j', 'k1l2m3n',
];

function randomItem<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ─── Pipeline definitions ──────────────────────────────────────────────────────

const GITHUB_PIPELINES = [
    {
        externalId:   'wf_backend_ci',
        name:         'Backend API — CI/CD',
        repoName:     'backend-api',
        repoOwner:    'bharat-krishna-verma',
        repoFullName: 'bharat-krishna-verma/backend-api',
        branch:       'main',
        status:       PipelineStatus.SUCCESS,
        lastRunMinsAgo: 3,
        htmlBase:     'https://github.com/bharat-krishna-verma/backend-api/actions',
    },
    {
        externalId:   'wf_frontend_deploy',
        name:         'Frontend Web — Build & Deploy',
        repoName:     'frontend-web',
        repoOwner:    'bharat-krishna-verma',
        repoFullName: 'bharat-krishna-verma/frontend-web',
        branch:       'main',
        status:       PipelineStatus.SUCCESS,
        lastRunMinsAgo: 8,
        htmlBase:     'https://github.com/bharat-krishna-verma/frontend-web/actions',
    },
    {
        externalId:   'wf_openslate_ci',
        name:         'OpenSlate — Test Suite',
        repoName:     'OpenSlate',
        repoOwner:    'bharat-krishna-verma',
        repoFullName: 'bharat-krishna-verma/OpenSlate',
        branch:       'main',
        status:       PipelineStatus.FAILURE,
        lastRunMinsAgo: 20,
        htmlBase:     'https://github.com/bharat-krishna-verma/OpenSlate/actions',
    },
    {
        externalId:   'wf_bookbeacon_build',
        name:         'BookBeacon — Docker Build',
        repoName:     'BookBeacon',
        repoOwner:    'bharat-krishna-verma',
        repoFullName: 'bharat-krishna-verma/BookBeacon',
        branch:       'develop',
        status:       PipelineStatus.RUNNING,
        lastRunMinsAgo: 1,
        htmlBase:     'https://github.com/bharat-krishna-verma/BookBeacon/actions',
    },
];

const GITLAB_PIPELINES = [
    {
        externalId:   'gl_data_service',
        name:         'Data Service — CI/CD',
        repoName:     'data-service',
        repoOwner:    'bharat-verma-gl',
        repoFullName: 'bharat-verma-gl/data-service',
        branch:       'main',
        status:       PipelineStatus.SUCCESS,
        lastRunMinsAgo: 45,
        htmlBase:     'https://gitlab.com/bharat-verma-gl/data-service/-/pipelines',
    },
    {
        externalId:   'gl_auth_service',
        name:         'Auth Service — Security Scan',
        repoName:     'auth-service',
        repoOwner:    'bharat-verma-gl',
        repoFullName: 'bharat-verma-gl/auth-service',
        branch:       'main',
        status:       PipelineStatus.PENDING,
        lastRunMinsAgo: 60,
        htmlBase:     'https://gitlab.com/bharat-verma-gl/auth-service/-/pipelines',
    },
];

// Run history template: each pipeline gets a varied run history
function generateRuns(
    pipelineId:  string,
    externalBase: string,
    branch:       string,
    htmlBase:     string,
    currentStatus: PipelineStatus,
): any[] {
    const runCount = randomInt(6, 10);
    const runs: any[] = [];

    const statuses: PipelineStatus[] = [
        currentStatus,                  // most recent = current status
        PipelineStatus.SUCCESS,
        PipelineStatus.SUCCESS,
        PipelineStatus.FAILURE,
        PipelineStatus.SUCCESS,
        PipelineStatus.SUCCESS,
        PipelineStatus.SUCCESS,
        PipelineStatus.CANCELLED,
        PipelineStatus.SUCCESS,
        PipelineStatus.FAILURE,
    ];

    let offsetMins = 0;

    for (let i = 0; i < runCount; i++) {
        const status      = statuses[i] ?? PipelineStatus.SUCCESS;
        const durationSecs = status === PipelineStatus.RUNNING
            ? null
            : randomInt(90, 480);
        const startedAt    = minsAgo(offsetMins + (i === 0 ? 1 : randomInt(30, 300) * i / 3));
        const finishedAt   = durationSecs
            ? new Date(startedAt.getTime() + durationSecs * 1000)
            : null;

        runs.push({
            pipelineId,
            externalId:    `${externalBase}_run_${10000 + i}`,
            status,
            commitHash:    COMMIT_HASHES[i % COMMIT_HASHES.length],
            commitMessage: COMMIT_MESSAGES[i % COMMIT_MESSAGES.length],
            branch,
            triggeredBy:   i % 3 === 0 ? 'ci-bot' : 'bharat-krishna-verma',
            startedAt,
            finishedAt,
            durationSecs,
            logsUrl:       `${htmlBase}/runs/${10000 + i}/logs`,
            htmlUrl:       `${htmlBase}/runs/${10000 + i}`,
        });

        offsetMins += randomInt(20, 120);
    }

    return runs;
}

// ─── Seed for a single user ────────────────────────────────────────────────────

async function seedForUser(user: { id: string; email: string }) {
    console.log(`\n👤  Seeding for: ${user.email} (id: ${user.id})`);

    // ── Ensure UserSettings exist ────────────────────────────────────────────
    await prisma.userSettings.upsert({
        where:  { userId: user.id },
        update: {},
        create: { userId: user.id },
    });

    // ── GitHub integration ───────────────────────────────────────────────────
    const ghIntegration = await prisma.integration.upsert({
        where: {
            userId_provider_accountName: {
                userId:      user.id,
                provider:    Provider.GITHUB,
                accountName: 'bharat-krishna-verma',
            },
        },
        update: { isActive: true },
        create: {
            userId:      user.id,
            provider:    Provider.GITHUB,
            accountName: 'bharat-krishna-verma',
            accessToken: 'seed_github_token',
            repoCount:   19,
            isActive:    true,
        },
    });
    console.log(`  ✓ Integration: GitHub / ${ghIntegration.accountName}`);

    // ── GitLab integration ───────────────────────────────────────────────────
    const glIntegration = await prisma.integration.upsert({
        where: {
            userId_provider_accountName: {
                userId:      user.id,
                provider:    Provider.GITLAB,
                accountName: 'bharat-verma-gl',
            },
        },
        update: { isActive: true },
        create: {
            userId:      user.id,
            provider:    Provider.GITLAB,
            accountName: 'bharat-verma-gl',
            accessToken: 'seed_gitlab_token',
            repoCount:   5,
            isActive:    true,
        },
    });
    console.log(`  ✓ Integration: GitLab / ${glIntegration.accountName}\n`);

    // ── GitHub pipelines + runs ──────────────────────────────────────────────
    console.log('  📦  Seeding GitHub pipelines...');
    for (const p of GITHUB_PIPELINES) {
        const pipeline = await prisma.pipeline.upsert({
            where: {
                integrationId_externalId: {
                    integrationId: ghIntegration.id,
                    externalId:    p.externalId,
                },
            },
            update: {
                status:    p.status,
                lastRunAt: minsAgo(p.lastRunMinsAgo),
            },
            create: {
                userId:        user.id,
                integrationId: ghIntegration.id,
                externalId:    p.externalId,
                name:          p.name,
                repoName:      p.repoName,
                repoOwner:     p.repoOwner,
                repoFullName:  p.repoFullName,
                branch:        p.branch,
                provider:      Provider.GITHUB,
                status:        p.status,
                lastRunAt:     minsAgo(p.lastRunMinsAgo),
            },
        });

        console.log(`    ✓ Pipeline: "${pipeline.name}" [${pipeline.status}]`);

        const runs = generateRuns(pipeline.id, p.externalId, p.branch, p.htmlBase, p.status);
        for (const run of runs) {
            await prisma.pipelineRun.upsert({
                where:  { pipelineId_externalId: { pipelineId: run.pipelineId, externalId: run.externalId } },
                update: {},
                create: run,
            });
        }
        console.log(`       └─ ${runs.length} runs seeded`);
    }

    // ── GitLab pipelines + runs ──────────────────────────────────────────────
    console.log('\n  📦  Seeding GitLab pipelines...');
    for (const p of GITLAB_PIPELINES) {
        const pipeline = await prisma.pipeline.upsert({
            where: {
                integrationId_externalId: {
                    integrationId: glIntegration.id,
                    externalId:    p.externalId,
                },
            },
            update: {
                status:    p.status,
                lastRunAt: minsAgo(p.lastRunMinsAgo),
            },
            create: {
                userId:        user.id,
                integrationId: glIntegration.id,
                externalId:    p.externalId,
                name:          p.name,
                repoName:      p.repoName,
                repoOwner:     p.repoOwner,
                repoFullName:  p.repoFullName,
                branch:        p.branch,
                provider:      Provider.GITLAB,
                status:        p.status,
                lastRunAt:     minsAgo(p.lastRunMinsAgo),
            },
        });

        console.log(`    ✓ Pipeline: "${pipeline.name}" [${pipeline.status}]`);

        const runs = generateRuns(pipeline.id, p.externalId, p.branch, p.htmlBase, p.status);
        for (const run of runs) {
            await prisma.pipelineRun.upsert({
                where:  { pipelineId_externalId: { pipelineId: run.pipelineId, externalId: run.externalId } },
                update: {},
                create: run,
            });
        }
        console.log(`       └─ ${runs.length} runs seeded`);
    }

    const totalPipelines = await prisma.pipeline.count({ where: { userId: user.id } });
    const totalRuns      = await prisma.pipelineRun.count({ where: { pipeline: { userId: user.id } } });
    console.log(`\n  ✅  ${user.email} → ${totalPipelines} pipelines, ${totalRuns} runs`);
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
    console.log('🌱  Seeding pipeline sample data...\n');

    // ── Get ALL users in DB ──────────────────────────────────────────────────
    let users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });

    if (users.length === 0) {
        console.log('⚠️  No users found in DB — creating demo user as fallback');
        const demo = await prisma.user.upsert({
            where:  { email: 'demo@cicd-hub.dev' },
            update: {},
            create: { clerkId: 'demo_clerk_id', email: 'demo@cicd-hub.dev', firstName: 'Demo', lastName: 'User' },
        });
        users = [demo];
    }

    console.log(`Found ${users.length} user(s) in DB. Seeding for all...\n`);

    for (const user of users) {
        await seedForUser(user);
    }

    console.log('\n🎉  All done! Open http://localhost:5173/pipelines to see the data.\n');
}

main()
    .catch((e) => {
        console.error('\n❌  Seed error:', e.message ?? e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });


