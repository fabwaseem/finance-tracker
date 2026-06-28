import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { exportTransactionsCsv } from "@/lib/services/import-export";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const confirmEmail = (body as { confirmEmail?: string }).confirmEmail;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return jsonError("User not found", 404);

    if (confirmEmail !== user.email) {
      return jsonError("Email confirmation does not match", 422);
    }

    const exportData = {
      profile: user,
      accounts: await prisma.financialAccount.findMany({ where: { userId } }),
      transactions: await exportTransactionsCsv(userId),
      exportedAt: new Date().toISOString(),
    };

    await prisma.user.delete({ where: { id: userId } });

    return jsonOk({ success: true, export: exportData });
  } catch (error) {
    return handleApiError(error);
  }
}
