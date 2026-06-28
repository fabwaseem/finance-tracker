import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { isAdminEmail } from "@/lib/utils/admin";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return jsonError("Unauthorized", 401);
    if (!isAdminEmail(session.user.email)) {
      return jsonError("Forbidden", 403);
    }

    const [users, accounts, transactions] = await Promise.all([
      prisma.user.count(),
      prisma.financialAccount.count(),
      prisma.transaction.count({ where: { deletedAt: null } }),
    ]);

    return jsonOk({ users, accounts, transactions });
  } catch (error) {
    return handleApiError(error);
  }
}
