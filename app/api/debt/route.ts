import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { createDebtSchema, updateDebtSchema } from "@/lib/validations/debt";
import {
  createDebt,
  deleteDebt,
  listDebts,
  updateDebt,
} from "@/lib/services/debt";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const debts = await listDebts(userId);
    return jsonOk(debts);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = createDebtSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const debt = await createDebt(userId, parsed.data);
    return jsonOk(debt, 201);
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
    if (!id) return jsonError("Debt id is required", 422);

    const parsed = updateDebtSchema.safeParse(rest);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const debt = await updateDebt(userId, id, parsed.data);
    return jsonOk(debt);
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
    if (!id) return jsonError("Debt id is required", 422);

    await deleteDebt(userId, id);
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
