import { prisma } from "@/lib/db/prisma";
import { getMonthRange } from "@/lib/utils/format";
import { convertToUserCurrency } from "@/lib/utils/currency-conversion";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import {
  RECURRING_BUDGET_MONTH,
  RECURRING_BUDGET_YEAR,
  OVERALL_BUDGET_SCOPE,
  isOverallCategorySelection,
} from "@/lib/utils/budget";

export {
  RECURRING_BUDGET_MONTH,
  RECURRING_BUDGET_YEAR,
  OVERALL_BUDGET_SCOPE,
  OVERALL_BUDGET_CATEGORY,
  isOverallCategorySelection,
  toFormCategoryId,
  getBudgetCategoryLabel,
} from "@/lib/utils/budget";

export function getBudgetsForPeriodWhere(userId: string, month: number, year: number) {
  return {
    userId,
    OR: [
      { isRecurring: true },
      { isRecurring: false, month, year },
    ],
  };
}

export function normalizeBudgetData(data: {
  name: string;
  amount: number;
  categoryId: string;
  alertAt: number;
  isRecurring: boolean;
  month?: number;
  year?: number;
  rolloverEnabled?: boolean;
}) {
  const isOverall = isOverallCategorySelection(data.categoryId);

  return {
    name: data.name,
    amount: data.amount,
    alertAt: data.alertAt,
    isRecurring: data.isRecurring,
    isOverall,
    scopeKey: isOverall ? OVERALL_BUDGET_SCOPE : data.categoryId,
    categoryId: isOverall ? null : data.categoryId,
    month: data.isRecurring ? RECURRING_BUDGET_MONTH : data.month!,
    year: data.isRecurring ? RECURRING_BUDGET_YEAR : data.year!,
    rolloverEnabled: data.rolloverEnabled ?? false,
  };
}

export function getBudgetUniqueWhere(
  userId: string,
  scopeKey: string,
  isRecurring: boolean,
  month: number,
  year: number,
) {
  return {
    userId,
    scopeKey,
    isRecurring,
    month: isRecurring ? RECURRING_BUDGET_MONTH : month,
    year: isRecurring ? RECURRING_BUDGET_YEAR : year,
  };
}

export async function getBudgetsWithProgress(
  userId: string,
  month: number,
  year: number,
  userCurrency: string,
  rates: ExchangeRates,
) {
  const { start, end } = getMonthRange(month, year);

  const budgets = await prisma.budget.findMany({
    where: getBudgetsForPeriodWhere(userId, month, year),
    include: { category: true },
    orderBy: [{ isOverall: "desc" }, { isRecurring: "desc" }, { name: "asc" }],
  });

  return Promise.all(
    budgets.map(async (budget) => {
      const spentTransactions = await prisma.transaction.findMany({
        where: {
          userId,
          type: "EXPENSE",
          date: { gte: start, lte: end },
          ...(budget.isOverall ? {} : { categoryId: budget.categoryId }),
        },
        include: { account: true },
      });

      const spentAmount = spentTransactions.reduce(
        (sum, t) =>
          sum +
          convertToUserCurrency(
            Number(t.amount),
            t.account.currency,
            userCurrency,
            rates,
          ),
        0,
      );
      const limit = Number(budget.amount);

      return {
        ...budget,
        spent: spentAmount,
        remaining: limit - spentAmount,
        percentUsed: limit > 0 ? Math.round((spentAmount / limit) * 100) : 0,
      };
    }),
  );
}
