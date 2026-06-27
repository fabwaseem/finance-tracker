import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import {
  createBudgetSchema,
  updateBudgetSchema,
} from "@/lib/validations/budget";
import {
  getBudgetUniqueWhere,
  getBudgetsForPeriodWhere,
  isOverallCategorySelection,
  normalizeBudgetData,
  toFormCategoryId,
} from "@/lib/services/budgets";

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
    const month = Number(searchParams.get("month"));
    const year = Number(searchParams.get("year"));

    if (!month || !year) {
      return jsonError("Month and year are required", 422);
    }

    const budgets = await prisma.budget.findMany({
      where: getBudgetsForPeriodWhere(userId, month, year),
      include: { category: true },
      orderBy: [{ isOverall: "desc" }, { isRecurring: "desc" }, { name: "asc" }],
    });

    return jsonOk(budgets);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = createBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    if (!isOverallCategorySelection(parsed.data.categoryId)) {
      const category = await prisma.category.findFirst({
        where: { id: parsed.data.categoryId, userId, type: "EXPENSE" },
      });
      if (!category) {
        return jsonError("Expense category not found", 404);
      }
    }

    const data = normalizeBudgetData(parsed.data);

    const existing = await prisma.budget.findFirst({
      where: getBudgetUniqueWhere(
        userId,
        data.scopeKey,
        data.isRecurring,
        data.month,
        data.year,
      ),
    });
    if (existing) {
      return jsonError(
        data.isOverall
          ? data.isRecurring
            ? "A recurring overall budget already exists"
            : "An overall budget already exists for the selected month"
          : data.isRecurring
            ? "A recurring budget already exists for this category"
            : "A budget already exists for this category in the selected month",
        422,
      );
    }

    const budget = await prisma.budget.create({
      data: { userId, ...data },
      include: { category: true },
    });

    return jsonOk(budget, 201);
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
    if (!id) return jsonError("Budget id is required", 422);

    const parsed = updateBudgetSchema.safeParse(rest);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const existing = await prisma.budget.findFirst({ where: { id, userId } });
    if (!existing) return jsonError("Budget not found", 404);

    const mergedCategoryId =
      parsed.data.categoryId ?? toFormCategoryId(existing);

    if (!isOverallCategorySelection(mergedCategoryId)) {
      const category = await prisma.category.findFirst({
        where: { id: mergedCategoryId, userId, type: "EXPENSE" },
      });
      if (!category) {
        return jsonError("Expense category not found", 404);
      }
    }

    const merged = {
      name: parsed.data.name ?? existing.name,
      amount: parsed.data.amount ?? Number(existing.amount),
      categoryId: mergedCategoryId,
      alertAt: parsed.data.alertAt ?? existing.alertAt,
      isRecurring: parsed.data.isRecurring ?? existing.isRecurring,
      month: parsed.data.month ?? existing.month,
      year: parsed.data.year ?? existing.year,
      rolloverEnabled: parsed.data.rolloverEnabled ?? existing.rolloverEnabled,
    };

    const data = normalizeBudgetData(merged);

    const duplicate = await prisma.budget.findFirst({
      where: {
        ...getBudgetUniqueWhere(
          userId,
          data.scopeKey,
          data.isRecurring,
          data.month,
          data.year,
        ),
        NOT: { id },
      },
    });
    if (duplicate) {
      return jsonError(
        data.isOverall
          ? data.isRecurring
            ? "A recurring overall budget already exists"
            : "An overall budget already exists for the selected month"
          : data.isRecurring
            ? "A recurring budget already exists for this category"
            : "A budget already exists for this category in the selected month",
        422,
      );
    }

    const budget = await prisma.budget.update({
      where: { id },
      data,
      include: { category: true },
    });

    return jsonOk(budget);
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
    if (!id) return jsonError("Budget id is required", 422);

    const existing = await prisma.budget.findFirst({ where: { id, userId } });
    if (!existing) return jsonError("Budget not found", 404);

    await prisma.budget.delete({ where: { id } });
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
