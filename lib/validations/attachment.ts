import { z } from "zod";

export const createAttachmentSchema = z.object({
  transactionId: z.string().min(1),
  filename: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  dataUrl: z.string().min(1).optional(),
  path: z.string().min(1).optional(),
}).superRefine((data, ctx) => {
  if (!data.dataUrl && !data.path) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Either dataUrl or path is required",
      path: ["dataUrl"],
    });
  }
});

export type CreateAttachmentInput = z.infer<typeof createAttachmentSchema>;
