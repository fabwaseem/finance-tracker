-- AlterTable: financial_account
ALTER TABLE "financial_account" ADD COLUMN "cryptoSymbol" TEXT;
ALTER TABLE "financial_account" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- AlterTable: category
ALTER TABLE "category" ADD COLUMN "isTaxDeductible" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "category" ADD COLUMN "parentId" TEXT;

-- AlterTable: transaction
ALTER TABLE "transaction" ADD COLUMN "merchant" TEXT;
ALTER TABLE "transaction" ADD COLUMN "isTaxDeductible" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "transaction" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- AlterTable: budget
ALTER TABLE "budget" ADD COLUMN "rolloverEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "budget" ADD COLUMN "rolledOverAmount" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- CreateTable: savings_goal
CREATE TABLE "savings_goal" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetAmount" DECIMAL(14,2) NOT NULL,
    "currentAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "deadline" TIMESTAMP(3),
    "color" TEXT NOT NULL DEFAULT '#40c057',
    "userId" TEXT NOT NULL,
    "accountId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "savings_goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable: debt
CREATE TABLE "debt" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "balance" DECIMAL(14,2) NOT NULL,
    "interestRate" DECIMAL(5,2) NOT NULL,
    "minimumPayment" DECIMAL(14,2) NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "debt_pkey" PRIMARY KEY ("id")
);

-- CreateTable: transaction_split
CREATE TABLE "transaction_split" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_split_pkey" PRIMARY KEY ("id")
);

-- CreateTable: transaction_attachment
CREATE TABLE "transaction_attachment" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "dataUrl" TEXT,
    "path" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transaction_attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable: account_reconciliation
CREATE TABLE "account_reconciliation" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "statementBalance" DECIMAL(14,2) NOT NULL,
    "trackedBalance" DECIMAL(14,2) NOT NULL,
    "notes" TEXT,
    "reconciledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_reconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable: scheduled_transfer
CREATE TABLE "scheduled_transfer" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "frequency" "RecurrenceFrequency" NOT NULL DEFAULT 'MONTHLY',
    "nextRunDate" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "userId" TEXT NOT NULL,
    "fromAccountId" TEXT NOT NULL,
    "toAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scheduled_transfer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "category_parentId_idx" ON "category"("parentId");
CREATE INDEX "transaction_deletedAt_idx" ON "transaction"("deletedAt");
CREATE INDEX "savings_goal_userId_idx" ON "savings_goal"("userId");
CREATE INDEX "debt_userId_idx" ON "debt"("userId");
CREATE INDEX "transaction_split_transactionId_idx" ON "transaction_split"("transactionId");
CREATE INDEX "transaction_split_categoryId_idx" ON "transaction_split"("categoryId");
CREATE INDEX "transaction_attachment_transactionId_idx" ON "transaction_attachment"("transactionId");
CREATE INDEX "account_reconciliation_accountId_idx" ON "account_reconciliation"("accountId");
CREATE INDEX "scheduled_transfer_userId_idx" ON "scheduled_transfer"("userId");
CREATE INDEX "scheduled_transfer_nextRunDate_idx" ON "scheduled_transfer"("nextRunDate");
CREATE INDEX "scheduled_transfer_isActive_idx" ON "scheduled_transfer"("isActive");

-- AddForeignKey
ALTER TABLE "category" ADD CONSTRAINT "category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "savings_goal" ADD CONSTRAINT "savings_goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "savings_goal" ADD CONSTRAINT "savings_goal_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "financial_account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "debt" ADD CONSTRAINT "debt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "debt" ADD CONSTRAINT "debt_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "financial_account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transaction_attachment" ADD CONSTRAINT "transaction_attachment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "account_reconciliation" ADD CONSTRAINT "account_reconciliation_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "financial_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "scheduled_transfer" ADD CONSTRAINT "scheduled_transfer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "scheduled_transfer" ADD CONSTRAINT "scheduled_transfer_fromAccountId_fkey" FOREIGN KEY ("fromAccountId") REFERENCES "financial_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "scheduled_transfer" ADD CONSTRAINT "scheduled_transfer_toAccountId_fkey" FOREIGN KEY ("toAccountId") REFERENCES "financial_account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
