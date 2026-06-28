import { prisma } from "@/lib/db/prisma";
import { getMonthRange } from "@/lib/utils/format";
import { convertToUserCurrency } from "@/lib/utils/currency-conversion";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import { getBudgetsWithProgress } from "@/lib/services/budgets";
import { getUpcomingRecurring } from "@/lib/services/recurring";
import {
  enrichAccountsWithPortfolio,
  getPortfolioSummary,
  getPortfolioValueInCurrency,
} from "@/lib/services/portfolio";

function convert(
  amount: number,
  fromCurrency: string,
  userCurrency: string,
  rates: ExchangeRates,
) {
  return convertToUserCurrency(amount, fromCurrency, userCurrency, rates);
}

export async function getDashboardStats(
  userId: string,
  month: number,
  year: number,
  userCurrency: string,
  rates: ExchangeRates,
) {
  const { start, end } = getMonthRange(month, year);

  const [
    accounts,
    monthTransactions,
    recentTransactions,
    budgetsWithSpent,
    upcomingRecurring,
  ] = await Promise.all([
    prisma.financialAccount.findMany({
      where: { userId, isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        deletedAt: null,
        date: { gte: start, lte: end },
      },
      include: { category: true, account: true },
    }),
    prisma.transaction.findMany({
      where: { userId, deletedAt: null },
      include: { category: true, account: true, toAccount: true },
      orderBy: { date: "desc" },
      take: 8,
    }),
    getBudgetsWithProgress(userId, month, year, userCurrency, rates),
    getUpcomingRecurring(userId),
  ]);

  const enrichedAccounts = await enrichAccountsWithPortfolio(accounts, userId);
  const [portfolioSummary, portfolioValueInUserCurrency] = await Promise.all([
    getPortfolioSummary(userId),
    getPortfolioValueInCurrency(userId, userCurrency, rates),
  ]);

  const cashTotal = enrichedAccounts.reduce(
    (sum, account) =>
      sum +
      convert(Number(account.balance), account.currency, userCurrency, rates),
    0,
  );

  const totalBalance = cashTotal;
  const totalWealth = cashTotal + portfolioValueInUserCurrency;

  const income = monthTransactions
    .filter((t) => t.type === "INCOME")
    .reduce(
      (sum, t) =>
        sum +
        convert(Number(t.amount), t.account.currency, userCurrency, rates),
      0,
    );

  const expenses = monthTransactions
    .filter((t) => t.type === "EXPENSE")
    .reduce(
      (sum, t) =>
        sum +
        convert(Number(t.amount), t.account.currency, userCurrency, rates),
      0,
    );

  const netCashFlow = income - expenses;

  const categoryBreakdown = monthTransactions
    .filter((t) => t.type === "EXPENSE" && t.category)
    .reduce<Record<string, { name: string; color: string; amount: number }>>(
      (acc, t) => {
        const key = t.categoryId!;
        if (!acc[key]) {
          acc[key] = {
            name: t.category!.name,
            color: t.category!.color,
            amount: 0,
          };
        }
        acc[key].amount += convert(
          Number(t.amount),
          t.account.currency,
          userCurrency,
          rates,
        );
        return acc;
      },
      {},
    );

  return {
    totalBalance,
    cashTotal,
    totalWealth,
    portfolio: {
      ...portfolioSummary,
      valueInUserCurrency: portfolioValueInUserCurrency,
      history: [],
    },
    income,
    expenses,
    netCashFlow,
    accounts: enrichedAccounts,
    recentTransactions,
    categoryBreakdown: Object.values(categoryBreakdown).sort(
      (a, b) => b.amount - a.amount,
    ),
    budgets: budgetsWithSpent,
    upcomingRecurring,
  };
}

export async function getMonthlyTrends(
  userId: string,
  userCurrency: string,
  rates: ExchangeRates,
  months = 6,
) {
  const now = new Date();
  const trends = [];

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const { start, end } = getMonthRange(month, year);

    const transactions = await prisma.transaction.findMany({
      where: { userId, deletedAt: null, date: { gte: start, lte: end } },
      include: { account: true },
    });

    const income = transactions
      .filter((t) => t.type === "INCOME")
      .reduce(
        (sum, t) =>
          sum +
          convert(Number(t.amount), t.account.currency, userCurrency, rates),
        0,
      );
    const expenses = transactions
      .filter((t) => t.type === "EXPENSE")
      .reduce(
        (sum, t) =>
          sum +
          convert(Number(t.amount), t.account.currency, userCurrency, rates),
        0,
      );

    trends.push({
      month: date.toLocaleString("en-US", { month: "short" }),
      income,
      expenses,
      net: income - expenses,
    });
  }

  return trends;
}

export async function getCategoryReport(
  userId: string,
  month: number,
  year: number,
  userCurrency: string,
  rates: ExchangeRates,
  type: "INCOME" | "EXPENSE" = "EXPENSE",
) {
  const { start, end } = getMonthRange(month, year);

  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      deletedAt: null,
      type,
      date: { gte: start, lte: end },
      categoryId: { not: null },
    },
    include: { category: true, account: true },
  });

  const grouped = transactions.reduce<
    Record<
      string,
      { name: string; color: string; amount: number; count: number }
    >
  >((acc, t) => {
    const key = t.categoryId!;
    if (!acc[key]) {
      acc[key] = {
        name: t.category!.name,
        color: t.category!.color,
        amount: 0,
        count: 0,
      };
    }
    acc[key].amount += convert(
      Number(t.amount),
      t.account.currency,
      userCurrency,
      rates,
    );
    acc[key].count += 1;
    return acc;
  }, {});

  const total = Object.values(grouped).reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  return Object.values(grouped)
    .map((item) => ({
      ...item,
      percentage: total > 0 ? Math.round((item.amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}
