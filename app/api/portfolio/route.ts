import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { jsonError, jsonOk, handleApiError } from "@/lib/api/response";
import {
  createOpeningPositionSchema,
  createStockTransactionSchema,
  updatePortfolioHoldingNotesSchema,
} from "@/lib/validations/portfolio";
import {
  getPortfolioHistory,
  getPortfolioSummary,
} from "@/lib/services/portfolio";
import {
  createOpeningPosition,
  createStockTransaction,
  deletePortfolioHolding,
  listInvestmentAccounts,
  listStockTransactions,
  updatePortfolioHoldingNotes,
} from "@/lib/services/stock-transactions";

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
    const days = Number(searchParams.get("days") ?? "30");
    const holdingId = searchParams.get("holdingId") ?? undefined;

    const [summary, history, investmentAccounts, transactions] = await Promise.all([
      getPortfolioSummary(userId),
      getPortfolioHistory(userId, Number.isFinite(days) ? days : 30),
      listInvestmentAccounts(userId),
      listStockTransactions(userId, holdingId),
    ]);

    return jsonOk({
      ...summary,
      history,
      investmentAccounts,
      transactions: transactions.map((tx) => ({
        id: tx.id,
        type: tx.type,
        shares: Number(tx.shares),
        pricePerShare: Number(tx.pricePerShare),
        fees: Number(tx.fees),
        totalAmount: Number(tx.totalAmount),
        date: tx.date.toISOString(),
        notes: tx.notes,
        holding: {
          id: tx.holding.id,
          symbol: tx.holding.symbol,
          name: tx.holding.symbolRef.name,
          accountId: tx.holding.accountId,
          accountName: tx.holding.account.name,
        },
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const action = body.action as string | undefined;

    if (action === "opening") {
      const parsed = createOpeningPositionSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
      }
      await createOpeningPosition(userId, parsed.data);
    } else if (action === "transaction") {
      const parsed = createStockTransactionSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
      }
      await createStockTransaction(userId, parsed.data);
    } else {
      return jsonError("Invalid action. Use action: opening or transaction", 422);
    }

    const summary = await getPortfolioSummary(userId);
    return jsonOk(summary, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const body = await request.json();
    const parsed = updatePortfolioHoldingNotesSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    }

    await updatePortfolioHoldingNotes(userId, parsed.data.id, parsed.data.notes);
    const summary = await getPortfolioSummary(userId);
    return jsonOk(summary);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return jsonError("Holding id required", 422);

    await deletePortfolioHolding(userId, id);
    const summary = await getPortfolioSummary(userId);
    return jsonOk({ success: true, summary });
  } catch (error) {
    return handleApiError(error);
  }
}
