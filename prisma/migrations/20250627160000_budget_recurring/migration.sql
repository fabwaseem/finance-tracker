-- AlterTable
ALTER TABLE "budget" ADD COLUMN "isRecurring" BOOLEAN NOT NULL DEFAULT false;

-- DropIndex
DROP INDEX "budget_userId_categoryId_month_year_key";

-- CreateIndex
CREATE UNIQUE INDEX "budget_userId_categoryId_month_year_isRecurring_key" ON "budget"("userId", "categoryId", "month", "year", "isRecurring");

-- CreateIndex
CREATE INDEX "budget_isRecurring_idx" ON "budget"("isRecurring");
