import { jsonOk, handleApiError } from "@/lib/api/response";
import {
  getExchangeRates,
  getCacheTtlSeconds,
  getRemainingCacheSeconds,
} from "@/lib/services/exchange-rates";

export async function GET() {
  try {
    const data = await getExchangeRates();
    const maxAge = getRemainingCacheSeconds(data.expiresAt) || getCacheTtlSeconds();

    return jsonOk(
      {
        base: data.base,
        date: data.date,
        rates: data.rates,
        cachedAt: data.cachedAt.toISOString(),
        expiresAt: data.expiresAt.toISOString(),
        updatedAt: data.updatedAt.toISOString(),
      },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=3600`,
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
