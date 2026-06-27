import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@/app/generated/prisma/client";
import { getBudgetsWithProgress } from "@/lib/services/budgets";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";

export type CreateNotificationInput = {
  type: string;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
};

export async function createNotification(
  userId: string,
  input: CreateNotificationInput,
) {
  return prisma.notification.create({
    data: {
      userId,
      type: input.type,
      title: input.title,
      message: input.message,
      metadata: input.metadata ?? undefined,
    },
  });
}

export async function listNotifications(userId: string, limit = 20) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function markRead(userId: string, ids?: string[]) {
  if (ids && ids.length > 0) {
    await prisma.notification.updateMany({
      where: { userId, id: { in: ids } },
      data: { read: true },
    });
  } else {
    await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }

  return { success: true };
}

export async function getUnreadCount(userId: string) {
  return prisma.notification.count({
    where: { userId, read: false },
  });
}

export async function checkBudgetAlerts(
  userId: string,
  month: number,
  year: number,
  userCurrency: string,
  rates: ExchangeRates,
) {
  const budgets = await getBudgetsWithProgress(
    userId,
    month,
    year,
    userCurrency,
    rates,
  );

  for (const budget of budgets) {
    const percentUsed = budget.percentUsed ?? 0;
    if (percentUsed < budget.alertAt) continue;

    const existing = await prisma.notification.findFirst({
      where: {
        userId,
        type: "BUDGET_ALERT",
        metadata: {
          path: ["budgetId"],
          equals: budget.id,
        },
        createdAt: {
          gte: new Date(year, month - 1, 1),
          lt: new Date(year, month, 1),
        },
      },
    });

    if (existing) continue;

    const categoryLabel = budget.category?.name ?? budget.name;
    await createNotification(userId, {
      type: "BUDGET_ALERT",
      title: "Budget alert",
      message: `${categoryLabel} budget is at ${percentUsed}% (threshold: ${budget.alertAt}%)`,
      metadata: {
        budgetId: budget.id,
        month,
        year,
        percentUsed,
        alertAt: budget.alertAt,
      },
    });
  }
}
