import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { convertAmount } from "@/lib/utils/currency-conversion";
import { getExchangeRates } from "@/lib/services/exchange-rates";
import { PSX_CURRENCY } from "@/lib/services/portfolio";
import { formatCurrency } from "@/lib/utils/currency";

type TxClient = Prisma.TransactionClient;

export async function assertInvestmentAccount(userId: string, accountId: string) {
  const account = await prisma.financialAccount.findFirst({
    where: { id: accountId, userId, type: "INVESTMENT", isActive: true },
  });
  if (!account) {
    throw new Error(
      "Investment account required. Create an investment account before adding stocks.",
    );
  }
  return account;
}

async function pkrToAccountAmount(amountPkr: number, accountCurrency: string) {
  if (accountCurrency === PSX_CURRENCY) return amountPkr;
  const { rates } = await getExchangeRates();
  return convertAmount(amountPkr, PSX_CURRENCY, accountCurrency, rates);
}

async function debitAccountCash(
  tx: TxClient,
  accountId: string,
  amountPkr: number,
  accountCurrency: string,
) {
  const account = await tx.financialAccount.findUniqueOrThrow({
    where: { id: accountId },
  });
  const debit = await pkrToAccountAmount(amountPkr, accountCurrency);
  const balance = Number(account.balance);

  if (balance < debit) {
    throw new Error(
      `Insufficient cash in investment account. Need ${formatCurrency(debit, accountCurrency)} but only ${formatCurrency(balance, accountCurrency)} available.`,
    );
  }

  await tx.financialAccount.update({
    where: { id: accountId },
    data: { balance: { decrement: debit } },
  });
}

async function creditAccountCash(
  tx: TxClient,
  accountId: string,
  amountPkr: number,
  accountCurrency: string,
) {
  const credit = await pkrToAccountAmount(amountPkr, accountCurrency);
  await tx.financialAccount.update({
    where: { id: accountId },
    data: { balance: { increment: credit } },
  });
}

async function assertValidSymbol(symbol: string) {
  const normalized = symbol.trim().toUpperCase();
  const psxSymbol = await prisma.psxSymbol.findUnique({ where: { symbol: normalized } });
  if (!psxSymbol || psxSymbol.isDebt) {
    throw new Error("Invalid PSX symbol");
  }
  return normalized;
}

async function syncHoldingTotals(tx: TxClient, holdingId: string) {
  const txs = await tx.stockTransaction.findMany({
    where: { holdingId },
    orderBy: { date: "asc" },
  });

  let shares = 0;
  let costBasisTotal = 0;

  for (const row of txs) {
    const txShares = Number(row.shares);
    const price = Number(row.pricePerShare);

    if (row.type === "SELL") {
      if (txShares > shares) {
        throw new Error("Cannot sell more shares than held");
      }
      const avgBefore = shares > 0 ? costBasisTotal / shares : 0;
      costBasisTotal -= txShares * avgBefore;
      shares -= txShares;
    } else {
      shares += txShares;
      costBasisTotal += txShares * price;
    }
  }

  const avgCost = shares > 0 ? costBasisTotal / shares : 0;

  await tx.portfolioHolding.update({
    where: { id: holdingId },
    data: { shares, avgCost },
  });

  return { shares, avgCost };
}

export async function createOpeningPosition(
  userId: string,
  data: {
    symbol: string;
    shares: number;
    avgCost: number;
    accountId: string;
    date?: Date;
    notes?: string | null;
  },
) {
  const symbol = await assertValidSymbol(data.symbol);
  const account = await assertInvestmentAccount(userId, data.accountId);

  const existing = await prisma.portfolioHolding.findUnique({
    where: {
      userId_symbol_accountId: {
        userId,
        symbol,
        accountId: data.accountId,
      },
    },
  });
  if (existing) {
    throw new Error(
      `${symbol} already exists in this account. Use Record Transaction to buy more shares.`,
    );
  }

  const totalAmount = data.shares * data.avgCost;

  return prisma.$transaction(async (tx) => {
    const holding = await tx.portfolioHolding.create({
      data: {
        userId,
        symbol,
        accountId: data.accountId,
        shares: 0,
        avgCost: 0,
        notes: data.notes ?? null,
      },
    });

    await tx.stockTransaction.create({
      data: {
        userId,
        holdingId: holding.id,
        type: "OPENING",
        shares: data.shares,
        pricePerShare: data.avgCost,
        fees: 0,
        totalAmount,
        date: data.date ?? new Date(),
        notes: data.notes ?? null,
      },
    });

    await syncHoldingTotals(tx, holding.id);
    await debitAccountCash(tx, account.id, totalAmount, account.currency);

    return tx.portfolioHolding.findUniqueOrThrow({
      where: { id: holding.id },
      include: { symbolRef: true, account: true, transactions: { orderBy: { date: "desc" } } },
    });
  });
}

export async function createStockTransaction(
  userId: string,
  data: {
    type: "BUY" | "SELL";
    symbol: string;
    accountId: string;
    shares: number;
    pricePerShare: number;
    fees?: number;
    date?: Date;
    notes?: string | null;
  },
) {
  const symbol = await assertValidSymbol(data.symbol);
  const account = await assertInvestmentAccount(userId, data.accountId);
  const fees = data.fees ?? 0;
  const gross = data.shares * data.pricePerShare;

  return prisma.$transaction(async (tx) => {
    let holding = await tx.portfolioHolding.findUnique({
      where: {
        userId_symbol_accountId: { userId, symbol, accountId: data.accountId },
      },
    });

    if (data.type === "BUY") {
      const totalAmount = gross + fees;

      if (!holding) {
        holding = await tx.portfolioHolding.create({
          data: {
            userId,
            symbol,
            accountId: data.accountId,
            shares: 0,
            avgCost: 0,
            notes: null,
          },
        });
      }

      await tx.stockTransaction.create({
        data: {
          userId,
          holdingId: holding.id,
          type: "BUY",
          shares: data.shares,
          pricePerShare: data.pricePerShare,
          fees,
          totalAmount,
          date: data.date ?? new Date(),
          notes: data.notes ?? null,
        },
      });

      await syncHoldingTotals(tx, holding.id);
      await debitAccountCash(tx, account.id, totalAmount, account.currency);
    } else {
      if (!holding) {
        throw new Error(`You do not hold ${symbol} in this account`);
      }

      const currentShares = Number(holding.shares);
      if (data.shares > currentShares) {
        throw new Error(
          `Cannot sell ${data.shares} shares. Only ${currentShares} available.`,
        );
      }

      const totalAmount = Math.max(gross - fees, 0);

      await tx.stockTransaction.create({
        data: {
          userId,
          holdingId: holding.id,
          type: "SELL",
          shares: data.shares,
          pricePerShare: data.pricePerShare,
          fees,
          totalAmount,
          date: data.date ?? new Date(),
          notes: data.notes ?? null,
        },
      });

      await syncHoldingTotals(tx, holding.id);
      await creditAccountCash(tx, account.id, totalAmount, account.currency);
    }

    return tx.portfolioHolding.findUniqueOrThrow({
      where: { id: holding!.id },
      include: { symbolRef: true, account: true, transactions: { orderBy: { date: "desc" } } },
    });
  });
}

export async function listStockTransactions(userId: string, holdingId?: string) {
  return prisma.stockTransaction.findMany({
    where: {
      userId,
      ...(holdingId ? { holdingId } : {}),
    },
    include: {
      holding: { include: { symbolRef: true, account: true } },
    },
    orderBy: { date: "desc" },
  });
}

export async function updatePortfolioHoldingNotes(
  userId: string,
  id: string,
  notes: string | null,
) {
  const holding = await prisma.portfolioHolding.findFirst({ where: { id, userId } });
  if (!holding) throw new Error("Holding not found");

  return prisma.portfolioHolding.update({
    where: { id },
    data: { notes },
    include: { symbolRef: true, account: true },
  });
}

export async function deletePortfolioHolding(userId: string, id: string) {
  const holding = await prisma.portfolioHolding.findFirst({
    where: { id, userId },
    include: { transactions: true },
  });
  if (!holding) throw new Error("Holding not found");

  if (Number(holding.shares) > 0) {
    throw new Error("Sell all shares before removing this holding");
  }

  await prisma.portfolioHolding.delete({ where: { id } });
}

export async function listInvestmentAccounts(userId: string) {
  return prisma.financialAccount.findMany({
    where: { userId, type: "INVESTMENT", isActive: true },
    orderBy: { name: "asc" },
  });
}
