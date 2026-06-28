import { prisma } from "@/lib/db/prisma";
import type { Transaction } from "@/app/generated/prisma/client";

function getAccountEffect(transaction: Transaction, accountId: string): number {
  const amount = Number(transaction.amount);

  if (transaction.accountId === accountId) {
    if (transaction.type === "INCOME") return amount;
    if (transaction.type === "EXPENSE") return -amount;
    if (transaction.type === "TRANSFER") return -amount;
  }

  if (transaction.toAccountId === accountId && transaction.type === "TRANSFER") {
    return amount;
  }

  return 0;
}

export async function getAccountBalanceHistory(
  accountId: string,
  userId: string,
  months = 6,
) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, userId },
  });

  if (!account) {
    throw new Error("Account not found");
  }

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
  const currentBalance = Number(account.balance);

  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      deletedAt: null,
      OR: [{ accountId }, { toAccountId: accountId }],
      date: { gte: startDate },
    },
    orderBy: { date: "asc" },
  });

  const history: Array<{ month: string; balance: number }> = [];

  for (let i = months - 1; i >= 0; i--) {
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    const futureEffect = transactions
      .filter((t) => new Date(t.date) > endOfMonth)
      .reduce((sum, t) => sum + getAccountEffect(t, accountId), 0);

    history.push({
      month: endOfMonth.toLocaleString("en-US", { month: "short" }),
      balance: currentBalance - futureEffect,
    });
  }

  return history;
}
