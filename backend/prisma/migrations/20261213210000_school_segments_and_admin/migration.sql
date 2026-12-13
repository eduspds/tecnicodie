ALTER TABLE "School" ADD COLUMN IF NOT EXISTS "segments" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
CREATE INDEX IF NOT EXISTS "School_segments_gin_idx" ON "School" USING GIN ("segments");
UPDATE "User" SET "role" = 'ADMIN' WHERE LOWER("email") = 'eduardo.pires@seduc.feiradesantana.ba.gov.br';
