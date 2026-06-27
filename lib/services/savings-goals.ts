import { prisma } from "@/lib/db/prisma";
import type { CreateSavingsGoalInput } from "@/lib/validations/savings-goal";

async function assertAccountOwnership(userId: string, accountId: string | null | undefined) {
  if (!accountId) return;
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, userId, deletedAt: null },
  });
  if (!account) throw new Error("Account not found");
}

export async function listSavingsGoals(userId: string) {
  return prisma.savingsGoal.findMany({
    where: { userId },
    include: { account: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createSavingsGoal(userId: string, input: CreateSavingsGoalInput) {
  await assertAccountOwnership(userId, input.accountId);

  return prisma.savingsGoal.create({
    data: {
      userId,
      name: input.name,
      targetAmount: input.targetAmount,
      currentAmount: input.currentAmount ?? 0,
      deadline: input.deadline ?? null,
      color: input.color ?? "#40c057",
      accountId: input.accountId ?? null,
    },
    include: { account: true },
  });
}

export async function updateSavingsGoal(
  userId: string,
  id: string,
  input: Partial<CreateSavingsGoalInput>,
) {
  const existing = await prisma.savingsGoal.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Savings goal not found");

  if (input.accountId !== undefined) {
    await assertAccountOwnership(userId, input.accountId);
  }

  return prisma.savingsGoal.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.targetAmount !== undefined ? { targetAmount: input.targetAmount } : {}),
      ...(input.currentAmount !== undefined ? { currentAmount: input.currentAmount } : {}),
      ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.accountId !== undefined ? { accountId: input.accountId } : {}),
    },
    include: { account: true },
  });
}

export async function deleteSavingsGoal(userId: string, id: string) {
  const existing = await prisma.savingsGoal.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Savings goal not found");
  return prisma.savingsGoal.delete({ where: { id } });
}
