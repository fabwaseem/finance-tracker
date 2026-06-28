import { z } from "zod";

export const createOpeningPositionSchema = z.object({
  symbol: z.string().min(1).max(20),
  shares: z.number().positive("Shares must be greater than 0"),
  avgCost: z.number().positive("Average cost must be greater than 0"),
  accountId: z.string().min(1, "Investment account is required"),
  date: z.date().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const createStockTransactionSchema = z.object({
  type: z.enum(["BUY", "SELL"]),
  symbol: z.string().min(1).max(20),
  accountId: z.string().min(1, "Investment account is required"),
  shares: z.number().positive("Shares must be greater than 0"),
  pricePerShare: z.number().positive("Price per share must be greater than 0"),
  fees: z.number().min(0),
  date: z.date().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const updatePortfolioHoldingNotesSchema = z.object({
  id: z.string().min(1),
  notes: z.string().max(500).nullable(),
});

export type CreateOpeningPositionInput = z.infer<typeof createOpeningPositionSchema>;
export type CreateStockTransactionInput = z.infer<typeof createStockTransactionSchema>;
export type UpdatePortfolioHoldingNotesInput = z.infer<typeof updatePortfolioHoldingNotesSchema>;
