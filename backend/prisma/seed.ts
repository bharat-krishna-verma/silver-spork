import 'dotenv/config';
import { PrismaClient, Provider, PipelineStatus, DeploymentStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // ── Seed a demo user ──────────────────────────────────────────────────────
    const user = await prisma.user.upsert({
        where: { email: 'demo@cicd-hub.dev' },
        update: {},
        create: {
            clerkId:   'demo_clerk_id',
            email:     'demo@cicd-hub.dev',
            firstName: 'Demo',
            lastName:  'User',
            avatarUrl: null,
        },
    });
    console.log(`✓ User: ${user.email}`);

    // ── Seed user settings ─────────────────────────────────────────────────────
    await prisma.userSettings.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
    });
    console.log('✓ UserSettings created');

    // ── Seed a GitHub integration ──────────────────────────────────────────────
    const githubIntegration = await prisma.integration.upsert({
        where: {
            userId_provider_accountName: {
                userId:      user.id,
                provider:    Provider.GITHUB,
                accountName: 'company-org',
            },
        },
        update: {},
        create: {
            userId:      user.id,
            provider:    Provider.GITHUB,
            accountName: 'company-org',
            accessToken: 'mock_github_token',
            repoCount:   12,
            isActive:    true,
        },
    });
    console.log(`✓ Integration: GitHub / ${githubIntegration.accountName}`);

    // ── Seed a GitLab integration ──────────────────────────────────────────────
    const gitlabIntegration = await prisma.integration.upsert({
        where: {
            userId_provider_accountName: {
                userId:      user.id,
                provider:    Provider.GITLAB,
                accountName: 'company-group',
            },
        },
        update: {},
        create: {
            userId:      user.id,
            provider:    Provider.GITLAB,
            accountName: 'company-group',
            accessToken: 'mock_gitlab_token',
            repoCount:   8,
            isActive:    true,
        },
    });
    console.log(`✓ Integration: GitLab / ${gitlabIntegration.accountName}`);

    // ── Seed pipelines ─────────────────────────────────────────────────────────
    const pipelinesData = [
        {
            externalId:  'workflow_1001',
            name:        'Backend API CI',
            repoName:    'backend-api',
            repoOwner:   'company-org',
            repoFullName:'company-org/backend-api',
            branch:      'main',
            provider:    Provider.GITHUB,
            status:      PipelineStatus.SUCCESS,
            integrationId: githubIntegration.id,
            lastRunAt:   new Date(Date.now() - 2 * 60 * 1000),   // 2 min ago
        },
        {
            externalId:  'workflow_1002',
            name:        'Frontend Web Deploy',
            repoName:    'frontend-web',
            repoOwner:   'company-org',
            repoFullName:'company-org/frontend-web',
            branch:      'main',
            provider:    Provider.GITHUB,
            status:      PipelineStatus.SUCCESS,
            integrationId: githubIntegration.id,
            lastRunAt:   new Date(Date.now() - 5 * 60 * 1000),   // 5 min ago
        },
        {
            externalId:  'workflow_1003',
            name:        'Mobile App Build',
            repoName:    'mobile-app',
            repoOwner:   'company-org',
            repoFullName:'company-org/mobile-app',
            branch:      'develop',
            provider:    Provider.GITHUB,
            status:      PipelineStatus.FAILURE,
            integrationId: githubIntegration.id,
            lastRunAt:   new Date(Date.now() - 12 * 60 * 1000),  // 12 min ago
        },
        {
            externalId:  'pipeline_2001',
            name:        'Data Service CI/CD',
            repoName:    'data-service',
            repoOwner:   'company-group',
            repoFullName:'company-group/data-service',
            branch:      'main',
            provider:    Provider.GITLAB,
            status:      PipelineStatus.RUNNING,
            integrationId: gitlabIntegration.id,
            lastRunAt:   new Date(Date.now() - 1 * 60 * 1000),   // 1 min ago
        },
        {
            externalId:  'pipeline_2002',
            name:        'Auth Service Pipeline',
            repoName:    'auth-service',
            repoOwner:   'company-group',
            repoFullName:'company-group/auth-service',
            branch:      'main',
            provider:    Provider.GITLAB,
            status:      PipelineStatus.SUCCESS,
            integrationId: gitlabIntegration.id,
            lastRunAt:   new Date(Date.now() - 30 * 60 * 1000),  // 30 min ago
        },
    ];

    const createdPipelines: any[] = [];
    for (const p of pipelinesData) {
        const pipeline = await prisma.pipeline.upsert({
            where: { integrationId_externalId: { integrationId: p.integrationId, externalId: p.externalId } },
            update: { status: p.status, lastRunAt: p.lastRunAt },
            create: { userId: user.id, ...p },
        });
        createdPipelines.push(pipeline);
        console.log(`✓ Pipeline: ${pipeline.name} [${pipeline.status}]`);
    }

    // ── Seed pipeline runs ─────────────────────────────────────────────────────
    const runsData = [
        {
            pipelineId:    createdPipelines[0].id,
            externalId:    'run_5001',
            status:        PipelineStatus.SUCCESS,
            commitHash:    'a3f2c1d',
            commitMessage: 'Fix authentication middleware JWT decode',
            branch:        'main',
            triggeredBy:   'dev-user',
            startedAt:     new Date(Date.now() - 5 * 60 * 1000),
            finishedAt:    new Date(Date.now() - 2 * 60 * 1000),
            durationSecs:  204,
            logsUrl:       'https://github.com/company-org/backend-api/actions/runs/5001',
        },
        {
            pipelineId:    createdPipelines[2].id,
            externalId:    'run_5002',
            status:        PipelineStatus.FAILURE,
            commitHash:    'c1d8e2b',
            commitMessage: 'Update mobile navigation component',
            branch:        'develop',
            triggeredBy:   'dev-user',
            startedAt:     new Date(Date.now() - 15 * 60 * 1000),
            finishedAt:    new Date(Date.now() - 12 * 60 * 1000),
            durationSecs:  292,
            logsUrl:       'https://github.com/company-org/mobile-app/actions/runs/5002',
        },
        {
            pipelineId:    createdPipelines[3].id,
            externalId:    'run_5003',
            status:        PipelineStatus.RUNNING,
            commitHash:    'd4a7b3c',
            commitMessage: 'Add caching layer to data pipeline',
            branch:        'main',
            triggeredBy:   'ci-bot',
            startedAt:     new Date(Date.now() - 1 * 60 * 1000),
            finishedAt:    null,
            durationSecs:  null,
            logsUrl:       'https://gitlab.com/company-group/data-service/-/jobs/5003',
        },
    ];

    for (const r of runsData) {
        await prisma.pipelineRun.upsert({
            where: { pipelineId_externalId: { pipelineId: r.pipelineId, externalId: r.externalId } },
            update: {},
            create: r,
        });
        console.log(`✓ PipelineRun: ${r.externalId} [${r.status}]`);
    }

    // ── Seed deployments ───────────────────────────────────────────────────────
    const deploymentsData = [
        {
            userId:        user.id,
            integrationId: githubIntegration.id,
            externalId:    'deploy_gh_1',
            provider:      Provider.GITHUB,
            projectName:   'backend-api',
            environment:   'production',
            status:        DeploymentStatus.SUCCESS,
            commitHash:    'a3f2c1d',
            branch:        'main',
            deployedBy:    'dev-user',
            url:           'https://github.com/company-org/backend-api/deployments/1',
            timestamp:     new Date(Date.now() - 2 * 60 * 1000),
        },
        {
            userId:        user.id,
            integrationId: githubIntegration.id,
            externalId:    'deploy_gh_2',
            provider:      Provider.GITHUB,
            projectName:   'frontend-web',
            environment:   'staging',
            status:        DeploymentStatus.SUCCESS,
            commitHash:    'b7e9f4a',
            branch:        'main',
            deployedBy:    'dev-user',
            url:           'https://github.com/company-org/frontend-web/deployments/2',
            timestamp:     new Date(Date.now() - 10 * 60 * 1000),
        },
        {
            userId:        user.id,
            integrationId: gitlabIntegration.id,
            externalId:    'deploy_gl_1',
            provider:      Provider.GITLAB,
            projectName:   'data-service',
            environment:   'production',
            status:        DeploymentStatus.PENDING,
            commitHash:    'd4a7b3c',
            branch:        'main',
            deployedBy:    'ci-bot',
            url:           'https://gitlab.com/company-group/data-service/-/deployments/1',
            timestamp:     new Date(Date.now() - 1 * 60 * 1000),
        },
    ];

    for (const d of deploymentsData) {
        await prisma.deployment.upsert({
            where: { integrationId_externalId: { integrationId: d.integrationId, externalId: d.externalId } },
            update: {},
            create: d,
        });
        console.log(`✓ Deployment: ${d.projectName} → ${d.environment} [${d.status}]`);
    }

    console.log('\n✅ Seeding complete!');
}

main()
    .catch((e) => {
        console.error('❌ Seed error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
