import { z } from "zod";

const frequencySchema = z.enum(["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "YEARLY"]);

const scheduledTransferBaseSchema = z.object({
  fromAccountId: z.string().min(1),
  toAccountId: z.string().min(1),
  amount: z.number().positive("Amount must be greater than 0"),
  frequency: frequencySchema,
  nextRunDate: z.coerce.date(),
  isActive: z.boolean().optional(),
});

function validateTransferAccounts(
  data: { fromAccountId?: string; toAccountId?: string },
  ctx: z.RefinementCtx,
) {
  if (data.fromAccountId && data.toAccountId && data.fromAccountId === data.toAccountId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Cannot transfer to the same account",
      path: ["toAccountId"],
    });
  }
}

export const createScheduledTransferSchema = scheduledTransferBaseSchema.superRefine(
  (data, ctx) => validateTransferAccounts(data, ctx),
);

export const updateScheduledTransferSchema = z
  .object({
    fromAccountId: z.string().min(1).optional(),
    toAccountId: z.string().min(1).optional(),
    amount: z.number().positive("Amount must be greater than 0").optional(),
    frequency: frequencySchema.optional(),
    nextRunDate: z.coerce.date().optional(),
    isActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => validateTransferAccounts(data, ctx));

export type CreateScheduledTransferInput = z.infer<typeof createScheduledTransferSchema>;
export type UpdateScheduledTransferInput = z.infer<typeof updateScheduledTransferSchema>;
