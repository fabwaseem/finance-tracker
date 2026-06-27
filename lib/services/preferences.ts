import { prisma } from "@/lib/db/prisma";

export async function getUserPreferences(userId: string) {
  return prisma.userPreferences.upsert({
    where: { userId },
    create: { userId, aiEnabled: true },
    update: {},
  });
}

export async function updateUserPreferences(
  userId: string,
  data: { aiEnabled: boolean },
) {
  return prisma.userPreferences.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

export async function isAiEnabled(userId: string): Promise<boolean> {
  const prefs = await getUserPreferences(userId);
  return prefs.aiEnabled;
}
