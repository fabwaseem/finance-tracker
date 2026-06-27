import { z } from "zod";

export const createReconciliationSchema = z.object({
  accountId: z.string().min(1),
  statementBalance: z.number(),
  trackedBalance: z.number(),
  notes: z.string().max(1000).optional(),
  reconciledAt: z.coerce.date().optional(),
});

export type CreateReconciliationInput = z.infer<typeof createReconciliationSchema>;
