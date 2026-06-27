export type FinancialAccount = {
  id: string;
  name: string;
  type: string;
  balance: number | string;
  currency: string;
  color: string;
  icon: string;
  isActive: boolean;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  color: string;
  icon: string;
  isDefault: boolean;
};

export type Transaction = {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number | string;
  description?: string | null;
  notes?: string | null;
  date: string;
  isRecurring: boolean;
  tags: string[];
  accountId: string;
  categoryId?: string | null;
  toAccountId?: string | null;
  account?: FinancialAccount;
  category?: Category | null;
  toAccount?: FinancialAccount | null;
};

export type Budget = {
  id: string;
  name: string;
  amount: number | string;
  month: number;
  year: number;
  isRecurring: boolean;
  isOverall: boolean;
  scopeKey: string;
  alertAt: number;
  categoryId: string | null;
  category?: Category | null;
  spent?: number;
  remaining?: number;
  percentUsed?: number;
};

export type DashboardData = {
  totalBalance: number;
  income: number;
  expenses: number;
  netCashFlow: number;
  accounts: FinancialAccount[];
  recentTransactions: Transaction[];
  categoryBreakdown: Array<{ name: string; color: string; amount: number }>;
  budgets: Budget[];
  trends: Array<{ month: string; income: number; expenses: number; net: number }>;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  currency: string;
  createdAt?: string;
};

export type PaginatedTransactions = {
  transactions: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
