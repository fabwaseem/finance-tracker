import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import {
  createAccountSchema,
  updateAccountSchema,
} from "@/lib/validations/account";
import { enrichAccountsWithPortfolio } from "@/lib/services/portfolio";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const accounts = await prisma.financialAccount.findMany({
      where: { userId },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    const enriched = await enrichAccountsWithPortfolio(accounts, userId);
    return jsonOk(enriched);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = createAccountSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const account = await prisma.financialAccount.create({
      data: {
        userId,
        ...parsed.data,
      },
    });

    return jsonOk(account, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const { id, ...rest } = body as { id?: string };
    if (!id) return jsonError("Account id is required", 422);

    const parsed = updateAccountSchema.safeParse(rest);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const existing = await prisma.financialAccount.findFirst({
      where: { id, userId },
    });
    if (!existing) return jsonError("Account not found", 404);

    const account = await prisma.financialAccount.update({
      where: { id },
      data: parsed.data,
    });

    return jsonOk(account);
  } catch (error) {
    return handleApiError(error);
  }
}
