import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { FALLBACK_CURRENCY } from "@/lib/utils/currency";
import { getExchangeRates } from "@/lib/services/exchange-rates";
import {
  getDashboardStats,
  getMonthlyTrends,
  getCategoryReport,
} from "@/lib/services/dashboard";
import { checkBudgetAlerts } from "@/lib/services/notifications";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

async function getUserCurrency(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  });
  return user?.currency ?? FALLBACK_CURRENCY;
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
    const year = Number(searchParams.get("year") ?? now.getFullYear());

    const [userCurrency, rateData] = await Promise.all([
      getUserCurrency(userId),
      getExchangeRates(),
    ]);

    const [stats, trends] = await Promise.all([
      getDashboardStats(userId, month, year, userCurrency, rateData.rates),
      getMonthlyTrends(userId, userCurrency, rateData.rates),
    ]);

    await checkBudgetAlerts(userId, month, year, userCurrency, rateData.rates);

    return jsonOk({ ...stats, trends });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const { month, year, type = "EXPENSE" } = body as {
      month?: number;
      year?: number;
      type?: "INCOME" | "EXPENSE";
    };

    const now = new Date();
    const [userCurrency, rateData] = await Promise.all([
      getUserCurrency(userId),
      getExchangeRates(),
    ]);

    const report = await getCategoryReport(
      userId,
      month ?? now.getMonth() + 1,
      year ?? now.getFullYear(),
      userCurrency,
      rateData.rates,
      type,
    );

    return jsonOk(report);
  } catch (error) {
    return handleApiError(error);
  }
}
