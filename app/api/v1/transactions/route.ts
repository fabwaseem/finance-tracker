import { createHash } from "crypto";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonError("API key required", 401);
    }

    const raw = authHeader.slice(7);
    const keyHash = createHash("sha256").update(raw).digest("hex");
    const apiKey = await prisma.apiKey.findFirst({ where: { keyHash } });
    if (!apiKey) return jsonError("Invalid API key", 401);

    await prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    const transactions = await prisma.transaction.findMany({
      where: { userId: apiKey.userId, deletedAt: null },
      take: 50,
      orderBy: { date: "desc" },
    });

    return jsonOk(transactions);
  } catch (error) {
    return handleApiError(error);
  }
}
