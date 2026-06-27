import { prisma } from "@/lib/db/prisma";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import {
  applyBalanceEffects,
  getBalanceEffects,
  reverseBalanceEffects,
} from "@/lib/services/balance";
import {
  createSplitsForTransaction,
  validateSplits,
} from "@/lib/services/splits";

async function assertAccountOwnership(
  userId: string,
  accountId: string,
) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, userId },
  });
  if (!account) {
    throw new Error("Account not found");
  }
  return account;
}

async function assertCategoryOwnership(
  userId: string,
  categoryId: string | null | undefined,
  type: CreateTransactionInput["type"],
) {
  if (!categoryId) return;
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  });
  if (!category) {
    throw new Error("Category not found");
  }
  if (category.type !== type && type !== "TRANSFER") {
    throw new Error("Category type does not match transaction type");
  }
}

export async function createTransaction(
  userId: string,
  input: CreateTransactionInput & { recurringTemplateId?: string },
) {
  await assertAccountOwnership(userId, input.accountId);
  if (input.toAccountId) {
    await assertAccountOwnership(userId, input.toAccountId);
  }
  await assertCategoryOwnership(userId, input.categoryId, input.type);

  if (input.splits?.length) {
    await validateSplits(userId, input.splits, input.amount, input.type);
  }

  const effects = getBalanceEffects(
    input.type,
    input.amount,
    input.accountId,
    input.toAccountId,
  );

  return prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        userId,
        type: input.type,
        amount: input.amount,
        description: input.description,
        notes: input.notes,
        merchant: input.merchant ?? null,
        date: input.date,
        accountId: input.accountId,
        categoryId: input.splits?.length ? null : (input.categoryId ?? null),
        toAccountId: input.toAccountId ?? null,
        tags: input.tags ?? [],
        isRecurring: input.isRecurring ?? !!input.recurringTemplateId,
        isTaxDeductible: input.isTaxDeductible ?? false,
        recurringTemplateId: input.recurringTemplateId ?? null,
      },
      include: {
        account: true,
        category: true,
        toAccount: true,
        splits: { include: { category: true } },
      },
    });

    if (input.splits?.length) {
      await createSplitsForTransaction(tx, transaction.id, input.splits);
    }

    await applyBalanceEffects(tx, effects);

    if (input.splits?.length) {
      return tx.transaction.findUniqueOrThrow({
        where: { id: transaction.id },
        include: {
          account: true,
          category: true,
          toAccount: true,
          splits: { include: { category: true } },
        },
      });
    }

    return transaction;
  });
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: Partial<CreateTransactionInput>,
) {
  const existing = await prisma.transaction.findFirst({
    where: { id: transactionId, userId },
  });
  if (!existing) {
    throw new Error("Transaction not found");
  }

  const merged = {
    type: input.type ?? existing.type,
    amount: input.amount ?? Number(existing.amount),
    accountId: input.accountId ?? existing.accountId,
    categoryId:
      input.categoryId !== undefined ? input.categoryId : existing.categoryId,
    toAccountId:
      input.toAccountId !== undefined
        ? input.toAccountId
        : existing.toAccountId,
    description:
      input.description !== undefined
        ? input.description
        : existing.description,
    notes: input.notes !== undefined ? input.notes : existing.notes,
    date: input.date ?? existing.date,
    tags: input.tags ?? existing.tags,
    isRecurring:
      input.isRecurring !== undefined
        ? input.isRecurring
        : existing.isRecurring,
  };

  await assertAccountOwnership(userId, merged.accountId);
  if (merged.toAccountId) {
    await assertAccountOwnership(userId, merged.toAccountId);
  }
  await assertCategoryOwnership(userId, merged.categoryId, merged.type);

  const oldEffects = getBalanceEffects(
    existing.type,
    Number(existing.amount),
    existing.accountId,
    existing.toAccountId,
  );
  const newEffects = getBalanceEffects(
    merged.type,
    merged.amount,
    merged.accountId,
    merged.toAccountId,
  );

  return prisma.$transaction(async (tx) => {
    await applyBalanceEffects(tx, reverseBalanceEffects(oldEffects));

    const transaction = await tx.transaction.update({
      where: { id: transactionId },
      data: {
        type: merged.type,
        amount: merged.amount,
        description: merged.description,
        notes: merged.notes,
        date: merged.date,
        accountId: merged.accountId,
        categoryId: merged.categoryId,
        toAccountId: merged.toAccountId,
        tags: merged.tags,
        isRecurring: merged.isRecurring,
      },
      include: {
        account: true,
        category: true,
        toAccount: true,
      },
    });

    await applyBalanceEffects(tx, newEffects);
    return transaction;
  });
}

export async function deleteTransaction(userId: string, transactionId: string) {
  const existing = await prisma.transaction.findFirst({
    where: { id: transactionId, userId, deletedAt: null },
  });
  if (!existing) {
    throw new Error("Transaction not found");
  }

  const effects = reverseBalanceEffects(
    getBalanceEffects(
      existing.type,
      Number(existing.amount),
      existing.accountId,
      existing.toAccountId,
    ),
  );

  return prisma.$transaction(async (tx) => {
    await applyBalanceEffects(tx, effects);
    return tx.transaction.update({
      where: { id: transactionId },
      data: { deletedAt: new Date() },
    });
  });
}

export async function getPopularTags(userId: string, limit = 20) {
  const rows = await prisma.$queryRaw<Array<{ tag: string; count: bigint }>>`
    SELECT tag, COUNT(*)::bigint AS count
    FROM "transaction", unnest(tags) AS tag
    WHERE "userId" = ${userId}
    GROUP BY tag
    ORDER BY count DESC
    LIMIT ${limit}
  `;

  return rows.map((row) => ({
    tag: row.tag,
    count: Number(row.count),
  }));
}

export async function getAllUserTags(userId: string) {
  const rows = await prisma.$queryRaw<Array<{ tag: string }>>`
    SELECT DISTINCT tag
    FROM "transaction", unnest(tags) AS tag
    WHERE "userId" = ${userId}
    ORDER BY tag ASC
  `;

  return rows.map((row) => row.tag);
}
