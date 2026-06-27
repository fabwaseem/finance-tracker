import {
  createChatCompletion,
  createVisionCompletion,
  parseJsonResponse,
} from "@/lib/services/openai";
import type {
  AnomalyAlert,
  BudgetSuggestion,
  CategorySuggestion,
  DuplicateCheck,
  ReceiptData,
  RecurringBillSuggestion,
  SavingsTip,
  TransactionDraft,
  TransactionSummary,
  UserContext,
} from "@/lib/types/ai";
import type { Category } from "@/types";

function contextJson(context: UserContext) {
  return JSON.stringify({
    accounts: context.accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency,
    })),
    categories: context.categories.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
    })),
  });
}

function resolveAccountId(
  draft: TransactionDraft,
  accounts: UserContext["accounts"],
): string | null {
  if (draft.accountId && accounts.some((a) => a.id === draft.accountId)) {
    return draft.accountId;
  }
  if (draft.accountName) {
    const match = accounts.find(
      (a) => a.name.toLowerCase() === draft.accountName!.toLowerCase(),
    );
    if (match) return match.id;
  }
  return accounts[0]?.id ?? null;
}

function resolveCategoryId(
  draft: TransactionDraft,
  categories: UserContext["categories"],
  type: TransactionDraft["type"],
): string | null {
  if (draft.categoryId && categories.some((c) => c.id === draft.categoryId)) {
    return draft.categoryId;
  }
  if (draft.categoryName) {
    const match = categories.find(
      (c) =>
        c.name.toLowerCase() === draft.categoryName!.toLowerCase() &&
        (type === "TRANSFER" || c.type === type),
    );
    if (match) return match.id;
  }
  return null;
}

function normalizeDraft(
  raw: TransactionDraft,
  context: UserContext,
): TransactionDraft {
  const accountId = resolveAccountId(raw, context.accounts);
  const categoryId =
    raw.type === "TRANSFER"
      ? null
      : resolveCategoryId(raw, context.categories, raw.type);
  const toAccountId =
    raw.type === "TRANSFER" && raw.toAccountName
      ? context.accounts.find(
          (a) => a.name.toLowerCase() === raw.toAccountName!.toLowerCase(),
        )?.id ?? raw.toAccountId
      : raw.toAccountId;

  return {
    ...raw,
    accountId,
    categoryId,
    toAccountId: raw.type === "TRANSFER" ? toAccountId ?? null : null,
    amount: Math.abs(Number(raw.amount) || 0),
  };
}

export async function parseNaturalLanguageTransaction(
  text: string,
  userContext: UserContext,
): Promise<TransactionDraft> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `You parse natural language into financial transaction drafts. Use only account and category IDs from the provided context when possible. Return JSON: { "type": "INCOME"|"EXPENSE"|"TRANSFER", "amount": number, "description": string, "notes": string, "date": "ISO date string", "accountId": string|null, "accountName": string, "categoryId": string|null, "categoryName": string, "toAccountId": string|null, "toAccountName": string, "tags": string[], "confidence": 0-1 }. Today is ${new Date().toISOString().split("T")[0]}.`,
      },
      {
        role: "user",
        content: `Context: ${contextJson(userContext)}\n\nParse: "${text}"`,
      },
    ],
  });

  const raw = parseJsonResponse<TransactionDraft>(content);
  return normalizeDraft(raw, userContext);
}

export async function parseBankSms(text: string): Promise<TransactionDraft> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Extract transaction data from bank SMS alerts. Return JSON: { "type": "INCOME"|"EXPENSE"|"TRANSFER", "amount": number, "description": string, "notes": string, "date": "ISO date string", "accountName": string, "categoryName": string, "confidence": 0-1 }. Infer type from debit/credit language.`,
      },
      { role: "user", content: text },
    ],
  });

  const raw = parseJsonResponse<TransactionDraft>(content);
  return { ...raw, amount: Math.abs(Number(raw.amount) || 0) };
}

export async function parseReceiptImage(base64Image: string): Promise<ReceiptData> {
  const content = await createVisionCompletion({
    base64Image,
    prompt: `Extract receipt data. Return JSON: { "merchant": string, "amount": number, "date": "ISO date", "items": [{ "name": string, "amount": number }], "categoryHint": string, "notes": string, "confidence": 0-1 }`,
  });
  return parseJsonResponse<ReceiptData>(content);
}

export async function suggestCategory(
  description: string,
  categories: Pick<Category, "id" | "name" | "type">[],
  pastTransactions: TransactionSummary[],
): Promise<CategorySuggestion> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Suggest the best category for a transaction. Return JSON: { "categoryId": string|null, "categoryName": string, "confidence": 0-1, "reason": string }. Use only provided category IDs.`,
      },
      {
        role: "user",
        content: JSON.stringify({
          description,
          categories,
          recentSimilar: pastTransactions.slice(0, 20),
        }),
      },
    ],
  });
  return parseJsonResponse<CategorySuggestion>(content);
}

export async function detectDuplicates(
  newTransaction: TransactionSummary,
  recentTransactions: TransactionSummary[],
): Promise<DuplicateCheck> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Detect likely duplicate transactions. Return JSON: { "isDuplicate": boolean, "reason": string, "matchingTransactionId": string|null }. Flag duplicates when same amount, similar description, and within 3 days.`,
      },
      {
        role: "user",
        content: JSON.stringify({ newTransaction, recentTransactions }),
      },
    ],
  });
  return parseJsonResponse<DuplicateCheck>(content);
}

export async function chatWithFinance(
  userMessage: string,
  userDataSummary: Record<string, unknown>,
): Promise<string> {
  return createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "You are a helpful personal finance assistant. Answer based on the user's financial data summary. Be concise, practical, and never invent numbers not in the data. Use plain language.",
      },
      {
        role: "user",
        content: `Financial data:\n${JSON.stringify(userDataSummary, null, 2)}\n\nQuestion: ${userMessage}`,
      },
    ],
    temperature: 0.4,
  });
}

export async function generateWeeklySummary(
  userStats: Record<string, unknown>,
): Promise<string> {
  return createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "Write a brief, friendly weekly finance summary (3-5 sentences) highlighting income, spending, trends, and one actionable tip. Use the user's currency from the data.",
      },
      {
        role: "user",
        content: JSON.stringify(userStats),
      },
    ],
    temperature: 0.5,
  });
}

export async function suggestBudgetLimits(
  budgetHistory: Record<string, unknown>,
): Promise<BudgetSuggestion[]> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Analyze budget history and suggest limits. Return JSON: { "suggestions": [{ "categoryId": string|null, "categoryName": string, "suggestedAmount": number, "reason": string }] }`,
      },
      { role: "user", content: JSON.stringify(budgetHistory) },
    ],
  });
  const parsed = parseJsonResponse<{ suggestions: BudgetSuggestion[] }>(content);
  return parsed.suggestions ?? [];
}

export async function generateNarrativeReport(
  monthStats: Record<string, unknown>,
): Promise<string> {
  return createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "Write a narrative monthly financial report (2-3 paragraphs) covering income, expenses, top categories, budget performance, and outlook. Professional but accessible tone.",
      },
      { role: "user", content: JSON.stringify(monthStats) },
    ],
    temperature: 0.5,
  });
}

export async function goalPlanningAssistant(
  goal: Record<string, unknown>,
  income: number,
  expenses: number,
): Promise<string> {
  return createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "Create a practical savings goal plan with timeline, monthly savings target, and 3-4 specific steps. Be realistic based on income and expenses.",
      },
      {
        role: "user",
        content: JSON.stringify({ goal, income, expenses }),
      },
    ],
    temperature: 0.4,
  });
}

const TAX_DISCLAIMER =
  "DISCLAIMER: This is AI-generated information for organizational purposes only and does not constitute tax advice. Consult a qualified tax professional for your specific situation.";

export async function taxPrepSummary(
  transactions: Record<string, unknown>[],
): Promise<string> {
  const summary = await createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "Summarize transactions for tax preparation: group by likely deductible categories, note income sources, and flag items needing documentation. Be factual, not advisory.",
      },
      {
        role: "user",
        content: JSON.stringify({ transactions }),
      },
    ],
    temperature: 0.2,
  });
  return `${summary}\n\n${TAX_DISCLAIMER}`;
}

export async function whatIfSimulator(
  scenario: string,
  data: Record<string, unknown>,
): Promise<string> {
  return createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "Simulate a financial what-if scenario based on the provided data. Explain projected impact on cash flow, savings, and budgets. State assumptions clearly.",
      },
      {
        role: "user",
        content: JSON.stringify({ scenario, data }),
      },
    ],
    temperature: 0.4,
  });
}

export async function detectBills(
  transactions: Record<string, unknown>[],
): Promise<RecurringBillSuggestion[]> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Detect recurring bills from transaction patterns. Return JSON: { "bills": [{ "description": string, "amount": number, "frequency": "DAILY"|"WEEKLY"|"BIWEEKLY"|"MONTHLY"|"YEARLY", "categoryName": string, "confidence": 0-1 }] }`,
      },
      { role: "user", content: JSON.stringify({ transactions }) },
    ],
  });
  const parsed = parseJsonResponse<{ bills: RecurringBillSuggestion[] }>(content);
  return parsed.bills ?? [];
}

export async function detectAnomalies(
  transactions: Record<string, unknown>[],
): Promise<AnomalyAlert[]> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Detect spending anomalies. Return JSON: { "alerts": [{ "title": string, "message": string, "severity": "low"|"medium"|"high", "transactionId": string|null }] }`,
      },
      { role: "user", content: JSON.stringify({ transactions }) },
    ],
  });
  const parsed = parseJsonResponse<{ alerts: AnomalyAlert[] }>(content);
  return parsed.alerts ?? [];
}

export async function detectSavingsOpportunities(
  transactions: Record<string, unknown>[],
): Promise<SavingsTip[]> {
  const content = await createChatCompletion({
    json: true,
    messages: [
      {
        role: "system",
        content: `Find savings opportunities. Return JSON: { "tips": [{ "title": string, "message": string, "estimatedSavings": number|null }] }`,
      },
      { role: "user", content: JSON.stringify({ transactions }) },
    ],
  });
  const parsed = parseJsonResponse<{ tips: SavingsTip[] }>(content);
  return parsed.tips ?? [];
}

export async function cashFlowPrediction(
  balances: Record<string, unknown>,
  recurring: Record<string, unknown>[],
  avgSpend: number,
): Promise<string> {
  return createChatCompletion({
    messages: [
      {
        role: "system",
        content:
          "Forecast cash flow for the next 30 days based on balances, recurring items, and average daily spend. Include projected low point and recommendations.",
      },
      {
        role: "user",
        content: JSON.stringify({ balances, recurring, avgSpend }),
      },
    ],
    temperature: 0.3,
  });
}
