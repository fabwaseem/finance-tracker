import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import {
  createCategorySchema,
  updateCategorySchema,
} from "@/lib/validations/category";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    const categories = await prisma.category.findMany({
      where: {
        userId,
        ...(type ? { type: type as "INCOME" | "EXPENSE" | "TRANSFER" } : {}),
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

    return jsonOk(categories);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const category = await prisma.category.create({
      data: { userId, ...parsed.data },
    });

    return jsonOk(category, 201);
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
    if (!id) return jsonError("Category id is required", 422);

    const parsed = updateCategorySchema.safeParse(rest);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const existing = await prisma.category.findFirst({ where: { id, userId } });
    if (!existing) return jsonError("Category not found", 404);

    const category = await prisma.category.update({
      where: { id },
      data: parsed.data,
    });

    return jsonOk(category);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return jsonError("Category id is required", 422);

    const existing = await prisma.category.findFirst({ where: { id, userId } });
    if (!existing) return jsonError("Category not found", 404);
    if (existing.isDefault) {
      return jsonError("Default categories cannot be deleted", 400);
    }

    await prisma.category.delete({ where: { id } });
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
