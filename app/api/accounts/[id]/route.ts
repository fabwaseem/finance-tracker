import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { getAccountBalanceHistory } from "@/lib/services/accounts";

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
    const account = await prisma.financialAccount.findFirst({
      where: { id, userId },
      include: {
        transactions: {
          orderBy: { date: "desc" },
          take: 10,
          include: { category: true, toAccount: true },
        },
      },
    });

    if (!account) return jsonError("Account not found", 404);

    const balanceHistory = await getAccountBalanceHistory(id, userId);

    return jsonOk({ ...account, balanceHistory });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { id } = await params;
    const account = await prisma.financialAccount.findFirst({
      where: { id, userId },
      include: { _count: { select: { transactions: true } } },
    });

    if (!account) return jsonError("Account not found", 404);
    if (account._count.transactions > 0) {
      return jsonError(
        "Cannot delete account with transactions. Deactivate it instead.",
        400,
      );
    }

    await prisma.financialAccount.delete({ where: { id } });
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
