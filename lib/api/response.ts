import { NextResponse } from "next/server";
import { createErrorRef } from "@/lib/api/error-ref";

export function jsonOk<T>(data: T, init?: number | ResponseInit) {
  if (typeof init === "number") {
    return NextResponse.json(data, { status: init });
  }
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400, ref?: string) {
  return NextResponse.json({ error: message, ref }, { status });
}

function getFriendlyErrorMessage(error: Error): string {
  const message = error.message;
  if (message.includes("Unknown argument")) {
    return "The app needs a restart after a database update. Stop and start the dev server, then try again.";
  }
  if (message.includes("Invalid `") && message.includes("invocation")) {
    return "Something went wrong while saving. Please try again.";
  }
  const firstLine = message.split("\n").find((line) => line.trim())?.trim();
  return firstLine || "Something went wrong. Please try again.";
}

export function handleApiError(error: unknown) {
  const ref = createErrorRef();

  if (error instanceof Error) {
    if (error.message === "Unauthorized") {
      return jsonError("Unauthorized", 401, ref);
    }
    if (error.message.includes("Unknown argument") || error.message.includes("Invalid `")) {
      return jsonError(getFriendlyErrorMessage(error), 500, ref);
    }
    return jsonError(getFriendlyErrorMessage(error), 400, ref);
  }

  return jsonError(`Internal server error. Reference: ${ref}`, 500, ref);
}
