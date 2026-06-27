import { z } from "zod";

const budgetBaseSchema = z.object({
  name: z.string().min(1).max(100),
  amount: z.number().positive("Budget amount must be greater than 0"),
  isRecurring: z.boolean(),
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).max(2100).optional(),
  categoryId: z.string().min(1),
  alertAt: z.number().int().min(1).max(100),
  rolloverEnabled: z.boolean().optional(),
});

function validateBudgetPeriod(
  data: z.infer<typeof budgetBaseSchema>,
  ctx: z.RefinementCtx,
) {
  if (data.isRecurring) return;

  if (!data.month) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Month is required for one-time budgets",
      path: ["month"],
    });
  }

  if (!data.year) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Year is required for one-time budgets",
      path: ["year"],
    });
  }
}

export const createBudgetSchema = budgetBaseSchema.superRefine(validateBudgetPeriod);

export const updateBudgetSchema = budgetBaseSchema.partial().superRefine((data, ctx) => {
  if (data.isRecurring === false || data.month !== undefined || data.year !== undefined) {
    validateBudgetPeriod(
      {
        name: data.name ?? "",
        amount: data.amount ?? 1,
        isRecurring: data.isRecurring ?? false,
        month: data.month,
        year: data.year,
        categoryId: data.categoryId ?? "",
        alertAt: data.alertAt ?? 80,
      },
      ctx,
    );
  }
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
