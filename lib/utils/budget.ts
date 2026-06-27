export const RECURRING_BUDGET_MONTH = 0;
export const RECURRING_BUDGET_YEAR = 0;
export const OVERALL_BUDGET_SCOPE = "overall";
export const OVERALL_BUDGET_CATEGORY = "__all__";

export function isOverallCategorySelection(categoryId: string) {
  return categoryId === OVERALL_BUDGET_CATEGORY;
}

export function toFormCategoryId(budget: { isOverall: boolean; categoryId: string | null }) {
  return budget.isOverall ? OVERALL_BUDGET_CATEGORY : budget.categoryId ?? "";
}

export function getBudgetCategoryLabel(budget: {
  isOverall: boolean;
  category?: { name: string } | null;
}) {
  return budget.isOverall ? "All" : budget.category?.name ?? "—";
}
