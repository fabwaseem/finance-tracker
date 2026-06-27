import { prisma } from "@/lib/db/prisma";
import { createTransaction } from "@/lib/services/transactions";
import { advanceDueDate } from "@/lib/utils/recurring";
import type { CreateScheduledTransferInput } from "@/lib/validations/scheduled-transfer";

async function assertAccountOwnership(userId: string, accountId: string) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, userId, deletedAt: null },
  });
  if (!account) throw new Error("Account not found");
  return account;
}

export async function listScheduledTransfers(userId: string) {
  return prisma.scheduledTransfer.findMany({
    where: { userId },
    include: { fromAccount: true, toAccount: true },
    orderBy: { nextRunDate: "asc" },
  });
}

export async function createScheduledTransfer(
  userId: string,
  input: CreateScheduledTransferInput,
) {
  await assertAccountOwnership(userId, input.fromAccountId);
  await assertAccountOwnership(userId, input.toAccountId);

  if (input.fromAccountId === input.toAccountId) {
    throw new Error("Cannot transfer to the same account");
  }

  return prisma.scheduledTransfer.create({
    data: {
      userId,
      fromAccountId: input.fromAccountId,
      toAccountId: input.toAccountId,
      amount: input.amount,
      frequency: input.frequency,
      nextRunDate: input.nextRunDate,
      isActive: input.isActive ?? true,
    },
    include: { fromAccount: true, toAccount: true },
  });
}

export async function updateScheduledTransfer(
  userId: string,
  id: string,
  input: Partial<CreateScheduledTransferInput> & { isActive?: boolean },
) {
  const existing = await prisma.scheduledTransfer.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Scheduled transfer not found");

  const fromAccountId = input.fromAccountId ?? existing.fromAccountId;
  const toAccountId = input.toAccountId ?? existing.toAccountId;

  await assertAccountOwnership(userId, fromAccountId);
  await assertAccountOwnership(userId, toAccountId);

  if (fromAccountId === toAccountId) {
    throw new Error("Cannot transfer to the same account");
  }

  return prisma.scheduledTransfer.update({
    where: { id },
    data: {
      ...(input.fromAccountId !== undefined ? { fromAccountId: input.fromAccountId } : {}),
      ...(input.toAccountId !== undefined ? { toAccountId: input.toAccountId } : {}),
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
      ...(input.nextRunDate !== undefined ? { nextRunDate: input.nextRunDate } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: { fromAccount: true, toAccount: true },
  });
}

export async function deleteScheduledTransfer(userId: string, id: string) {
  const existing = await prisma.scheduledTransfer.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Scheduled transfer not found");
  return prisma.scheduledTransfer.delete({ where: { id } });
}

export async function processDueScheduledTransfers(userId?: string) {
  const now = new Date();
  const due = await prisma.scheduledTransfer.findMany({
    where: {
      isActive: true,
      nextRunDate: { lte: now },
      ...(userId ? { userId } : {}),
    },
    include: { fromAccount: true, toAccount: true },
  });

  let created = 0;

  for (const transfer of due) {
    await createTransaction(transfer.userId, {
      type: "TRANSFER",
      amount: Number(transfer.amount),
      description: `Scheduled transfer: ${transfer.fromAccount.name} → ${transfer.toAccount.name}`,
      date: transfer.nextRunDate,
      accountId: transfer.fromAccountId,
      toAccountId: transfer.toAccountId,
    });

    await prisma.scheduledTransfer.update({
      where: { id: transfer.id },
      data: { nextRunDate: advanceDueDate(transfer.nextRunDate, transfer.frequency) },
    });

    created++;
  }

  return { processed: due.length, created };
}
