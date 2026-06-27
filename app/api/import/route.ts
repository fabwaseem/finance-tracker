import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import {
  importFromOfx,
  importTransactionsFromCsv,
} from "@/lib/services/import-export";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const body = await request.json();
      const { csv, ofx } = body as { csv?: string; ofx?: string };

      if (ofx) {
        const result = await importFromOfx(userId, ofx);
        return jsonOk(result);
      }

      if (csv) {
        const result = await importTransactionsFromCsv(userId, csv);
        return jsonOk(result);
      }

      return jsonError("csv or ofx content is required", 422);
    }

    const text = await request.text();
    if (!text.trim()) {
      return jsonError("CSV content is required", 422);
    }

    const result = await importTransactionsFromCsv(userId, text);
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
