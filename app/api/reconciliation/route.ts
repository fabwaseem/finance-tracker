import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { createReconciliationSchema } from "@/lib/validations/reconciliation";
import {
  createReconciliation,
  deleteReconciliation,
  listReconciliations,
} from "@/lib/services/reconciliation";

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
    const accountId = searchParams.get("accountId") ?? undefined;

    const reconciliations = await listReconciliations(userId, accountId);
    return jsonOk(reconciliations);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = createReconciliationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const reconciliation = await createReconciliation(userId, parsed.data);
    return jsonOk(reconciliation, 201);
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
    if (!id) return jsonError("Reconciliation id is required", 422);

    await deleteReconciliation(userId, id);
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
