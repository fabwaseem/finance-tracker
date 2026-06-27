import { prisma } from "@/lib/db/prisma";
import type { CreateAttachmentInput } from "@/lib/validations/attachment";

export async function listAttachmentsForTransaction(userId: string, transactionId: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId, deletedAt: null },
  });
  if (!transaction) throw new Error("Transaction not found");

  return prisma.transactionAttachment.findMany({
    where: { transactionId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      transactionId: true,
      filename: true,
      mimeType: true,
      path: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function createAttachment(userId: string, input: CreateAttachmentInput) {
  const transaction = await prisma.transaction.findFirst({
    where: { id: input.transactionId, userId, deletedAt: null },
  });
  if (!transaction) throw new Error("Transaction not found");

  return prisma.transactionAttachment.create({
    data: {
      transactionId: input.transactionId,
      filename: input.filename,
      mimeType: input.mimeType,
      dataUrl: input.dataUrl ?? null,
      path: input.path ?? null,
    },
    select: {
      id: true,
      transactionId: true,
      filename: true,
      mimeType: true,
      path: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getAttachment(userId: string, id: string) {
  const attachment = await prisma.transactionAttachment.findFirst({
    where: { id, transaction: { userId, deletedAt: null } },
  });
  if (!attachment) throw new Error("Attachment not found");
  return attachment;
}

export async function deleteAttachment(userId: string, id: string) {
  const attachment = await prisma.transactionAttachment.findFirst({
    where: { id, transaction: { userId } },
  });
  if (!attachment) throw new Error("Attachment not found");
  return prisma.transactionAttachment.delete({ where: { id } });
}
