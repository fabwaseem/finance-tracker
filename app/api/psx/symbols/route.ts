import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { searchPsxSymbols } from "@/lib/services/psx/sync";
import { prisma } from "@/lib/db/prisma";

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
    const q = searchParams.get("q") ?? "";
    const symbol = searchParams.get("symbol");

    if (symbol) {
      const item = await prisma.psxSymbol.findUnique({ where: { symbol: symbol.toUpperCase() } });
      if (!item) return jsonError("Symbol not found", 404);

      const quote = await prisma.psxQuote.findFirst({
        where: { symbol: item.symbol },
        orderBy: { fetchedAt: "desc" },
      });

      return jsonOk({ symbol: item, quote });
    }

    const symbols = await searchPsxSymbols(q);
    return jsonOk(symbols);
  } catch (error) {
    return handleApiError(error);
  }
}
