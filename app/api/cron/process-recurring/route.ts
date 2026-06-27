import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { processAllDueRecurring } from "@/lib/services/recurring";

export async function POST(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      return jsonError("Cron is not configured", 503);
    }

    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return jsonError("Unauthorized", 401);
    }

    const result = await processAllDueRecurring();
    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}
