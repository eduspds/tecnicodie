-- AlterTable Contact (preserve existing enum values as text)
ALTER TABLE "Contact" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "Contact" ALTER COLUMN "role" TYPE TEXT USING "role"::text;
ALTER TABLE "Contact" ALTER COLUMN "role" SET DEFAULT 'TEACHER';

-- AlterTable Demand (preserve existing enum values as text)
ALTER TABLE "Demand"
  ALTER COLUMN "requesterType" DROP DEFAULT,
  ALTER COLUMN "category" DROP DEFAULT,
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "channel" DROP DEFAULT;

ALTER TABLE "Demand"
  ALTER COLUMN "requesterType" TYPE TEXT USING "requesterType"::text,
  ALTER COLUMN "category" TYPE TEXT USING "category"::text,
  ALTER COLUMN "status" TYPE TEXT USING "status"::text,
  ALTER COLUMN "channel" TYPE TEXT USING "channel"::text;

ALTER TABLE "Demand"
  ALTER COLUMN "requesterType" SET DEFAULT 'TEACHER',
  ALTER COLUMN "category" SET DEFAULT 'OTHER',
  ALTER COLUMN "status" SET DEFAULT 'OPEN',
  ALTER COLUMN "channel" SET DEFAULT 'WHATSAPP';

-- AlterTable KnowledgeArticle (preserve existing enum values as text)
ALTER TABLE "KnowledgeArticle" ALTER COLUMN "category" DROP DEFAULT;
ALTER TABLE "KnowledgeArticle" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "KnowledgeArticle" ALTER COLUMN "category" SET DEFAULT 'GENERAL_NOTE';

-- DropEnum
DROP TYPE "ContactRole";
DROP TYPE "RequesterType";
DROP TYPE "DemandCategory";
DROP TYPE "DemandStatus";
DROP TYPE "DemandChannel";
DROP TYPE "KnowledgeCategory";

-- CreateTable AppOption
CREATE TABLE "AppOption" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT 'slate',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppOption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AppOption_userId_group_sortOrder_idx" ON "AppOption"("userId", "group", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "AppOption_userId_group_value_key" ON "AppOption"("userId", "group", "value");

-- AddForeignKey
ALTER TABLE "AppOption" ADD CONSTRAINT "AppOption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
