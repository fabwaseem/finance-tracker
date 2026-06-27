import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { prisma } from "@/lib/db/prisma";
import { FALLBACK_CURRENCY } from "@/lib/utils/currency";
import { getExchangeRates } from "@/lib/services/exchange-rates";
import {
  getCashFlowForecast,
  getCategoryTrends,
  getFireMetrics,
  getIncomeExpenseRatio,
  getMerchantGroups,
  getNetWorthTimeline,
  getSpendingAnomalies,
  getTaxSummary,
  getYearInReview,
} from "@/lib/services/insights";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);
    if (!rateLimit(`insights:${userId}`)) return jsonError("Too many requests", 429);

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
    const year = Number(searchParams.get("year") ?? now.getFullYear());

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { currency: true } });
    const userCurrency = user?.currency ?? FALLBACK_CURRENCY;
    const { rates } = await getExchangeRates();

    const [
      cashFlow,
      anomalies,
      categoryTrends,
      incomeExpenseRatio,
      merchants,
      fire,
      tax,
      netWorth,
      yearReview,
    ] = await Promise.all([
      getCashFlowForecast(userId),
      getSpendingAnomalies(userId, userCurrency, rates),
      getCategoryTrends(userId, 3, userCurrency, rates),
      getIncomeExpenseRatio(userId),
      getMerchantGroups(userId, month, year),
      getFireMetrics(userId, userCurrency, rates),
      getTaxSummary(userId, month, year, userCurrency, rates),
      getNetWorthTimeline(userId, userCurrency, rates),
      getYearInReview(userId, year, userCurrency, rates),
    ]);

    return jsonOk({
      cashFlow,
      anomalies,
      categoryTrends,
      incomeExpenseRatio,
      merchants,
      fire,
      tax,
      netWorth,
      yearReview,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
