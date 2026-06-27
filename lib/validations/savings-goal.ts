import { z } from "zod";

const optionalDateSchema = z.preprocess(
  (val) => {
    if (val === null || val === undefined || val === "") return null;
    if (val instanceof Date) return val;
    if (typeof val === "string" || typeof val === "number") return new Date(val);
    return val;
  },
  z.date().nullable().optional(),
);

export const createSavingsGoalSchema = z.object({
  name: z.string().min(1).max(100),
  targetAmount: z.number().positive("Target amount must be greater than 0"),
  currentAmount: z.number().min(0).optional(),
  deadline: optionalDateSchema,
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accountId: z.string().optional().nullable(),
});

export const updateSavingsGoalSchema = createSavingsGoalSchema.partial();

export type CreateSavingsGoalInput = z.infer<typeof createSavingsGoalSchema>;
export type UpdateSavingsGoalInput = z.infer<typeof updateSavingsGoalSchema>;
