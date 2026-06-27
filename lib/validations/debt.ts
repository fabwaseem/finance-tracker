import { z } from "zod";

export const createDebtSchema = z.object({
  name: z.string().min(1).max(100),
  balance: z.number().min(0),
  interestRate: z.number().min(0).max(100),
  minimumPayment: z.number().min(0),
  accountId: z.string().optional().nullable(),
});

export const updateDebtSchema = createDebtSchema.partial();

export type CreateDebtInput = z.infer<typeof createDebtSchema>;
export type UpdateDebtInput = z.infer<typeof updateDebtSchema>;
