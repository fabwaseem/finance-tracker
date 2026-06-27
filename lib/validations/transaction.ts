import { z } from "zod";
import { splitItemSchema } from "./split";

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE", "TRANSFER"]);

const transactionBaseSchema = z.object({
  type: transactionTypeSchema,
  amount: z.number().positive("Amount must be greater than 0"),
  description: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
  merchant: z.string().max(200).optional(),
  date: z.date({ error: "Invalid date" }),
  accountId: z.string().min(1),
  categoryId: z.string().optional().nullable(),
  toAccountId: z.string().optional().nullable(),
  tags: z.array(z.string().max(30)).max(10).optional(),
  isRecurring: z.boolean().optional(),
  isTaxDeductible: z.boolean().optional(),
  splits: z.array(splitItemSchema).optional(),
});

function validateSplitRules(
  data: z.infer<typeof transactionBaseSchema>,
  ctx: z.RefinementCtx,
) {
  if (!data.splits?.length) return;

  if (data.type === "TRANSFER") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Splits are not supported for transfers",
      path: ["splits"],
    });
    return;
  }

  const splitTotal = data.splits.reduce((sum, s) => sum + s.amount, 0);
  if (Math.abs(splitTotal - data.amount) > 0.01) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Split amounts must equal the transaction amount",
      path: ["splits"],
    });
  }
}

function validateTransferRules(
  data: z.infer<typeof transactionBaseSchema>,
  ctx: z.RefinementCtx,
) {
  validateSplitRules(data, ctx);

  if (data.type === "TRANSFER" && !data.toAccountId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Destination account is required for transfers",
      path: ["toAccountId"],
    });
  }
  if (data.type === "TRANSFER" && data.toAccountId === data.accountId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Cannot transfer to the same account",
      path: ["toAccountId"],
    });
  }
  if (data.type !== "TRANSFER" && data.toAccountId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Destination account only applies to transfers",
      path: ["toAccountId"],
    });
  }
}

function toDateValue(val: unknown) {
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  return val;
}

const transactionFormDateSchema = z.preprocess(
  toDateValue,
  z.date({ error: "Invalid date" }).refine((date) => !Number.isNaN(date.getTime()), "Invalid date"),
);

export const createTransactionFormSchema = transactionBaseSchema
  .extend({ date: transactionFormDateSchema })
  .superRefine(validateTransferRules);

export const createTransactionSchema = transactionBaseSchema.superRefine(
  validateTransferRules,
);

export const updateTransactionSchema = transactionBaseSchema
  .partial()
  .superRefine((data, ctx) => {
    if (data.type || data.accountId || data.toAccountId) {
      validateTransferRules(
        {
          type: data.type ?? "EXPENSE",
          amount: data.amount ?? 1,
          date: data.date ?? new Date(),
          accountId: data.accountId ?? "",
          toAccountId: data.toAccountId,
          categoryId: data.categoryId,
          description: data.description,
          notes: data.notes,
          tags: data.tags,
          isRecurring: data.isRecurring,
        },
        ctx,
      );
    }
  });

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: transactionTypeSchema.optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  search: z.string().max(100).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  tag: z.string().max(30).optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionQueryInput = z.infer<typeof transactionQuerySchema>;

export function parseCreateTransactionInput(data: unknown) {
  return createTransactionSchema.safeParse(normalizeTransactionDate(data));
}

export function parseUpdateTransactionInput(data: unknown) {
  return updateTransactionSchema.safeParse(normalizeTransactionDate(data));
}

function normalizeTransactionDate(data: unknown) {
  if (typeof data !== "object" || data === null || !("date" in data)) {
    return data;
  }

  const { date, ...rest } = data as { date: unknown };
  if (date instanceof Date) return data;

  if (typeof date === "string" || typeof date === "number") {
    return { ...rest, date: new Date(date) };
  }

  return data;
}
