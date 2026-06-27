import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { updatePreferencesSchema } from "@/lib/validations/ai";
import {
  getUserPreferences,
  updateUserPreferences,
} from "@/lib/services/preferences";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const preferences = await getUserPreferences(userId);
    return jsonOk({ aiEnabled: preferences.aiEnabled });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = updatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    const preferences = await updateUserPreferences(userId, parsed.data);
    return jsonOk({ aiEnabled: preferences.aiEnabled });
  } catch (error) {
    return handleApiError(error);
  }
}
