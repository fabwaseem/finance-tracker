import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { syncPsxMarketData, getLatestPsxSyncRun } from "@/lib/services/psx/sync";

async function authorizeCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  try {
    if (!(await authorizeCron(request))) {
      return jsonError("Unauthorized", 401);
    }

    const result = await syncPsxMarketData({ syncCatalog: true });
    if (result.status === "failed") {
      return jsonError(result.error ?? "PSX sync failed", 502);
    }

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return jsonError("Unauthorized", 401);

    const lastSync = await getLatestPsxSyncRun();
    return jsonOk(lastSync);
  } catch (error) {
    return handleApiError(error);
  }
}
