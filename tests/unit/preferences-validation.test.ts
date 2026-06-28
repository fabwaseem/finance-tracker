import { describe, it, expect } from "vitest";
import { updatePreferencesSchema } from "@/lib/validations/preferences";

describe("preferences validation", () => {
  it("accepts partial updates", () => {
    expect(updatePreferencesSchema.safeParse({ aiEnabled: false }).success).toBe(true);
    expect(updatePreferencesSchema.safeParse({ onboardingCompleted: true }).success).toBe(true);
  });

  it("rejects invalid locale", () => {
    expect(updatePreferencesSchema.safeParse({ locale: "fr" }).success).toBe(false);
  });
});
