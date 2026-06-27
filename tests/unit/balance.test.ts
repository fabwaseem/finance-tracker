import { describe, it, expect } from "vitest";
import { getBalanceEffects } from "@/lib/services/balance";

describe("balance", () => {
  it("increases account on income", () => {
    const effects = getBalanceEffects("INCOME", 100, "acc1");
    expect(effects).toEqual([{ accountId: "acc1", delta: 100 }]);
  });

  it("handles transfer between accounts", () => {
    const effects = getBalanceEffects("TRANSFER", 50, "acc1", "acc2");
    expect(effects).toEqual([
      { accountId: "acc1", delta: -50 },
      { accountId: "acc2", delta: 50 },
    ]);
  });
});
