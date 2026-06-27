import { prisma } from "@/lib/db/prisma";
import type { CreateDebtInput } from "@/lib/validations/debt";

async function assertAccountOwnership(userId: string, accountId: string | null | undefined) {
  if (!accountId) return;
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, userId, deletedAt: null },
  });
  if (!account) throw new Error("Account not found");
}

export async function listDebts(userId: string) {
  return prisma.debt.findMany({
    where: { userId },
    include: { account: true },
    orderBy: { balance: "desc" },
  });
}

export async function createDebt(userId: string, input: CreateDebtInput) {
  await assertAccountOwnership(userId, input.accountId);

  return prisma.debt.create({
    data: {
      userId,
      name: input.name,
      balance: input.balance,
      interestRate: input.interestRate,
      minimumPayment: input.minimumPayment,
      accountId: input.accountId ?? null,
    },
    include: { account: true },
  });
}

export async function updateDebt(
  userId: string,
  id: string,
  input: Partial<CreateDebtInput>,
) {
  const existing = await prisma.debt.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Debt not found");

  if (input.accountId !== undefined) {
    await assertAccountOwnership(userId, input.accountId);
  }

  return prisma.debt.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.balance !== undefined ? { balance: input.balance } : {}),
      ...(input.interestRate !== undefined ? { interestRate: input.interestRate } : {}),
      ...(input.minimumPayment !== undefined ? { minimumPayment: input.minimumPayment } : {}),
      ...(input.accountId !== undefined ? { accountId: input.accountId } : {}),
    },
    include: { account: true },
  });
}

export async function deleteDebt(userId: string, id: string) {
  const existing = await prisma.debt.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Debt not found");
  return prisma.debt.delete({ where: { id } });
}
