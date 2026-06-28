-- Clear existing holdings (replaced by transaction-based model)
DELETE FROM "portfolio_holding";

-- CreateEnum
CREATE TYPE "StockTransactionType" AS ENUM ('OPENING', 'BUY', 'SELL');

-- Drop old unique constraint
DROP INDEX IF EXISTS "portfolio_holding_userId_symbol_key";

-- Require investment account on every holding
ALTER TABLE "portfolio_holding" ALTER COLUMN "accountId" SET NOT NULL;

-- New unique: one symbol per account per user
CREATE UNIQUE INDEX "portfolio_holding_userId_symbol_accountId_key" ON "portfolio_holding"("userId", "symbol", "accountId");

-- CreateTable
CREATE TABLE "stock_transaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "holdingId" TEXT NOT NULL,
    "type" "StockTransactionType" NOT NULL,
    "shares" DECIMAL(14,4) NOT NULL,
    "pricePerShare" DECIMAL(14,4) NOT NULL,
    "fees" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(14,2) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_transaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_transaction_userId_idx" ON "stock_transaction"("userId");
CREATE INDEX "stock_transaction_holdingId_idx" ON "stock_transaction"("holdingId");
CREATE INDEX "stock_transaction_date_idx" ON "stock_transaction"("date");

-- AddForeignKey
ALTER TABLE "stock_transaction" ADD CONSTRAINT "stock_transaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_transaction" ADD CONSTRAINT "stock_transaction_holdingId_fkey" FOREIGN KEY ("holdingId") REFERENCES "portfolio_holding"("id") ON DELETE CASCADE ON UPDATE CASCADE;
