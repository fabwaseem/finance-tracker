import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { createSplitsSchema } from "@/lib/validations/split";
import {
  getSplitsForTransaction,
  replaceSplitsForTransaction,
} from "@/lib/services/splits";
import { prisma } from "@/lib/db/prisma";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { id } = await params;
    const splits = await getSplitsForTransaction(userId, id);
    return jsonOk(splits);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { id } = await params;
    const body = await request.json();
    const parsed = createSplitsSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const transaction = await prisma.transaction.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!transaction) return jsonError("Transaction not found", 404);

    const splits = await replaceSplitsForTransaction(
      userId,
      id,
      parsed.data.splits,
      Number(transaction.amount),
      transaction.type,
    );

    await prisma.transaction.update({
      where: { id },
      data: { categoryId: null },
    });

    return jsonOk(splits);
  } catch (error) {
    return handleApiError(error);
  }
}
