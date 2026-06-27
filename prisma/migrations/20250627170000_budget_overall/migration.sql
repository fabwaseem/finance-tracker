-- AlterTable
ALTER TABLE "budget" ADD COLUMN "isOverall" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "budget" ADD COLUMN "scopeKey" TEXT;
UPDATE "budget" SET "scopeKey" = "categoryId";
ALTER TABLE "budget" ALTER COLUMN "scopeKey" SET NOT NULL;
ALTER TABLE "budget" ALTER COLUMN "categoryId" DROP NOT NULL;

-- DropIndex
DROP INDEX "budget_userId_categoryId_month_year_isRecurring_key";

-- CreateIndex
CREATE UNIQUE INDEX "budget_userId_scopeKey_month_year_isRecurring_key" ON "budget"("userId", "scopeKey", "month", "year", "isRecurring");
CREATE INDEX "budget_isOverall_idx" ON "budget"("isOverall");
