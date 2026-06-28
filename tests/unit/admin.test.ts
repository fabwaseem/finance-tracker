import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getAdminEmails, isAdminEmail } from "@/lib/utils/admin";

describe("admin", () => {
  const original = process.env.ADMIN_EMAILS;

  beforeEach(() => {
    process.env.ADMIN_EMAILS = "admin@example.com, owner@test.com";
  });

  afterEach(() => {
    process.env.ADMIN_EMAILS = original;
  });

  it("parses admin emails", () => {
    expect(getAdminEmails()).toEqual(["admin@example.com", "owner@test.com"]);
  });

  it("checks admin email case-insensitively", () => {
    expect(isAdminEmail("Admin@Example.com")).toBe(true);
    expect(isAdminEmail("user@example.com")).toBe(false);
  });
});
