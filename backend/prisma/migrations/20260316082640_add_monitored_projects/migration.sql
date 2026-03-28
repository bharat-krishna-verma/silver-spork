-- AlterTable
ALTER TABLE "pipelines" ADD COLUMN     "monitoredProjectId" TEXT;

-- CreateTable
CREATE TABLE "monitored_projects" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "provider" "Provider" NOT NULL,
    "defaultBranch" TEXT NOT NULL DEFAULT 'main',
    "description" TEXT,
    "avatarUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "monitored_projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "monitored_projects_userId_idx" ON "monitored_projects"("userId");

-- CreateIndex
CREATE INDEX "monitored_projects_provider_idx" ON "monitored_projects"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "monitored_projects_integrationId_externalId_key" ON "monitored_projects"("integrationId", "externalId");

-- CreateIndex
CREATE INDEX "pipelines_monitoredProjectId_idx" ON "pipelines"("monitoredProjectId");

-- AddForeignKey
ALTER TABLE "monitored_projects" ADD CONSTRAINT "monitored_projects_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monitored_projects" ADD CONSTRAINT "monitored_projects_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pipelines" ADD CONSTRAINT "pipelines_monitoredProjectId_fkey" FOREIGN KEY ("monitoredProjectId") REFERENCES "monitored_projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
