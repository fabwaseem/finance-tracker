import { NextResponse } from "next/server";

export function jsonOk<T>(data: T, init?: number | ResponseInit) {
  if (typeof init === "number") {
    return NextResponse.json(data, { status: init });
  }
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "Unauthorized") {
      return jsonError("Unauthorized", 401);
    }
    return jsonError(error.message, 400);
  }
  return jsonError("Internal server error", 500);
}
