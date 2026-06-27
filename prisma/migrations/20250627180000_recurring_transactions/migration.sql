-- AlterTable
ALTER TABLE "transaction" ADD COLUMN "recurringTemplateId" TEXT;

-- CreateIndex
CREATE INDEX "transaction_recurringTemplateId_idx" ON "transaction"("recurringTemplateId");

-- AddForeignKey
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_recurringTemplateId_fkey" FOREIGN KEY ("recurringTemplateId") REFERENCES "recurring_template"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "recurring_template_nextDueDate_idx" ON "recurring_template"("nextDueDate");

-- CreateIndex
CREATE INDEX "recurring_template_isActive_idx" ON "recurring_template"("isActive");
