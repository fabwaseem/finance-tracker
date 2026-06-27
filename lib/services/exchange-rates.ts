import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import { prisma } from "@/lib/db/prisma";

const EXCHANGE_RATE_API = "https://api.exchangerate-api.com/v4/latest/USD";
const CACHE_BASE = "USD";
export const CACHE_TTL_MS = 5 * 60 * 60 * 1000; // 5 hours

export type ExchangeRateData = {
  base: string;
  date: string;
  rates: ExchangeRates;
  cachedAt: Date;
  expiresAt: Date;
  updatedAt: Date;
};

function mapCacheRecord(record: {
  base: string;
  apiDate: string;
  rates: unknown;
  cachedAt: Date;
  expiresAt: Date;
  updatedAt: Date;
}): ExchangeRateData {
  return {
    base: record.base,
    date: record.apiDate,
    rates: record.rates as ExchangeRates,
    cachedAt: record.cachedAt,
    expiresAt: record.expiresAt,
    updatedAt: record.updatedAt,
  };
}

async function getCachedRates(): Promise<ExchangeRateData | null> {
  const record = await prisma.exchangeRateCache.findUnique({
    where: { base: CACHE_BASE },
  });

  if (!record) return null;
  return mapCacheRecord(record);
}

async function fetchRatesFromApi() {
  const response = await fetch(EXCHANGE_RATE_API, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch exchange rates");
  }

  return response.json() as Promise<{
    base: string;
    date: string;
    rates: ExchangeRates;
  }>;
}

async function persistRates(data: {
  base: string;
  date: string;
  rates: ExchangeRates;
}): Promise<ExchangeRateData> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CACHE_TTL_MS);

  const record = await prisma.exchangeRateCache.upsert({
    where: { base: CACHE_BASE },
    create: {
      base: data.base,
      apiDate: data.date,
      rates: data.rates,
      cachedAt: now,
      expiresAt,
    },
    update: {
      apiDate: data.date,
      rates: data.rates,
      cachedAt: now,
      expiresAt,
    },
  });

  return mapCacheRecord(record);
}

export async function getExchangeRates(): Promise<ExchangeRateData> {
  const cached = await getCachedRates();
  const now = new Date();

  if (cached && cached.expiresAt > now) {
    return cached;
  }

  try {
    const data = await fetchRatesFromApi();
    return persistRates(data);
  } catch (error) {
    if (cached) return cached;
    throw error instanceof Error ? error : new Error("Failed to fetch exchange rates");
  }
}

export function getCacheTtlSeconds(): number {
  return CACHE_TTL_MS / 1000;
}

export function getRemainingCacheSeconds(expiresAt: Date): number {
  const remaining = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
  return Math.max(remaining, 0);
}
