import { describe, it, expect } from "vitest";
import {
  computeBudgetLimit,
  computePercentUsed,
  sumExpensesForBudget,
} from "@/lib/utils/budget-progress";

describe("budget-progress", () => {
  const rates = { USD: 1, EUR: 0.9, PKR: 280 };

  it("sums expenses for category budget", () => {
    const expenses = [
      { categoryId: "food", amount: 50, accountCurrency: "USD" },
      { categoryId: "rent", amount: 100, accountCurrency: "USD" },
    ];
    expect(sumExpensesForBudget(expenses, "USD", rates, "food", false)).toBe(50);
  });

  it("sums all expenses for overall budget", () => {
    const expenses = [
      { categoryId: "food", amount: 50, accountCurrency: "USD" },
      { categoryId: "rent", amount: 100, accountCurrency: "USD" },
    ];
    expect(sumExpensesForBudget(expenses, "USD", rates, null, true)).toBe(150);
  });

  it("applies rollover to limit", () => {
    expect(computeBudgetLimit(1000, true, 200)).toBe(1200);
    expect(computeBudgetLimit(1000, false, 200)).toBe(1000);
  });

  it("computes percent used", () => {
    expect(computePercentUsed(250, 1000)).toBe(25);
    expect(computePercentUsed(0, 0)).toBe(0);
  });
});
