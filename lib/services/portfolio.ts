import { prisma } from "@/lib/db/prisma";
import { convertAmount, convertToUserCurrency } from "@/lib/utils/currency-conversion";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import { getExchangeRates } from "@/lib/services/exchange-rates";
import { getLatestQuotesForSymbols } from "@/lib/services/psx/sync";

export const PSX_CURRENCY = "PKR";

export type StockTransactionView = {
  id: string;
  type: "OPENING" | "BUY" | "SELL";
  shares: number;
  pricePerShare: number;
  fees: number;
  totalAmount: number;
  date: string;
  notes: string | null;
};

export type PortfolioHoldingView = {
  id: string;
  symbol: string;
  name: string;
  sectorName: string | null;
  shares: number;
  avgCost: number;
  price: number;
  marketValue: number;
  costBasis: number;
  gain: number;
  gainPct: number;
  changePct: number;
  accountId: string;
  accountName: string;
  notes: string | null;
  quoteAt: string | null;
  transactions: StockTransactionView[];
};

export type PortfolioSummary = {
  currency: typeof PSX_CURRENCY;
  totalMarketValue: number;
  totalCostBasis: number;
  totalGain: number;
  totalGainPct: number;
  holdings: PortfolioHoldingView[];
  lastQuoteAt: string | null;
};

export async function getPortfolioSummary(userId: string): Promise<PortfolioSummary> {
  const holdings = await prisma.portfolioHolding.findMany({
    where: { userId },
    include: {
      symbolRef: true,
      account: true,
      transactions: { orderBy: { date: "desc" } },
    },
    orderBy: { symbol: "asc" },
  });

  if (!holdings.length) {
    return {
      currency: PSX_CURRENCY,
      totalMarketValue: 0,
      totalCostBasis: 0,
      totalGain: 0,
      totalGainPct: 0,
      holdings: [],
      lastQuoteAt: null,
    };
  }

  const quoteMap = await getLatestQuotesForSymbols(holdings.map((h) => h.symbol));

  const rows: PortfolioHoldingView[] = holdings
    .filter((holding) => Number(holding.shares) > 0)
    .map((holding) => {
      const shares = Number(holding.shares);
      const avgCost = Number(holding.avgCost);
      const quote = quoteMap.get(holding.symbol);
      const price = quote?.close ?? avgCost;
      const marketValue = shares * price;
      const costBasis = shares * avgCost;
      const gain = marketValue - costBasis;
      const gainPct = costBasis > 0 ? (gain / costBasis) * 100 : 0;

      return {
        id: holding.id,
        symbol: holding.symbol,
        name: holding.symbolRef.name,
        sectorName: holding.symbolRef.sectorName,
        shares,
        avgCost,
        price,
        marketValue,
        costBasis,
        gain,
        gainPct,
        changePct: quote?.changePct ?? 0,
        accountId: holding.accountId,
        accountName: holding.account.name,
        notes: holding.notes,
        quoteAt: quote?.fetchedAt.toISOString() ?? null,
        transactions: holding.transactions.map((tx) => ({
          id: tx.id,
          type: tx.type,
          shares: Number(tx.shares),
          pricePerShare: Number(tx.pricePerShare),
          fees: Number(tx.fees),
          totalAmount: Number(tx.totalAmount),
          date: tx.date.toISOString(),
          notes: tx.notes,
        })),
      };
    });

  const latestQuote =
    rows
      .map((row) => row.quoteAt)
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;

  const totalMarketValue = rows.reduce((sum, row) => sum + row.marketValue, 0);
  const totalCostBasis = rows.reduce((sum, row) => sum + row.costBasis, 0);
  const totalGain = totalMarketValue - totalCostBasis;

  return {
    currency: PSX_CURRENCY,
    totalMarketValue,
    totalCostBasis,
    totalGain,
    totalGainPct: totalCostBasis > 0 ? (totalGain / totalCostBasis) * 100 : 0,
    holdings: rows.sort((a, b) => b.marketValue - a.marketValue),
    lastQuoteAt: latestQuote,
  };
}

export async function getPortfolioValueInCurrency(
  userId: string,
  targetCurrency: string,
  rates: ExchangeRates,
) {
  const summary = await getPortfolioSummary(userId);
  return convertToUserCurrency(summary.totalMarketValue, PSX_CURRENCY, targetCurrency, rates);
}

export async function getAccountPortfolioValue(accountId: string, userId: string) {
  const holdings = await prisma.portfolioHolding.findMany({
    where: { userId, accountId },
  });
  if (!holdings.length) return 0;

  const quoteMap = await getLatestQuotesForSymbols(holdings.map((h) => h.symbol));
  return holdings.reduce((sum, holding) => {
    const shares = Number(holding.shares);
    if (shares <= 0) return sum;
    const price = quoteMap.get(holding.symbol)?.close ?? Number(holding.avgCost);
    return sum + shares * price;
  }, 0);
}

export async function getEffectiveAccountBalance(
  account: { id: string; balance: unknown; currency: string; type: string },
  userId: string,
) {
  const cashBalance = Number(account.balance);
  if (account.type !== "INVESTMENT") {
    return { cashBalance, portfolioValue: 0, totalBalance: cashBalance };
  }

  const portfolioValuePkr = await getAccountPortfolioValue(account.id, userId);
  if (portfolioValuePkr === 0) {
    return { cashBalance, portfolioValue: 0, totalBalance: cashBalance };
  }

  if (account.currency === PSX_CURRENCY) {
    return {
      cashBalance,
      portfolioValue: portfolioValuePkr,
      totalBalance: cashBalance + portfolioValuePkr,
    };
  }

  const { rates } = await getExchangeRates();
  const portfolioValue = convertAmount(
    portfolioValuePkr,
    PSX_CURRENCY,
    account.currency,
    rates,
  );

  return {
    cashBalance,
    portfolioValue,
    totalBalance: cashBalance + portfolioValue,
  };
}

export async function enrichAccountsWithPortfolio<
  T extends { id: string; balance: unknown; currency: string; type: string },
>(accounts: T[], userId: string) {
  const investmentAccounts = accounts.filter((a) => a.type === "INVESTMENT");
  if (!investmentAccounts.length) {
    return accounts.map((account) => ({
      ...account,
      portfolioValue: 0,
      effectiveBalance: Number(account.balance),
    }));
  }

  const values = await Promise.all(
    investmentAccounts.map((account) => getEffectiveAccountBalance(account, userId)),
  );
  const valueMap = new Map(
    investmentAccounts.map((account, index) => [account.id, values[index]]),
  );

  return accounts.map((account) => {
    const extra = valueMap.get(account.id);
    if (!extra) {
      return {
        ...account,
        portfolioValue: 0,
        effectiveBalance: Number(account.balance),
      };
    }
    return {
      ...account,
      portfolioValue: extra.portfolioValue,
      effectiveBalance: extra.totalBalance,
    };
  });
}

export async function getPortfolioHistory(userId: string, days = 30) {
  const holdings = await prisma.portfolioHolding.findMany({ where: { userId } });
  if (!holdings.length) return [];

  const symbols = holdings.map((h) => h.symbol);
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const quotes = await prisma.psxQuote.findMany({
    where: {
      symbol: { in: symbols },
      fetchedAt: { gte: cutoff },
    },
    orderBy: { fetchedAt: "asc" },
  });

  const shareMap = new Map(holdings.map((h) => [h.symbol, Number(h.shares)]));
  const buckets = new Map<string, number>();

  for (const quote of quotes) {
    const bucket = quote.hourBucket;
    const shares = shareMap.get(quote.symbol) ?? 0;
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + shares * Number(quote.close));
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, value]) => ({
      date: bucket,
      value,
    }));
}
