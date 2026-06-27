import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { jsonError, handleApiError } from "@/lib/api/response";
import { prisma } from "@/lib/db/prisma";
import { exportCsv, generateMonthlyReportPdf } from "@/lib/services/import-export";

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session.user.id;
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") as "transactions" | "accounts" | "budgets" | null;
    const format = searchParams.get("format") ?? "csv";
    const month = searchParams.get("month") ? Number(searchParams.get("month")) : undefined;
    const year = searchParams.get("year") ? Number(searchParams.get("year")) : undefined;

    if (!type || !["transactions", "accounts", "budgets"].includes(type)) {
      return jsonError("type must be transactions, accounts, or budgets", 422);
    }

    if (format === "pdf") {
      if (!month || !year) {
        return jsonError("month and year are required for PDF export", 422);
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      const report = await generateMonthlyReportPdf(
        userId,
        month,
        year,
        user?.name ?? "User",
      );

      return new NextResponse(new Uint8Array(report.content), {
        headers: {
          "Content-Type": report.mimeType,
          "Content-Disposition": `attachment; filename="${report.filename}"`,
        },
      });
    }

    if (format !== "csv") {
      return jsonError("format must be csv or pdf", 422);
    }

    const result = await exportCsv(userId, type, month, year);

    return new NextResponse(result.content, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
