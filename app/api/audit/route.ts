import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { getAuditLogs } from "@/lib/services/audit";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);
    const logs = await getAuditLogs(userId);
    return jsonOk(logs);
  } catch (error) {
    return handleApiError(error);
  }
}
