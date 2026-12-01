-- DropIndex
DROP INDEX "tasks_projectId_status_assigneeId_priority_idx";
DROP INDEX "tasks_projectId_status_position_idx";
DROP INDEX "tasks_projectId_priority_idx";
DROP INDEX "tasks_projectId_assigneeId_idx";
DROP INDEX "task_comments_taskId_idx";
DROP INDEX "task_history_taskId_idx";

-- AlterTable
ALTER TABLE "tasks" DROP COLUMN "position";

-- CreateIndex
CREATE INDEX "tasks_projectId_createdAt_idx" ON "tasks"("projectId", "createdAt");
CREATE INDEX "tasks_projectId_status_createdAt_idx" ON "tasks"("projectId", "status", "createdAt");
CREATE INDEX "tasks_projectId_priority_createdAt_idx" ON "tasks"("projectId", "priority", "createdAt");
CREATE INDEX "tasks_projectId_assigneeId_createdAt_idx" ON "tasks"("projectId", "assigneeId", "createdAt");
CREATE INDEX "tasks_assigneeId_idx" ON "tasks"("assigneeId");
CREATE INDEX "task_comments_taskId_createdAt_idx" ON "task_comments"("taskId", "createdAt");
CREATE INDEX "task_comments_authorId_idx" ON "task_comments"("authorId");
CREATE INDEX "task_history_taskId_createdAt_idx" ON "task_history"("taskId", "createdAt");
CREATE INDEX "task_history_changedById_idx" ON "task_history"("changedById");
