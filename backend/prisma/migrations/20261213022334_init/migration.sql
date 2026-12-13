-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('TECHNICIAN', 'ADMIN');

-- CreateEnum
CREATE TYPE "ContactRole" AS ENUM ('DIRECTOR', 'COORDINATOR', 'TEACHER', 'ADMIN_ASSISTANT', 'OTHER');

-- CreateEnum
CREATE TYPE "RequesterType" AS ENUM ('DIRECTOR', 'COORDINATOR', 'TEACHER', 'ADMIN_ASSISTANT', 'PARENT_GUARDIAN', 'OTHER');

-- CreateEnum
CREATE TYPE "DemandCategory" AS ENUM ('PASSWORD_RESET', 'SYSTEM_ERROR', 'CALENDAR', 'WORKLOAD', 'ENROLLMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "DemandStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING_BOSS', 'SAC_OPENED', 'WAITING_SCHOOL', 'RESOLVED');

-- CreateEnum
CREATE TYPE "DemandPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "DemandChannel" AS ENUM ('WHATSAPP', 'IN_PERSON', 'EMAIL', 'PHONE', 'OTHER');

-- CreateEnum
CREATE TYPE "SacStatus" AS ENUM ('NONE', 'PENDING', 'IN_ANALYSIS', 'RESOLVED');

-- CreateEnum
CREATE TYPE "DemandEntryType" AS ENUM ('WHATSAPP_LOG', 'NOTE', 'BOSS_VALIDATION', 'SAC_UPDATE', 'STATUS_CHANGE');

-- CreateEnum
CREATE TYPE "KnowledgeCategory" AS ENUM ('AGE_CUTOFF', 'CALENDAR', 'WORKLOAD', 'LAW_ORDINANCE', 'SYSTEM_TUTORIAL', 'GENERAL_NOTE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'TECHNICIAN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "inepCode" TEXT,
    "neighborhood" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "shifts" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "ContactRole" NOT NULL DEFAULT 'TEACHER',
    "whatsapp" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "schoolId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Demand" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "proposedResolution" TEXT,
    "requesterName" TEXT NOT NULL,
    "requesterType" "RequesterType" NOT NULL DEFAULT 'TEACHER',
    "category" "DemandCategory" NOT NULL DEFAULT 'OTHER',
    "status" "DemandStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "DemandPriority" NOT NULL DEFAULT 'MEDIUM',
    "channel" "DemandChannel" NOT NULL DEFAULT 'WHATSAPP',
    "contactedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" TIMESTAMP(3),
    "hasSac" BOOLEAN NOT NULL DEFAULT false,
    "sacStatus" "SacStatus" NOT NULL DEFAULT 'NONE',
    "sacEmailSubject" TEXT,
    "sacEmailRecipient" TEXT,
    "sacEmailSentAt" TIMESTAMP(3),
    "sacProtocol" TEXT,
    "sacNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "schoolId" TEXT,
    "contactId" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Demand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemandEntry" (
    "id" TEXT NOT NULL,
    "demandId" TEXT NOT NULL,
    "type" "DemandEntryType" NOT NULL DEFAULT 'NOTE',
    "content" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DemandEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeArticle" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "KnowledgeCategory" NOT NULL DEFAULT 'GENERAL_NOTE',
    "referenceCode" TEXT,
    "effectiveYear" INTEGER,
    "content" TEXT NOT NULL,
    "tags" TEXT[],
    "externalUrl" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnowledgeArticle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "School_name_idx" ON "School"("name");

-- CreateIndex
CREATE INDEX "School_neighborhood_idx" ON "School"("neighborhood");

-- CreateIndex
CREATE INDEX "Contact_schoolId_idx" ON "Contact"("schoolId");

-- CreateIndex
CREATE INDEX "Contact_name_idx" ON "Contact"("name");

-- CreateIndex
CREATE INDEX "Demand_status_idx" ON "Demand"("status");

-- CreateIndex
CREATE INDEX "Demand_dueDate_idx" ON "Demand"("dueDate");

-- CreateIndex
CREATE INDEX "Demand_schoolId_idx" ON "Demand"("schoolId");

-- CreateIndex
CREATE INDEX "Demand_userId_idx" ON "Demand"("userId");

-- CreateIndex
CREATE INDEX "Demand_hasSac_sacStatus_idx" ON "Demand"("hasSac", "sacStatus");

-- CreateIndex
CREATE INDEX "DemandEntry_demandId_occurredAt_idx" ON "DemandEntry"("demandId", "occurredAt");

-- CreateIndex
CREATE INDEX "KnowledgeArticle_category_idx" ON "KnowledgeArticle"("category");

-- CreateIndex
CREATE INDEX "KnowledgeArticle_isPinned_idx" ON "KnowledgeArticle"("isPinned");

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Demand" ADD CONSTRAINT "Demand_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Demand" ADD CONSTRAINT "Demand_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Demand" ADD CONSTRAINT "Demand_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandEntry" ADD CONSTRAINT "DemandEntry_demandId_fkey" FOREIGN KEY ("demandId") REFERENCES "Demand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeArticle" ADD CONSTRAINT "KnowledgeArticle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
