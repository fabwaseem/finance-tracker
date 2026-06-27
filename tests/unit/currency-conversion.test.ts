import { describe, it, expect } from "vitest";
import { convertAmount } from "@/lib/utils/currency-conversion";

describe("currency-conversion", () => {
  const rates = { USD: 1, EUR: 0.9, PKR: 280 };

  it("converts USD to PKR", () => {
    expect(convertAmount(1, "USD", "PKR", rates)).toBe(280);
  });

  it("returns same amount for same currency", () => {
    expect(convertAmount(100, "USD", "USD", rates)).toBe(100);
  });
});
