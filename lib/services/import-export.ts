import Papa from "papaparse";
import { jsPDF } from "jspdf";
import { prisma } from "@/lib/db/prisma";
import { createTransaction } from "@/lib/services/transactions";
import { getMonthRange } from "@/lib/utils/format";
import type { CreateTransactionInput } from "@/lib/validations/transaction";

type ExportType = "transactions" | "accounts" | "budgets";

function escapeCsvValue(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escapeCsvValue(row[h])).join(",")),
  ];
  return lines.join("\n");
}


export async function exportCsv(userId: string, type: ExportType, month?: number, year?: number) {
  switch (type) {
    case "transactions": {
      const where: Record<string, unknown> = { userId, deletedAt: null };
      if (month && year) {
        const { start, end } = getMonthRange(month, year);
        where.date = { gte: start, lte: end };
      }

      const transactions = await prisma.transaction.findMany({
        where,
        include: { account: true, category: true, toAccount: true },
        orderBy: { date: "desc" },
      });

      const rows = transactions.map((t) => ({
        id: t.id,
        date: t.date.toISOString().slice(0, 10),
        type: t.type,
        amount: Number(t.amount),
        description: t.description ?? "",
        merchant: t.merchant ?? "",
        account: t.account.name,
        category: t.category?.name ?? "",
        toAccount: t.toAccount?.name ?? "",
        tags: t.tags.join(";"),
        isTaxDeductible: t.isTaxDeductible,
        notes: t.notes ?? "",
      }));

      return { filename: `transactions${month && year ? `-${year}-${month}` : ""}.csv`, content: toCsv(rows) };
    }

    case "accounts": {
      const accounts = await prisma.financialAccount.findMany({
        where: { userId, deletedAt: null },
        orderBy: { name: "asc" },
      });

      const rows = accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance: Number(a.balance),
        currency: a.currency,
        color: a.color,
        icon: a.icon,
        isActive: a.isActive,
        cryptoSymbol: a.cryptoSymbol ?? "",
        description: a.description ?? "",
      }));

      return { filename: "accounts.csv", content: toCsv(rows) };
    }

    case "budgets": {
      const budgets = await prisma.budget.findMany({
        where: { userId },
        include: { category: true },
        orderBy: [{ year: "desc" }, { month: "desc" }, { name: "asc" }],
      });

      const rows = budgets.map((b) => ({
        id: b.id,
        name: b.name,
        amount: Number(b.amount),
        month: b.month,
        year: b.year,
        isRecurring: b.isRecurring,
        isOverall: b.isOverall,
        category: b.category?.name ?? "Overall",
        alertAt: b.alertAt,
        rolloverEnabled: b.rolloverEnabled,
        rolledOverAmount: Number(b.rolledOverAmount),
      }));

      return { filename: "budgets.csv", content: toCsv(rows) };
    }

    default:
      throw new Error("Invalid export type");
  }
}

type CsvTransactionRow = {
  date: string;
  type: string;
  amount: string;
  description?: string;
  account?: string;
  category?: string;
  merchant?: string;
  notes?: string;
};

function parseOfxDate(ofxDate: string): Date {
  const match = ofxDate.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!match) return new Date(ofxDate);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function parseOfxTransactions(content: string): CsvTransactionRow[] {
  const rows: CsvTransactionRow[] = [];
  const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match: RegExpExecArray | null;

  while ((match = stmtTrnRegex.exec(content)) !== null) {
    const block = match[1];
    const amount = block.match(/<TRNAMT>([^<\n]+)/i)?.[1]?.trim();
    const date = block.match(/<DTPOSTED>([^<\n]+)/i)?.[1]?.trim();
    const name = block.match(/<NAME>([^<\n]+)/i)?.[1]?.trim();
    const memo = block.match(/<MEMO>([^<\n]+)/i)?.[1]?.trim();

    if (!amount || !date) continue;

    const numAmount = Number(amount);
    rows.push({
      date: parseOfxDate(date).toISOString().slice(0, 10),
      type: numAmount >= 0 ? "INCOME" : "EXPENSE",
      amount: String(Math.abs(numAmount)),
      description: name || memo || "OFX import",
      merchant: name ?? "",
      notes: memo ?? "",
    });
  }

  return rows;
}

function transactionFingerprint(row: {
  date: string;
  type: string;
  amount: number;
  description?: string;
  accountId: string;
}) {
  return `${row.date}|${row.type}|${row.amount}|${row.accountId}|${(row.description ?? "").toLowerCase()}`;
}

export async function importTransactionsFromCsv(userId: string, csvContent: string) {
  const parsed = Papa.parse<Record<string, string>>(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length) {
    throw new Error(parsed.errors[0]?.message ?? "Invalid CSV");
  }

  const accounts = await prisma.financialAccount.findMany({
    where: { userId, deletedAt: null },
  });
  const accountByName = new Map(accounts.map((a) => [a.name.toLowerCase(), a.id]));
  const defaultAccountId = accounts.find((a) => a.isActive)?.id ?? accounts[0]?.id;

  const categories = await prisma.category.findMany({ where: { userId } });
  const categoryByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

  const existing = await prisma.transaction.findMany({
    where: { userId, deletedAt: null },
    select: { date: true, type: true, amount: true, description: true, accountId: true },
  });
  const existingFingerprints = new Set(
    existing.map((t) =>
      transactionFingerprint({
        date: t.date.toISOString().slice(0, 10),
        type: t.type,
        amount: Number(t.amount),
        description: t.description ?? undefined,
        accountId: t.accountId,
      }),
    ),
  );

  const created: string[] = [];
  const skipped: string[] = [];

  for (const row of parsed.data) {
    const date = row.date?.trim();
    const type = (row.type?.trim().toUpperCase() ?? "EXPENSE") as CreateTransactionInput["type"];
    const amount = Number(row.amount);
    const description = row.description?.trim() || row.merchant?.trim() || undefined;

    if (!date || !amount || Number.isNaN(amount)) {
      skipped.push(`Invalid row: ${JSON.stringify(row)}`);
      continue;
    }

    const accountName = row.account?.trim().toLowerCase();
    const accountId = accountName
      ? accountByName.get(accountName) ?? defaultAccountId
      : defaultAccountId;

    if (!accountId) {
      skipped.push(`No account for row: ${description ?? date}`);
      continue;
    }

    const fingerprint = transactionFingerprint({
      date,
      type,
      amount,
      description,
      accountId,
    });

    if (existingFingerprints.has(fingerprint)) {
      skipped.push(`Duplicate: ${description ?? date}`);
      continue;
    }

    const categoryName = row.category?.trim().toLowerCase();
    const categoryId = categoryName ? categoryByName.get(categoryName) ?? null : null;

    const transaction = await createTransaction(userId, {
      type,
      amount,
      description,
      merchant: row.merchant?.trim() || undefined,
      notes: row.notes?.trim() || undefined,
      date: new Date(date),
      accountId,
      categoryId,
    });

    created.push(transaction.id);
    existingFingerprints.add(fingerprint);
  }

  return { created: created.length, skipped: skipped.length, skippedDetails: skipped.slice(0, 20) };
}

export async function importFromOfx(userId: string, content: string) {
  const rows = parseOfxTransactions(content);
  if (!rows.length) throw new Error("No transactions found in OFX file");

  const csv = Papa.unparse(rows);
  return importTransactionsFromCsv(userId, csv);
}

export async function generateMonthlyReportPdf(
  userId: string,
  month: number,
  year: number,
  userName: string,
) {
  const { start, end } = getMonthRange(month, year);
  const monthLabel = new Date(year, month - 1, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const transactions = await prisma.transaction.findMany({
    where: { userId, deletedAt: null, date: { gte: start, lte: end } },
    include: { category: true },
  });

  const income = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expenses = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const net = income - expenses;

  const categoryMap = new Map<string, { name: string; amount: number }>();
  for (const t of transactions.filter((x) => x.type === "EXPENSE")) {
    const name = t.category?.name ?? "Uncategorized";
    const existing = categoryMap.get(name) ?? { name, amount: 0 };
    existing.amount += Number(t.amount);
    categoryMap.set(name, existing);
  }

  const topCategories = [...categoryMap.values()]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.text("Monthly Financial Report", 20, y);
  y += 10;
  doc.setFontSize(11);
  doc.text(`${userName} — ${monthLabel}`, 20, y);
  y += 15;

  doc.setFontSize(13);
  doc.text("Summary", 20, y);
  y += 8;
  doc.setFontSize(11);
  doc.text(`Income: $${income.toFixed(2)}`, 20, y);
  y += 6;
  doc.text(`Expenses: $${expenses.toFixed(2)}`, 20, y);
  y += 6;
  doc.text(`Net: $${net.toFixed(2)}`, 20, y);
  y += 6;
  doc.text(`Transactions: ${transactions.length}`, 20, y);
  y += 12;

  doc.setFontSize(13);
  doc.text("Top Expense Categories", 20, y);
  y += 8;
  doc.setFontSize(10);

  if (!topCategories.length) {
    doc.text("No expense data for this period.", 20, y);
  } else {
    for (const cat of topCategories) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(`${cat.name}: $${cat.amount.toFixed(2)}`, 24, y);
      y += 6;
    }
  }

  return {
    filename: `report-${year}-${String(month).padStart(2, "0")}.pdf`,
    content: Buffer.from(doc.output("arraybuffer")),
    mimeType: "application/pdf",
  };
}

export async function exportTransactionsCsv(userId: string) {
  const result = await exportCsv(userId, "transactions");
  return result.content;
}
