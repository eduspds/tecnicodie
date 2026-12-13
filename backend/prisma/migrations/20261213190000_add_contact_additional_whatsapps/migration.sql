-- AlterTable
ALTER TABLE "Contact" ADD COLUMN "additionalWhatsapps" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
