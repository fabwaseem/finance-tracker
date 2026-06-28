import { prisma } from "@/lib/db/prisma";
import { getMonthRange } from "@/lib/utils/format";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import {
  RECURRING_BUDGET_MONTH,
  RECURRING_BUDGET_YEAR,
  OVERALL_BUDGET_SCOPE,
  isOverallCategorySelection,
} from "@/lib/utils/budget";
import {
  computeBudgetLimit,
  computePercentUsed,
  sumExpensesForBudget,
} from "@/lib/utils/budget-progress";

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
    OR: [{ isRecurring: true }, { isRecurring: false, month, year }],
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

  const [budgets, monthTransactions, prevMonth, prevYear] = await Promise.all([
    prisma.budget.findMany({
      where: getBudgetsForPeriodWhere(userId, month, year),
      include: { category: true },
      orderBy: [{ isOverall: "desc" }, { isRecurring: "desc" }, { name: "asc" }],
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        type: "EXPENSE",
        date: { gte: start, lte: end },
        deletedAt: null,
      },
      include: { account: true },
    }),
    Promise.resolve(month === 1 ? 12 : month - 1),
    Promise.resolve(month === 1 ? year - 1 : year),
  ]);

  const expenseRows = monthTransactions.map((t) => ({
    categoryId: t.categoryId,
    amount: Number(t.amount),
    accountCurrency: t.account.currency,
  }));

  let prevExpenseRows = expenseRows;
  if (budgets.some((b) => b.rolloverEnabled && !b.isRecurring)) {
    const { start: ps, end: pe } = getMonthRange(prevMonth, prevYear);
    const prevTxs = await prisma.transaction.findMany({
      where: {
        userId,
        type: "EXPENSE",
        date: { gte: ps, lte: pe },
        deletedAt: null,
      },
      include: { account: true },
    });
    prevExpenseRows = prevTxs.map((t) => ({
      categoryId: t.categoryId,
      amount: Number(t.amount),
      accountCurrency: t.account.currency,
    }));
  }

  return Promise.all(
    budgets.map(async (budget) => {
      const spentAmount = sumExpensesForBudget(
        expenseRows,
        userCurrency,
        rates,
        budget.categoryId,
        budget.isOverall,
      );

      let rolloverBonus = Number(budget.rolledOverAmount);
      if (budget.rolloverEnabled && !budget.isRecurring && rolloverBonus === 0) {
        const prevBudget = await prisma.budget.findFirst({
          where: {
            userId,
            scopeKey: budget.scopeKey,
            isRecurring: false,
            month: prevMonth,
            year: prevYear,
          },
        });
        if (prevBudget) {
          const prevSpent = sumExpensesForBudget(
            prevExpenseRows,
            userCurrency,
            rates,
            prevBudget.categoryId,
            prevBudget.isOverall,
          );
          rolloverBonus = Math.max(0, Number(prevBudget.amount) - prevSpent);
        }
      }

      const limit = computeBudgetLimit(
        Number(budget.amount),
        budget.rolloverEnabled,
        rolloverBonus,
      );

      return {
        ...budget,
        spent: spentAmount,
        remaining: limit - spentAmount,
        percentUsed: computePercentUsed(spentAmount, limit),
        effectiveLimit: limit,
        rolloverBonus,
      };
    }),
  );
}
