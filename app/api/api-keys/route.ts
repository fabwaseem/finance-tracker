import { createHash, randomBytes } from "crypto";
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

    const keys = await prisma.apiKey.findMany({
      where: { userId },
      select: { id: true, name: true, prefix: true, lastUsedAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk(keys);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const name = (body as { name?: string }).name ?? "Default Key";
    const raw = `ft_${randomBytes(24).toString("hex")}`;
    const prefix = raw.slice(0, 10);
    const keyHash = createHash("sha256").update(raw).digest("hex");

    const key = await prisma.apiKey.create({
      data: { userId, name, prefix, keyHash },
    });

    return jsonOk({ ...key, key: raw }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return jsonError("Key id required", 422);

    await prisma.apiKey.deleteMany({ where: { id, userId } });
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
