-- CreateTable
CREATE TABLE "exchange_rate_cache" (
    "id" TEXT NOT NULL,
    "base" TEXT NOT NULL DEFAULT 'USD',
    "apiDate" TEXT NOT NULL,
    "rates" JSONB NOT NULL,
    "cachedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exchange_rate_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "exchange_rate_cache_base_key" ON "exchange_rate_cache"("base");

-- CreateIndex
CREATE INDEX "exchange_rate_cache_expiresAt_idx" ON "exchange_rate_cache"("expiresAt");
