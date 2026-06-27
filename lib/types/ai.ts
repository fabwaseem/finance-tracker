import type { Category, FinancialAccount, Transaction } from "@/types";

export type TransactionDraft = {
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number;
  description?: string;
  notes?: string;
  date?: string;
  accountId?: string | null;
  accountName?: string;
  categoryId?: string | null;
  categoryName?: string;
  toAccountId?: string | null;
  toAccountName?: string;
  tags?: string[];
  confidence?: number;
};

export type ReceiptData = {
  merchant?: string;
  amount?: number;
  date?: string;
  items?: Array<{ name: string; amount?: number }>;
  categoryHint?: string;
  notes?: string;
  confidence?: number;
};

export type CategorySuggestion = {
  categoryId: string | null;
  categoryName?: string;
  confidence: number;
  reason?: string;
};

export type DuplicateCheck = {
  isDuplicate: boolean;
  reason?: string;
  matchingTransactionId?: string;
};

export type BudgetSuggestion = {
  categoryId?: string | null;
  categoryName?: string;
  suggestedAmount: number;
  reason: string;
};

export type AnomalyAlert = {
  title: string;
  message: string;
  severity: "low" | "medium" | "high";
  transactionId?: string;
};

export type SavingsTip = {
  title: string;
  message: string;
  estimatedSavings?: number;
};

export type RecurringBillSuggestion = {
  description: string;
  amount: number;
  frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";
  categoryName?: string;
  confidence: number;
};

export type UserContext = {
  accounts: Pick<FinancialAccount, "id" | "name" | "type" | "currency">[];
  categories: Pick<Category, "id" | "name" | "type">[];
};

export type TransactionSummary = Pick<
  Transaction,
  "id" | "type" | "amount" | "description" | "date" | "categoryId" | "accountId"
>;
