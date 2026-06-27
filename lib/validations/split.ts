import { z } from "zod";

export const splitItemSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.number().positive("Split amount must be greater than 0"),
});

export const createSplitsSchema = z.object({
  splits: z.array(splitItemSchema).min(1, "At least one split is required"),
});

export type SplitItemInput = z.infer<typeof splitItemSchema>;
export type CreateSplitsInput = z.infer<typeof createSplitsSchema>;
