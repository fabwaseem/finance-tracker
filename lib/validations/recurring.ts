import { z } from "zod";
import { transactionTypeSchema } from "./transaction";

export const recurrenceFrequencySchema = z.enum([
  "DAILY",
  "WEEKLY",
  "BIWEEKLY",
  "MONTHLY",
  "YEARLY",
]);

const recurringTypeSchema = transactionTypeSchema.refine((t) => t !== "TRANSFER", {
  message: "Recurring transfers are not supported yet",
});

export const createRecurringSchema = z.object({
  type: recurringTypeSchema,
  amount: z.coerce.number().positive(),
  description: z.string().max(200).optional(),
  frequency: recurrenceFrequencySchema,
  nextDueDate: z.coerce.date(),
  accountId: z.string().min(1),
  categoryId: z.string().optional().nullable(),
});

export const updateRecurringSchema = createRecurringSchema
  .extend({
    isActive: z.boolean().optional(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type CreateRecurringInput = z.infer<typeof createRecurringSchema>;
export type UpdateRecurringInput = z.infer<typeof updateRecurringSchema>;
