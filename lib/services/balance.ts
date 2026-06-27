import type { Prisma, TransactionType } from "@/app/generated/prisma/client";

type BalanceEffect = {
  accountId: string;
  delta: number;
};

export function getBalanceEffects(
  type: TransactionType,
  amount: number,
  accountId: string,
  toAccountId?: string | null,
): BalanceEffect[] {
  switch (type) {
    case "INCOME":
      return [{ accountId, delta: amount }];
    case "EXPENSE":
      return [{ accountId, delta: -amount }];
    case "TRANSFER":
      if (!toAccountId) {
        throw new Error("Transfer requires a destination account");
      }
      return [
        { accountId, delta: -amount },
        { accountId: toAccountId, delta: amount },
      ];
    default:
      throw new Error("Invalid transaction type");
  }
}

export function reverseBalanceEffects(effects: BalanceEffect[]): BalanceEffect[] {
  return effects.map((effect) => ({
    accountId: effect.accountId,
    delta: -effect.delta,
  }));
}

export async function applyBalanceEffects(
  tx: Prisma.TransactionClient,
  effects: BalanceEffect[],
) {
  for (const effect of effects) {
    await tx.financialAccount.update({
      where: { id: effect.accountId },
      data: {
        balance: {
          increment: effect.delta,
        },
      },
    });
  }
}
