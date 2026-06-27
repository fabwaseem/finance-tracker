import { randomUUID } from "crypto";

export function createErrorRef(): string {
  return randomUUID().slice(0, 8).toUpperCase();
}
