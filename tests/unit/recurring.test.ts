import { describe, it, expect } from "vitest";
import { advanceDueDate } from "@/lib/utils/recurring";

describe("recurring", () => {
  it("advances monthly due date", () => {
    const next = advanceDueDate(new Date("2026-01-15"), "MONTHLY");
    expect(next.getMonth()).toBe(1);
    expect(next.getDate()).toBe(15);
  });
});
