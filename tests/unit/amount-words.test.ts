import { describe, it, expect } from "vitest";
import { formatAmountInWords } from "@/lib/utils/amount-words";

describe("amount-words", () => {
  it("formats PKR with Lac", () => {
    expect(formatAmountInWords(100000, "PKR")).toBe("1 Lac");
  });

  it("formats USD with Thousand", () => {
    expect(formatAmountInWords(5000, "USD")).toBe("5 Thousand");
  });
});
