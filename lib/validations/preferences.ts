import { z } from "zod";

export const updatePreferencesSchema = z.object({
  aiEnabled: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
  weeklyDigestEnabled: z.boolean().optional(),
  locale: z.enum(["en", "ur"]).optional(),
  dashboardWidgets: z.array(z.string()).optional(),
});

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
