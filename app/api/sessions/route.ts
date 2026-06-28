import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const sessions = await prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true,
      },
    });

    return jsonOk(sessions);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return jsonError("Session id required", 422);

    const session = await prisma.session.findFirst({ where: { id, userId } });
    if (!session) return jsonError("Session not found", 404);

    const remaining = await prisma.session.count({ where: { userId } });
    if (remaining <= 1) {
      return jsonError("Cannot revoke your only active session", 422);
    }

    await prisma.session.delete({ where: { id } });
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
