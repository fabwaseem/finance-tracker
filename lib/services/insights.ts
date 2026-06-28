import { prisma } from "@/lib/db/prisma";
import { getMonthRange } from "@/lib/utils/format";
import { convertToUserCurrency } from "@/lib/utils/currency-conversion";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import { getPortfolioValueInCurrency } from "@/lib/services/portfolio";

function normalizeMerchant(description: string | null | undefined): string {
  if (!description) return "Unknown";
  return description
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(AMZN|AMAZON)\*?/i, "Amazon")
    .replace(/^UBER\s*TRIP/i, "Uber")
    .slice(0, 80);
}

export async function getMerchantGroups(userId: string, month: number, year: number) {
  const { start, end } = getMonthRange(month, year);
  const transactions = await prisma.transaction.findMany({
    where: { userId, type: "EXPENSE", date: { gte: start, lte: end }, deletedAt: null },
    include: { account: true },
  });

  const groups = new Map<string, { merchant: string; amount: number; count: number }>();
  for (const t of transactions) {
    const merchant = normalizeMerchant(t.merchant ?? t.description);
    const existing = groups.get(merchant) ?? { merchant, amount: 0, count: 0 };
    existing.amount += Number(t.amount);
    existing.count += 1;
    groups.set(merchant, existing);
  }

  return [...groups.values()].sort((a, b) => b.amount - a.amount);
}

export async function getCategoryTrends(userId: string, months = 3, userCurrency: string, rates: ExchangeRates) {
  const now = new Date();
  const results: Array<{ category: string; changes: Array<{ month: string; amount: number; changePct: number | null }> }> = [];
  const categoryTotals = new Map<string, Map<string, number>>();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const { start, end } = getMonthRange(d.getMonth() + 1, d.getFullYear());
    const label = d.toLocaleString("en-US", { month: "short", year: "2-digit" });

    const txs = await prisma.transaction.findMany({
      where: { userId, type: "EXPENSE", date: { gte: start, lte: end }, deletedAt: null, categoryId: { not: null } },
      include: { category: true, account: true },
    });

    for (const t of txs) {
      const name = t.category!.name;
      if (!categoryTotals.has(name)) categoryTotals.set(name, new Map());
      const monthMap = categoryTotals.get(name)!;
      monthMap.set(label, (monthMap.get(label) ?? 0) + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates));
    }
  }

  for (const [category, monthMap] of categoryTotals) {
    const labels = [...monthMap.keys()];
    const changes = labels.map((label, idx) => {
      const amount = monthMap.get(label) ?? 0;
      const prev = idx > 0 ? monthMap.get(labels[idx - 1]!) ?? 0 : null;
      const changePct = prev && prev > 0 ? Math.round(((amount - prev) / prev) * 100) : null;
      return { month: label, amount, changePct };
    });
    results.push({ category, changes });
  }

  return results.sort((a, b) => {
    const aLast = a.changes.at(-1)?.amount ?? 0;
    const bLast = b.changes.at(-1)?.amount ?? 0;
    return bLast - aLast;
  });
}

export async function getIncomeExpenseRatio(userId: string, months = 6) {
  const now = new Date();
  const data = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const { start, end } = getMonthRange(d.getMonth() + 1, d.getFullYear());
    const txs = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end }, deletedAt: null },
    });
    const income = txs.filter((t) => t.type === "INCOME").reduce((s, t) => s + Number(t.amount), 0);
    const expenses = txs.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
    data.push({
      month: d.toLocaleString("en-US", { month: "short" }),
      ratio: expenses > 0 ? Math.round((income / expenses) * 100) / 100 : income > 0 ? 999 : 0,
      income,
      expenses,
    });
  }

  return data;
}

export async function getSpendingAnomalies(userId: string, userCurrency: string, rates: ExchangeRates) {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [weekTxs, monthTxs] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, type: "EXPENSE", date: { gte: weekStart }, deletedAt: null },
      include: { category: true, account: true },
    }),
    prisma.transaction.findMany({
      where: { userId, type: "EXPENSE", date: { gte: monthStart }, deletedAt: null },
      include: { category: true, account: true },
    }),
  ]);

  const categoryMonth = new Map<string, number>();
  for (const t of monthTxs) {
    const key = t.category?.name ?? "Uncategorized";
    categoryMonth.set(key, (categoryMonth.get(key) ?? 0) + 1);
  }

  const anomalies: Array<{ message: string; category: string; amount: number }> = [];
  for (const t of weekTxs) {
    const cat = t.category?.name ?? "Uncategorized";
    const amount = convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates);
    const monthCount = categoryMonth.get(cat) ?? 0;
    if (amount > 500 && monthCount <= 2) {
      anomalies.push({
        message: `Large ${cat} expense this week`,
        category: cat,
        amount,
      });
    }
  }

  return anomalies.slice(0, 10);
}

export async function getCashFlowForecast(userId: string, days = 30) {
  const accounts = await prisma.financialAccount.findMany({ where: { userId, isActive: true } });
  const balance = accounts.reduce((s, a) => s + Number(a.balance), 0);
  const recurring = await prisma.recurringTemplate.findMany({ where: { userId, isActive: true } });
  const monthExpenses = await prisma.transaction.findMany({
    where: {
      userId,
      type: "EXPENSE",
      date: { gte: new Date(Date.now() - 30 * 86400000) },
      deletedAt: null,
    },
  });
  const avgDaily = monthExpenses.reduce((s, t) => s + Number(t.amount), 0) / 30;
  const recurringMonthly = recurring
    .filter((r) => r.type === "EXPENSE")
    .reduce((s, r) => s + Number(r.amount), 0);

  const projected = balance - avgDaily * days - (recurringMonthly / 30) * days;
  return {
    currentBalance: balance,
    avgDailySpend: Math.round(avgDaily * 100) / 100,
    projectedBalance: Math.round(projected * 100) / 100,
    days,
    runLowDate:
      avgDaily > 0
        ? new Date(Date.now() + (balance / avgDaily) * 86400000).toISOString().slice(0, 10)
        : null,
  };
}

export async function getFireMetrics(userId: string, userCurrency: string, rates: ExchangeRates) {
  const now = new Date();
  const { start, end } = getMonthRange(now.getMonth() + 1, now.getFullYear());
  const txs = await prisma.transaction.findMany({
    where: { userId, date: { gte: start, lte: end }, deletedAt: null },
    include: { account: true },
  });

  const income = txs
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates), 0);
  const expenses = txs
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates), 0);

  const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;
  const annualExpenses = expenses * 12;
  const accounts = await prisma.financialAccount.findMany({ where: { userId, isActive: true } });
  const portfolioValue = await getPortfolioValueInCurrency(userId, userCurrency, rates);
  const netWorth = accounts.reduce(
    (s, a) => s + convertToUserCurrency(Number(a.balance), a.currency, userCurrency, rates),
    0,
  ) + portfolioValue;
  const fireNumber = annualExpenses * 25;
  const yearsToFire = savingsRate > 0 && income > expenses ? Math.ceil((fireNumber - netWorth) / ((income - expenses) * 12)) : null;

  return { savingsRate, netWorth, fireNumber, yearsToFire, monthlySavings: income - expenses };
}

export async function getTaxSummary(userId: string, month: number, year: number, userCurrency: string, rates: ExchangeRates) {
  const { start, end } = getMonthRange(month, year);
  const txs = await prisma.transaction.findMany({
    where: {
      userId,
      type: "EXPENSE",
      date: { gte: start, lte: end },
      deletedAt: null,
      OR: [{ isTaxDeductible: true }, { category: { isTaxDeductible: true } }],
    },
    include: { category: true, account: true },
  });

  const total = txs.reduce(
    (s, t) => s + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates),
    0,
  );

  return {
    total,
    count: txs.length,
    disclaimer: "For informational purposes only. Consult a tax professional.",
    items: txs.map((t) => ({
      description: t.description,
      category: t.category?.name,
      amount: convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates),
    })),
  };
}

export async function getNetWorthTimeline(userId: string, userCurrency: string, rates: ExchangeRates, months = 6) {
  const accounts = await prisma.financialAccount.findMany({ where: { userId } });
  const debts = await prisma.debt.findMany({ where: { userId } });
  const portfolioValue = await getPortfolioValueInCurrency(userId, userCurrency, rates);
  const currentAssets =
    accounts.reduce(
      (s, a) => s + convertToUserCurrency(Number(a.balance), a.currency, userCurrency, rates),
      0,
    ) + portfolioValue;
  const currentLiabilities = debts.reduce((s, d) => s + Number(d.balance), 0);

  return {
    current: { assets: currentAssets, liabilities: currentLiabilities, netWorth: currentAssets - currentLiabilities },
    portfolioValue,
    note: "Assets include PSX portfolio market value and account cash.",
  };
}

export async function getYearInReview(userId: string, year: number, userCurrency: string, rates: ExchangeRates) {
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31, 23, 59, 59);
  const txs = await prisma.transaction.findMany({
    where: { userId, date: { gte: start, lte: end }, deletedAt: null },
    include: { category: true, account: true },
  });

  const income = txs
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates), 0);
  const expenses = txs
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates), 0);

  const topCategory = txs
    .filter((t) => t.type === "EXPENSE" && t.category)
    .reduce<Map<string, number>>((acc, t) => {
      const name = t.category!.name;
      acc.set(name, (acc.get(name) ?? 0) + convertToUserCurrency(Number(t.amount), t.account.currency, userCurrency, rates));
      return acc;
    }, new Map());

  const top = [...topCategory.entries()].sort((a, b) => b[1] - a[1])[0];

  return {
    year,
    income,
    expenses,
    net: income - expenses,
    transactionCount: txs.length,
    topCategory: top ? { name: top[0], amount: top[1] } : null,
  };
}

export { normalizeMerchant };
