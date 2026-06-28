-- CreateTable
CREATE TABLE "psx_symbol" (
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sectorName" TEXT,
    "isETF" BOOLEAN NOT NULL DEFAULT false,
    "isDebt" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "psx_symbol_pkey" PRIMARY KEY ("symbol")
);

-- CreateTable
CREATE TABLE "psx_quote" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "ldcp" DECIMAL(14,4) NOT NULL,
    "open" DECIMAL(14,4) NOT NULL,
    "high" DECIMAL(14,4) NOT NULL,
    "low" DECIMAL(14,4) NOT NULL,
    "close" DECIMAL(14,4) NOT NULL,
    "change" DECIMAL(14,4) NOT NULL,
    "changePct" DECIMAL(10,4) NOT NULL,
    "volume" BIGINT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hourBucket" TEXT NOT NULL,

    CONSTRAINT "psx_quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "psx_sync_run" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'market-watch',
    "symbolsCount" INTEGER NOT NULL DEFAULT 0,
    "quotesUpserted" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "psx_sync_run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_holding" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "shares" DECIMAL(14,4) NOT NULL,
    "avgCost" DECIMAL(14,4) NOT NULL,
    "accountId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolio_holding_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "psx_symbol_isDebt_isActive_idx" ON "psx_symbol"("isDebt", "isActive");

-- CreateIndex
CREATE INDEX "psx_quote_symbol_fetchedAt_idx" ON "psx_quote"("symbol", "fetchedAt");

-- CreateIndex
CREATE INDEX "psx_quote_fetchedAt_idx" ON "psx_quote"("fetchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "psx_quote_symbol_hourBucket_key" ON "psx_quote"("symbol", "hourBucket");

-- CreateIndex
CREATE INDEX "psx_sync_run_startedAt_idx" ON "psx_sync_run"("startedAt");

-- CreateIndex
CREATE INDEX "portfolio_holding_userId_idx" ON "portfolio_holding"("userId");

-- CreateIndex
CREATE INDEX "portfolio_holding_accountId_idx" ON "portfolio_holding"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_holding_userId_symbol_key" ON "portfolio_holding"("userId", "symbol");

-- AddForeignKey
ALTER TABLE "psx_quote" ADD CONSTRAINT "psx_quote_symbol_fkey" FOREIGN KEY ("symbol") REFERENCES "psx_symbol"("symbol") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_holding" ADD CONSTRAINT "portfolio_holding_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_holding" ADD CONSTRAINT "portfolio_holding_symbol_fkey" FOREIGN KEY ("symbol") REFERENCES "psx_symbol"("symbol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_holding" ADD CONSTRAINT "portfolio_holding_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "financial_account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
