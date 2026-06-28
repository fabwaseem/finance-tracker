import type { ExchangeRates } from "@/lib/utils/currency-conversion";
import { convertToUserCurrency } from "@/lib/utils/currency-conversion";

type ExpenseRow = {
  categoryId: string | null;
  amount: number;
  accountCurrency: string;
};

export function sumExpensesForBudget(
  expenses: ExpenseRow[],
  userCurrency: string,
  rates: ExchangeRates,
  categoryId: string | null,
  isOverall: boolean,
): number {
  return expenses.reduce((sum, row) => {
    if (!isOverall && row.categoryId !== categoryId) return sum;
    return sum + convertToUserCurrency(row.amount, row.accountCurrency, userCurrency, rates);
  }, 0);
}

export function computeBudgetLimit(baseAmount: number, rolloverEnabled: boolean, rolledOverAmount: number) {
  return baseAmount + (rolloverEnabled ? rolledOverAmount : 0);
}

export function computePercentUsed(spent: number, limit: number) {
  return limit > 0 ? Math.round((spent / limit) * 100) : 0;
}
