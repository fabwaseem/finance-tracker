import { z } from "zod";

export const aiActionSchema = z.enum([
  "parse-transaction",
  "parse-sms",
  "parse-receipt",
  "suggest-category",
  "detect-duplicates",
  "chat",
  "weekly-summary",
  "budget-coach",
  "narrative-report",
  "goal-plan",
  "tax-prep",
  "what-if",
  "detect-bills",
  "anomalies",
  "savings-tips",
  "cash-flow-forecast",
]);

export const aiRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("parse-transaction"),
    text: z.string().min(1).max(2000),
  }),
  z.object({
    action: z.literal("parse-sms"),
    text: z.string().min(1).max(2000),
  }),
  z.object({
    action: z.literal("parse-receipt"),
    image: z.string().min(1),
    mimeType: z.string().optional(),
  }),
  z.object({
    action: z.literal("suggest-category"),
    description: z.string().min(1).max(200),
    type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]).optional(),
  }),
  z.object({
    action: z.literal("detect-duplicates"),
    transaction: z.object({
      type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
      amount: z.number().positive(),
      description: z.string().optional().nullable(),
      date: z.string(),
      accountId: z.string(),
      categoryId: z.string().optional().nullable(),
    }),
  }),
  z.object({
    action: z.literal("chat"),
    message: z.string().min(1).max(2000),
  }),
  z.object({
    action: z.literal("weekly-summary"),
  }),
  z.object({
    action: z.literal("budget-coach"),
    month: z.number().int().min(1).max(12).optional(),
    year: z.number().int().min(2000).max(2100).optional(),
  }),
  z.object({
    action: z.literal("narrative-report"),
    month: z.number().int().min(1).max(12).optional(),
    year: z.number().int().min(2000).max(2100).optional(),
  }),
  z.object({
    action: z.literal("goal-plan"),
    goal: z.object({
      name: z.string().min(1),
      targetAmount: z.number().positive(),
      deadline: z.string().optional(),
    }),
  }),
  z.object({
    action: z.literal("tax-prep"),
    year: z.number().int().min(2000).max(2100).optional(),
  }),
  z.object({
    action: z.literal("what-if"),
    scenario: z.string().min(1).max(2000),
  }),
  z.object({
    action: z.literal("detect-bills"),
  }),
  z.object({
    action: z.literal("anomalies"),
  }),
  z.object({
    action: z.literal("savings-tips"),
  }),
  z.object({
    action: z.literal("cash-flow-forecast"),
  }),
]);

export type AiRequest = z.infer<typeof aiRequestSchema>;

export const updatePreferencesSchema = z.object({
  aiEnabled: z.boolean(),
});

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
