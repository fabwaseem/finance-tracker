import { prisma } from "@/lib/db/prisma";
import type { UpdatePreferencesInput } from "@/lib/validations/preferences";

export async function getUserPreferences(userId: string) {
  return prisma.userPreferences.upsert({
    where: { userId },
    create: { userId, aiEnabled: true },
    update: {},
  });
}

export async function updateUserPreferences(userId: string, data: UpdatePreferencesInput) {
  return prisma.userPreferences.upsert({
    where: { userId },
    create: { userId, aiEnabled: data.aiEnabled ?? true, ...data },
    update: data,
  });
}

export async function isAiEnabled(userId: string): Promise<boolean> {
  const prefs = await getUserPreferences(userId);
  return prefs.aiEnabled;
}

export async function isOnboardingCompleted(userId: string): Promise<boolean> {
  const prefs = await getUserPreferences(userId);
  return prefs.onboardingCompleted;
}
