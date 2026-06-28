import { prisma } from "@/lib/db/prisma";
import {
  fetchPsxMarketWatch,
  fetchPsxSymbols,
} from "@/lib/services/psx/client";
import { getHourBucket } from "@/lib/services/psx/types";

const QUOTE_RETENTION_DAYS = 90;

export type PsxSyncResult = {
  status: "success" | "partial" | "failed";
  symbolsCount: number;
  quotesUpserted: number;
  error?: string;
  syncRunId: string;
};

async function upsertSymbolsFromCatalog() {
  const symbols = await fetchPsxSymbols();
  if (!symbols.length) return 0;

  const chunkSize = 100;
  for (let i = 0; i < symbols.length; i += chunkSize) {
    const chunk = symbols.slice(i, i + chunkSize);
    await prisma.$transaction(
      chunk.map((item) =>
        prisma.psxSymbol.upsert({
          where: { symbol: item.symbol },
          create: {
            symbol: item.symbol,
            name: item.name,
            sectorName: item.sectorName,
            isETF: item.isETF,
            isDebt: item.isDebt,
            isActive: true,
          },
          update: {
            name: item.name,
            sectorName: item.sectorName,
            isETF: item.isETF,
            isDebt: item.isDebt,
            isActive: true,
          },
        }),
      ),
    );
  }

  return symbols.length;
}

async function upsertQuotesFromMarketWatch(hourBucket: string) {
  const quotes = await fetchPsxMarketWatch();
  if (!quotes.length) {
    throw new Error("PSX market watch returned no quotes");
  }

  const fetchedAt = new Date();
  const chunkSize = 50;

  for (let i = 0; i < quotes.length; i += chunkSize) {
    const chunk = quotes.slice(i, i + chunkSize);
    await prisma.$transaction([
      ...chunk.map((quote) =>
        prisma.psxQuote.upsert({
          where: {
            symbol_hourBucket: {
              symbol: quote.symbol,
              hourBucket,
            },
          },
          create: {
            symbol: quote.symbol,
            ldcp: quote.ldcp,
            open: quote.open,
            high: quote.high,
            low: quote.low,
            close: quote.close,
            change: quote.change,
            changePct: quote.changePct,
            volume: BigInt(quote.volume),
            fetchedAt,
            hourBucket,
          },
          update: {
            ldcp: quote.ldcp,
            open: quote.open,
            high: quote.high,
            low: quote.low,
            close: quote.close,
            change: quote.change,
            changePct: quote.changePct,
            volume: BigInt(quote.volume),
            fetchedAt,
          },
        }),
      ),
      ...chunk.map((quote) =>
        prisma.psxSymbol.upsert({
          where: { symbol: quote.symbol },
          create: {
            symbol: quote.symbol,
            name: quote.symbol,
            isActive: true,
          },
          update: { isActive: true },
        }),
      ),
    ]);
  }

  return { quotesUpserted: quotes.length, symbolsSeen: quotes.length };
}

async function pruneOldQuotes() {
  const cutoff = new Date(Date.now() - QUOTE_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.psxQuote.deleteMany({
    where: { fetchedAt: { lt: cutoff } },
  });
}

export async function syncPsxMarketData(options?: { syncCatalog?: boolean }) {
  const syncRun = await prisma.psxSyncRun.create({
    data: { status: "running", source: "market-watch" },
  });

  try {
    let symbolsCount = 0;
    if (options?.syncCatalog ?? shouldSyncCatalog()) {
      symbolsCount = await upsertSymbolsFromCatalog();
    }

    const hourBucket = getHourBucket();
    const { quotesUpserted, symbolsSeen } = await upsertQuotesFromMarketWatch(hourBucket);
    await pruneOldQuotes();

    await prisma.psxSyncRun.update({
      where: { id: syncRun.id },
      data: {
        status: "success",
        symbolsCount: symbolsCount || symbolsSeen,
        quotesUpserted,
        finishedAt: new Date(),
      },
    });

    return {
      status: "success" as const,
      symbolsCount: symbolsCount || symbolsSeen,
      quotesUpserted,
      syncRunId: syncRun.id,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "PSX sync failed";
    await prisma.psxSyncRun.update({
      where: { id: syncRun.id },
      data: {
        status: "failed",
        error: message,
        finishedAt: new Date(),
      },
    });

    return {
      status: "failed" as const,
      symbolsCount: 0,
      quotesUpserted: 0,
      error: message,
      syncRunId: syncRun.id,
    };
  }
}

function shouldSyncCatalog() {
  const hour = new Date().getUTCHours();
  return hour === 3;
}

export async function getLatestPsxSyncRun() {
  return prisma.psxSyncRun.findFirst({
    orderBy: { startedAt: "desc" },
  });
}

export async function searchPsxSymbols(query: string, limit = 20) {
  const q = query.trim().toUpperCase();
  if (!q) {
    return prisma.psxSymbol.findMany({
      where: { isDebt: false, isActive: true },
      orderBy: { symbol: "asc" },
      take: limit,
    });
  }

  return prisma.psxSymbol.findMany({
    where: {
      isDebt: false,
      isActive: true,
      OR: [
        { symbol: { startsWith: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: { symbol: "asc" },
    take: limit,
  });
}

export async function getLatestQuotesForSymbols(symbols: string[]) {
  if (!symbols.length) return new Map<string, { close: number; changePct: number; fetchedAt: Date }>();

  const quotes = await prisma.psxQuote.findMany({
    where: { symbol: { in: symbols } },
    orderBy: { fetchedAt: "desc" },
  });

  const map = new Map<string, { close: number; changePct: number; fetchedAt: Date }>();
  for (const quote of quotes) {
    if (map.has(quote.symbol)) continue;
    map.set(quote.symbol, {
      close: Number(quote.close),
      changePct: Number(quote.changePct),
      fetchedAt: quote.fetchedAt,
    });
  }

  return map;
}
