import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import {
  createRecurringSchema,
  updateRecurringSchema,
} from "@/lib/validations/recurring";
import {
  createRecurringTemplate,
  deleteRecurringTemplate,
  listRecurringTemplates,
  processDueRecurringForUser,
  updateRecurringTemplate,
} from "@/lib/services/recurring";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const templates = await listRecurringTemplates(userId);
    return jsonOk(templates);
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
      const result = await processDueRecurringForUser(userId);
      return jsonOk(result);
    }

    const parsed = createRecurringSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const template = await createRecurringTemplate(userId, parsed.data);
    return jsonOk(template, 201);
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
    if (!id) return jsonError("Recurring rule id is required", 422);

    const parsed = updateRecurringSchema.safeParse(rest);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const template = await updateRecurringTemplate(userId, id, parsed.data);
    return jsonOk(template);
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
    if (!id) return jsonError("Recurring rule id is required", 422);

    await deleteRecurringTemplate(userId, id);
    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
