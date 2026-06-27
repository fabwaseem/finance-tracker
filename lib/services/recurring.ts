import type { RecurrenceFrequency } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { createTransaction } from "@/lib/services/transactions";
import type { CreateRecurringInput, UpdateRecurringInput } from "@/lib/validations/recurring";
import { advanceDueDate, isDue, startOfDay } from "@/lib/utils/recurring";

async function assertRecurringRelations(
  userId: string,
  input: {
    accountId: string;
    categoryId?: string | null;
    type: "INCOME" | "EXPENSE" | "TRANSFER";
  },
) {
  if (input.type === "TRANSFER") {
    throw new Error("Recurring transfers are not supported yet");
  }
  const account = await prisma.financialAccount.findFirst({
    where: { id: input.accountId, userId, isActive: true },
  });
  if (!account) {
    throw new Error("Account not found");
  }

  if (input.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, userId },
    });
    if (!category) {
      throw new Error("Category not found");
    }
    if (category.type !== input.type) {
      throw new Error("Category type does not match transaction type");
    }
  }

  return account;
}

export async function listRecurringTemplates(userId: string) {
  return prisma.recurringTemplate.findMany({
    where: { userId },
    include: { account: true, category: true },
    orderBy: [{ isActive: "desc" }, { nextDueDate: "asc" }],
  });
}

export async function getUpcomingRecurring(userId: string, limit = 5) {
  return prisma.recurringTemplate.findMany({
    where: { userId, isActive: true },
    include: { account: true, category: true },
    orderBy: { nextDueDate: "asc" },
    take: limit,
  });
}

export async function createRecurringTemplate(
  userId: string,
  input: CreateRecurringInput,
) {
  await assertRecurringRelations(userId, input);

  return prisma.recurringTemplate.create({
    data: {
      userId,
      type: input.type,
      amount: input.amount,
      description: input.description,
      frequency: input.frequency,
      nextDueDate: startOfDay(input.nextDueDate),
      accountId: input.accountId,
      categoryId: input.categoryId ?? null,
    },
    include: { account: true, category: true },
  });
}

export async function updateRecurringTemplate(
  userId: string,
  id: string,
  input: UpdateRecurringInput,
) {
  const existing = await prisma.recurringTemplate.findFirst({
    where: { id, userId },
  });
  if (!existing) {
    throw new Error("Recurring rule not found");
  }

  const merged = {
    type: input.type ?? existing.type,
    amount: input.amount ?? Number(existing.amount),
    description:
      input.description !== undefined ? input.description : existing.description,
    frequency: input.frequency ?? existing.frequency,
    nextDueDate: input.nextDueDate
      ? startOfDay(input.nextDueDate)
      : existing.nextDueDate,
    accountId: input.accountId ?? existing.accountId,
    categoryId:
      input.categoryId !== undefined ? input.categoryId : existing.categoryId,
    isActive: input.isActive ?? existing.isActive,
  };

  if (merged.type === "TRANSFER") {
    throw new Error("Recurring transfers are not supported yet");
  }

  await assertRecurringRelations(userId, merged);

  return prisma.recurringTemplate.update({
    where: { id },
    data: merged,
    include: { account: true, category: true },
  });
}

export async function deleteRecurringTemplate(userId: string, id: string) {
  const existing = await prisma.recurringTemplate.findFirst({
    where: { id, userId },
  });
  if (!existing) {
    throw new Error("Recurring rule not found");
  }

  return prisma.recurringTemplate.delete({ where: { id } });
}

async function processTemplate(
  userId: string,
  templateId: string,
  asOf: Date,
): Promise<number> {
  const template = await prisma.recurringTemplate.findFirst({
    where: { id: templateId, userId, isActive: true },
  });
  if (!template) return 0;

  let dueDate = startOfDay(template.nextDueDate);
  const today = startOfDay(asOf);
  let created = 0;

  while (dueDate.getTime() <= today.getTime()) {
    await createTransaction(userId, {
      type: template.type,
      amount: Number(template.amount),
      description: template.description ?? undefined,
      date: dueDate,
      accountId: template.accountId,
      categoryId: template.categoryId,
      isRecurring: true,
      recurringTemplateId: template.id,
    });

    created += 1;
    dueDate = advanceDueDate(dueDate, template.frequency);
  }

  if (created > 0) {
    await prisma.recurringTemplate.update({
      where: { id: template.id },
      data: { nextDueDate: dueDate },
    });
  }

  return created;
}

export async function processDueRecurringForUser(userId: string, asOf = new Date()) {
  const templates = await prisma.recurringTemplate.findMany({
    where: {
      userId,
      isActive: true,
      nextDueDate: { lte: startOfDay(asOf) },
    },
    select: { id: true },
  });

  let totalCreated = 0;
  for (const template of templates) {
    totalCreated += await processTemplate(userId, template.id, asOf);
  }

  return { processed: templates.length, created: totalCreated };
}

export async function processAllDueRecurring(asOf = new Date()) {
  const templates = await prisma.recurringTemplate.findMany({
    where: {
      isActive: true,
      nextDueDate: { lte: startOfDay(asOf) },
    },
    select: { id: true, userId: true },
  });

  let totalCreated = 0;
  for (const template of templates) {
    totalCreated += await processTemplate(template.userId, template.id, asOf);
  }

  return { processed: templates.length, created: totalCreated };
}
