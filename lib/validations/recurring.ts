import { z } from "zod";
import { transactionTypeSchema } from "./transaction";

export const recurrenceFrequencySchema = z.enum([
  "DAILY",
  "WEEKLY",
  "BIWEEKLY",
  "MONTHLY",
  "YEARLY",
]);

export const createRecurringSchema = z.object({
  type: transactionTypeSchema.refine((t) => t !== "TRANSFER", {
    message: "Recurring transfers are not supported yet",
  }),
  amount: z.coerce.number().positive(),
  description: z.string().max(200).optional(),
  frequency: recurrenceFrequencySchema,
  nextDueDate: z.coerce.date(),
  accountId: z.string().min(1),
  categoryId: z.string().optional().nullable(),
});

export type CreateRecurringInput = z.infer<typeof createRecurringSchema>;
