import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { SplitItemInput } from "@/lib/validations/split";

export async function validateSplits(
  userId: string,
  splits: SplitItemInput[],
  transactionAmount: number,
  transactionType: "INCOME" | "EXPENSE" | "TRANSFER",
) {
  if (transactionType === "TRANSFER") {
    throw new Error("Splits are not supported for transfers");
  }

  const splitTotal = splits.reduce((sum, s) => sum + s.amount, 0);
  if (Math.abs(splitTotal - transactionAmount) > 0.01) {
    throw new Error("Split amounts must equal the transaction amount");
  }

  for (const split of splits) {
    const category = await prisma.category.findFirst({
      where: { id: split.categoryId, userId },
    });
    if (!category) throw new Error("Category not found");
    if (category.type !== transactionType) {
      throw new Error("Category type does not match transaction type");
    }
  }
}

export async function createSplitsForTransaction(
  tx: Prisma.TransactionClient,
  transactionId: string,
  splits: SplitItemInput[],
) {
  if (!splits.length) return [];

  return Promise.all(
    splits.map((split) =>
      tx.transactionSplit.create({
        data: {
          transactionId,
          categoryId: split.categoryId,
          amount: split.amount,
        },
        include: { category: true },
      }),
    ),
  );
}

export async function replaceSplitsForTransaction(
  userId: string,
  transactionId: string,
  splits: SplitItemInput[],
  transactionAmount: number,
  transactionType: "INCOME" | "EXPENSE" | "TRANSFER",
) {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId, deletedAt: null },
  });
  if (!transaction) throw new Error("Transaction not found");

  await validateSplits(userId, splits, transactionAmount, transactionType);

  return prisma.$transaction(async (tx) => {
    await tx.transactionSplit.deleteMany({ where: { transactionId } });
    return createSplitsForTransaction(tx, transactionId, splits);
  });
}

export async function getSplitsForTransaction(userId: string, transactionId: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId, deletedAt: null },
  });
  if (!transaction) throw new Error("Transaction not found");

  return prisma.transactionSplit.findMany({
    where: { transactionId },
    include: { category: true },
    orderBy: { createdAt: "asc" },
  });
}
