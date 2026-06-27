import { z } from "zod";
import { transactionTypeSchema } from "./transaction";

export const createCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(50),
  type: transactionTypeSchema,
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon: z.string().min(1).max(50),
  parentId: z.string().optional().nullable(),
  isTaxDeductible: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
