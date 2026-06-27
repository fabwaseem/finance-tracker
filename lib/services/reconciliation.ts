import { prisma } from "@/lib/db/prisma";
import type { CreateReconciliationInput } from "@/lib/validations/reconciliation";

export async function listReconciliations(userId: string, accountId?: string) {
  return prisma.accountReconciliation.findMany({
    where: {
      account: { userId },
      ...(accountId ? { accountId } : {}),
    },
    include: { account: true },
    orderBy: { reconciledAt: "desc" },
  });
}

export async function createReconciliation(
  userId: string,
  input: CreateReconciliationInput,
) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: input.accountId, userId, deletedAt: null },
  });
  if (!account) throw new Error("Account not found");

  return prisma.accountReconciliation.create({
    data: {
      accountId: input.accountId,
      statementBalance: input.statementBalance,
      trackedBalance: input.trackedBalance,
      notes: input.notes ?? null,
      reconciledAt: input.reconciledAt ?? new Date(),
    },
    include: { account: true },
  });
}

export async function deleteReconciliation(userId: string, id: string) {
  const existing = await prisma.accountReconciliation.findFirst({
    where: { id, account: { userId } },
  });
  if (!existing) throw new Error("Reconciliation not found");
  return prisma.accountReconciliation.delete({ where: { id } });
}
