import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { aiRequestSchema } from "@/lib/validations/ai";
import { isAiEnabled } from "@/lib/services/preferences";
import {
  parseNaturalLanguageTransaction,
  parseBankSms,
  parseReceiptImage,
  suggestCategory,
  detectDuplicates,
  chatWithFinance,
  generateWeeklySummary,
  suggestBudgetLimits,
  generateNarrativeReport,
  goalPlanningAssistant,
  taxPrepSummary,
  whatIfSimulator,
  detectBills,
  detectAnomalies,
  detectSavingsOpportunities,
  cashFlowPrediction,
} from "@/lib/services/ai";
import { getDashboardStats } from "@/lib/services/dashboard";
import { getExchangeRates } from "@/lib/services/exchange-rates";
import { getMonthRange } from "@/lib/utils/format";

import type { TransactionSummary } from "@/lib/types/ai";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

function serializeTransaction(t: {
  id: string;
  type: string;
  amount: { toString(): string } | number;
  description: string | null;
  date: Date;
  accountId: string;
  categoryId: string | null;
}): TransactionSummary {
  return {
    id: t.id,
    type: t.type as TransactionSummary["type"],
    amount: Number(t.amount),
    description: t.description,
    date: t.date.toISOString(),
    accountId: t.accountId,
    categoryId: t.categoryId,
  };
}

async function buildUserContext(userId: string) {
  const [accounts, categories] = await Promise.all([
    prisma.financialAccount.findMany({
      where: { userId, isActive: true, deletedAt: null },
      select: { id: true, name: true, type: true, currency: true },
    }),
    prisma.category.findMany({
      where: { userId },
      select: { id: true, name: true, type: true },
    }),
  ]);
  return { accounts, categories };
}

async function buildFinanceSummary(userId: string, month?: number, year?: number) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { currency: true },
  });
  const now = new Date();
  const m = month ?? now.getMonth() + 1;
  const y = year ?? now.getFullYear();
  const rates = await getExchangeRates();
  const dashboard = await getDashboardStats(userId, m, y, user.currency, rates.rates);
  return { currency: user.currency, month: m, year: y, ...dashboard };
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    if (!(await isAiEnabled(userId))) {
      return jsonError("AI features are disabled in settings", 403);
    }

    if (!process.env.OPENAI_API_KEY) {
      return jsonError("AI is not configured on this server", 503);
    }

    const body = await request.json();
    const parsed = aiRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 422);
    }

    const input = parsed.data;

    switch (input.action) {
      case "parse-transaction": {
        const context = await buildUserContext(userId);
        const draft = await parseNaturalLanguageTransaction(input.text, context);
        return jsonOk({ draft, requiresConfirmation: true });
      }

      case "parse-sms": {
        const draft = await parseBankSms(input.text);
        const context = await buildUserContext(userId);
        const resolved = await parseNaturalLanguageTransaction(
          `${draft.description ?? "transaction"} ${draft.amount} ${draft.type}`,
          context,
        );
        return jsonOk({
          draft: { ...draft, ...resolved, notes: input.text },
          requiresConfirmation: true,
        });
      }

      case "parse-receipt": {
        const receipt = await parseReceiptImage(input.image);
        const context = await buildUserContext(userId);
        const draft = await parseNaturalLanguageTransaction(
          `Expense at ${receipt.merchant ?? "merchant"} for ${receipt.amount ?? 0}`,
          context,
        );
        return jsonOk({
          receipt,
          draft: {
            ...draft,
            amount: receipt.amount ?? draft.amount,
            description: receipt.merchant ?? draft.description,
            date: receipt.date ?? draft.date,
            notes: receipt.notes,
          },
          requiresConfirmation: true,
        });
      }

      case "suggest-category": {
        const categories = await prisma.category.findMany({
          where: {
            userId,
            ...(input.type ? { type: input.type } : {}),
          },
          select: { id: true, name: true, type: true },
        });
        const pastTransactions = await prisma.transaction.findMany({
          where: { userId, deletedAt: null },
          orderBy: { date: "desc" },
          take: 50,
          select: {
            id: true,
            type: true,
            amount: true,
            description: true,
            date: true,
            accountId: true,
            categoryId: true,
          },
        });
        const suggestion = await suggestCategory(
          input.description,
          categories,
          pastTransactions.map(serializeTransaction),
        );
        return jsonOk(suggestion);
      }

      case "detect-duplicates": {
        const recentTransactions = await prisma.transaction.findMany({
          where: { userId, deletedAt: null },
          orderBy: { date: "desc" },
          take: 30,
          select: {
            id: true,
            type: true,
            amount: true,
            description: true,
            date: true,
            accountId: true,
            categoryId: true,
          },
        });
        const result = await detectDuplicates(
          { ...input.transaction, id: "new" } as TransactionSummary,
          recentTransactions.map(serializeTransaction),
        );
        return jsonOk(result);
      }

      case "chat": {
        const summary = await buildFinanceSummary(userId);
        const answer = await chatWithFinance(input.message, summary as unknown as Record<string, unknown>);
        return jsonOk({ answer });
      }

      case "weekly-summary": {
        const now = new Date();
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const [transactions, user] = await Promise.all([
          prisma.transaction.findMany({
            where: { userId, deletedAt: null, date: { gte: weekAgo } },
            include: { category: true, account: true },
          }),
          prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { currency: true },
          }),
        ]);
        const income = transactions
          .filter((t) => t.type === "INCOME")
          .reduce((s, t) => s + Number(t.amount), 0);
        const expenses = transactions
          .filter((t) => t.type === "EXPENSE")
          .reduce((s, t) => s + Number(t.amount), 0);
        const summary = await generateWeeklySummary({
          currency: user.currency,
          income,
          expenses,
          net: income - expenses,
          transactionCount: transactions.length,
          topCategories: transactions
            .filter((t) => t.category)
            .slice(0, 5)
            .map((t) => ({ name: t.category!.name, amount: Number(t.amount) })),
        });
        return jsonOk({ summary });
      }

      case "budget-coach": {
        const summary = await buildFinanceSummary(userId, input.month, input.year);
        const budgetHistory = {
          budgets: summary.budgets,
          income: summary.income,
          expenses: summary.expenses,
          categoryBreakdown: summary.categoryBreakdown,
        };
        const suggestions = await suggestBudgetLimits(budgetHistory);
        return jsonOk({ suggestions });
      }

      case "narrative-report": {
        const summary = await buildFinanceSummary(userId, input.month, input.year);
        const report = await generateNarrativeReport(summary as unknown as Record<string, unknown>);
        return jsonOk({ report });
      }

      case "goal-plan": {
        const summary = await buildFinanceSummary(userId);
        const plan = await goalPlanningAssistant(
          input.goal,
          summary.income,
          summary.expenses,
        );
        return jsonOk({ plan });
      }

      case "tax-prep": {
        const year = input.year ?? new Date().getFullYear();
        const { start, end } = getMonthRange(1, year);
        const endOfYear = new Date(year, 11, 31, 23, 59, 59);
        const transactions = await prisma.transaction.findMany({
          where: {
            userId,
            deletedAt: null,
            date: { gte: start, lte: endOfYear },
          },
          include: { category: true },
        });
        const summary = await taxPrepSummary(
          transactions.map((t) => ({
            type: t.type,
            amount: Number(t.amount),
            description: t.description,
            date: t.date.toISOString(),
            category: t.category?.name,
            isTaxDeductible: t.isTaxDeductible,
          })),
        );
        return jsonOk({ summary });
      }

      case "what-if": {
        const summary = await buildFinanceSummary(userId);
        const answer = await whatIfSimulator(input.scenario, summary as unknown as Record<string, unknown>);
        return jsonOk({ answer });
      }

      case "detect-bills": {
        const transactions = await prisma.transaction.findMany({
          where: { userId, deletedAt: null, type: "EXPENSE" },
          orderBy: { date: "desc" },
          take: 200,
          include: { category: true },
        });
        const bills = await detectBills(
          transactions.map((t) => ({
            description: t.description,
            amount: Number(t.amount),
            date: t.date.toISOString(),
            category: t.category?.name,
          })),
        );
        return jsonOk({ bills });
      }

      case "anomalies": {
        const transactions = await prisma.transaction.findMany({
          where: { userId, deletedAt: null },
          orderBy: { date: "desc" },
          take: 100,
        });
        const alerts = await detectAnomalies(
          transactions.map((t) => ({
            id: t.id,
            type: t.type,
            amount: Number(t.amount),
            description: t.description,
            date: t.date.toISOString(),
          })),
        );
        return jsonOk({ alerts });
      }

      case "savings-tips": {
        const transactions = await prisma.transaction.findMany({
          where: { userId, deletedAt: null, type: "EXPENSE" },
          orderBy: { date: "desc" },
          take: 150,
          include: { category: true },
        });
        const tips = await detectSavingsOpportunities(
          transactions.map((t) => ({
            amount: Number(t.amount),
            description: t.description,
            category: t.category?.name,
            date: t.date.toISOString(),
          })),
        );
        return jsonOk({ tips });
      }

      case "cash-flow-forecast": {
        const [accounts, recurring, recentExpenses, user] = await Promise.all([
          prisma.financialAccount.findMany({
            where: { userId, isActive: true, deletedAt: null },
          }),
          prisma.recurringTemplate.findMany({
            where: { userId, isActive: true },
            include: { category: true },
          }),
          prisma.transaction.findMany({
            where: {
              userId,
              deletedAt: null,
              type: "EXPENSE",
              date: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
            },
          }),
          prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { currency: true },
          }),
        ]);
        const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);
        const avgSpend =
          recentExpenses.reduce((s, t) => s + Number(t.amount), 0) / 30;
        const forecast = await cashFlowPrediction(
          { totalBalance, currency: user.currency, accounts: accounts.map((a) => ({ name: a.name, balance: Number(a.balance) })) },
          recurring.map((r) => ({
            description: r.description,
            amount: Number(r.amount),
            frequency: r.frequency,
            type: r.type,
          })),
          avgSpend,
        );
        return jsonOk({ forecast });
      }

      default:
        return jsonError("Unknown action", 400);
    }
  } catch (error) {
    return handleApiError(error);
  }
}
