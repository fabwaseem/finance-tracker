import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";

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
    const { type = "REPORT", days = 7 } = body as { type?: string; days?: number };

    const token = randomBytes(16).toString("hex");
    const link = await prisma.shareLink.create({
      data: {
        userId,
        token,
        type,
        expiresAt: new Date(Date.now() + days * 86400000),
      },
    });

    return jsonOk({ ...link, url: `/share/${token}` }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const links = await prisma.shareLink.findMany({
      where: { userId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk(links.map((l) => ({ ...l, url: `/share/${l.token}` })));
  } catch (error) {
    return handleApiError(error);
  }
}
