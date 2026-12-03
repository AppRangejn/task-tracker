-- Card order inside a status column, kept across reloads.
ALTER TABLE "tasks" ADD COLUMN "position" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Keep the order users saw so far (newest first) with gaps of 1024.
UPDATE "tasks" AS t
SET "position" = ranked.rn * 1024
FROM (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY "projectId", "status"
           ORDER BY "createdAt" DESC, id DESC
         ) AS rn
  FROM "tasks"
) AS ranked
WHERE ranked.id = t.id;

-- Lists are now ordered by position (keyset pagination on position, id).
DROP INDEX "tasks_projectId_assigneeId_createdAt_idx";
DROP INDEX "tasks_projectId_createdAt_idx";
DROP INDEX "tasks_projectId_priority_createdAt_idx";
DROP INDEX "tasks_projectId_status_createdAt_idx";

CREATE INDEX "tasks_projectId_status_position_id_idx" ON "tasks"("projectId", "status", "position", "id");
CREATE INDEX "tasks_projectId_status_assigneeId_position_idx" ON "tasks"("projectId", "status", "assigneeId", "position");
CREATE INDEX "tasks_projectId_status_priority_position_idx" ON "tasks"("projectId", "status", "priority", "position");
CREATE INDEX "tasks_projectId_position_idx" ON "tasks"("projectId", "position");

-- Trigram indexes for the case-insensitive substring search (ILIKE '%…%').
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "tasks_title_trgm_idx" ON "tasks" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "tasks_description_trgm_idx" ON "tasks" USING GIN ("description" gin_trgm_ops);
