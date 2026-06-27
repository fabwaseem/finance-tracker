import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import {
  createScheduledTransferSchema,
  updateScheduledTransferSchema,
} from "@/lib/validations/scheduled-transfer";
import {
  createScheduledTransfer,
  deleteScheduledTransfer,
  listScheduledTransfers,
  processDueScheduledTransfers,
  updateScheduledTransfer,
} from "@/lib/services/scheduled-transfers";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const transfers = await listScheduledTransfers(userId);
    return jsonOk(transfers);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();

    if (body.action === "process-due") {
      const result = await processDueScheduledTransfers(userId);
      return jsonOk(result);
    }

    const parsed = createScheduledTransferSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const transfer = await createScheduledTransfer(userId, parsed.data);
    return jsonOk(transfer, 201);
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
    if (!id) return jsonError("Scheduled transfer id is required", 422);

    const parsed = updateScheduledTransferSchema.safeParse(rest);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const transfer = await updateScheduledTransfer(userId, id, parsed.data);
    return jsonOk(transfer);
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
    if (!id) return jsonError("Scheduled transfer id is required", 422);

    await deleteScheduledTransfer(userId, id);
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
