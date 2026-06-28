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
  portfolioValue?: number;
  effectiveBalance?: number;
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  color: string;
  icon: string;
  parentId?: string | null;
  isTaxDeductible?: boolean;
  parent?: Category | null;
  children?: Category[];
};

export type TransactionSplit = {
  id: string;
  transactionId: string;
  categoryId: string;
  amount: number | string;
  category?: Category | null;
};

export type Transaction = {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number | string;
  description?: string | null;
  notes?: string | null;
  merchant?: string | null;
  date: string;
  isRecurring: boolean;
  isTaxDeductible?: boolean;
  tags: string[];
  accountId: string;
  categoryId?: string | null;
  toAccountId?: string | null;
  account?: FinancialAccount;
  category?: Category | null;
  toAccount?: FinancialAccount | null;
  splits?: TransactionSplit[];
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
  rolloverEnabled?: boolean;
  rolledOverAmount?: number | string;
  categoryId: string | null;
  category?: Category | null;
  spent?: number;
  remaining?: number;
  percentUsed?: number;
};

export type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number | string;
  currentAmount: number | string;
  deadline?: string | null;
  color: string;
  accountId?: string | null;
  account?: FinancialAccount | null;
  createdAt: string;
  updatedAt: string;
};

export type Debt = {
  id: string;
  name: string;
  balance: number | string;
  interestRate: number | string;
  minimumPayment: number | string;
  accountId?: string | null;
  account?: FinancialAccount | null;
  createdAt: string;
  updatedAt: string;
};

export type ScheduledTransfer = {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number | string;
  frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";
  nextRunDate: string;
  isActive: boolean;
  fromAccount?: FinancialAccount;
  toAccount?: FinancialAccount;
};

export type AccountReconciliation = {
  id: string;
  accountId: string;
  statementBalance: number | string;
  trackedBalance: number | string;
  notes?: string | null;
  reconciledAt: string;
  account?: FinancialAccount;
};

export type TransactionAttachment = {
  id: string;
  transactionId: string;
  filename: string;
  mimeType: string;
  path?: string | null;
  createdAt: string;
};

export type StockTransaction = {
  id: string;
  type: "OPENING" | "BUY" | "SELL";
  shares: number;
  pricePerShare: number;
  fees: number;
  totalAmount: number;
  date: string;
  notes: string | null;
  holding?: {
    id: string;
    symbol: string;
    name: string;
    accountId: string;
    accountName: string;
  };
};

export type PortfolioHolding = {
  id: string;
  symbol: string;
  name: string;
  sectorName: string | null;
  shares: number;
  avgCost: number;
  price: number;
  marketValue: number;
  costBasis: number;
  gain: number;
  gainPct: number;
  changePct: number;
  accountId: string;
  accountName: string;
  notes: string | null;
  quoteAt: string | null;
  transactions: StockTransaction[];
};

export type PortfolioData = {
  currency: string;
  totalMarketValue: number;
  totalCostBasis: number;
  totalGain: number;
  totalGainPct: number;
  valueInUserCurrency?: number;
  holdings: PortfolioHolding[];
  lastQuoteAt: string | null;
  history: Array<{ date: string; value: number }>;
  investmentAccounts: Array<{ id: string; name: string; balance: number | string; currency: string }>;
  transactions: StockTransaction[];
};

export type DashboardData = {
  totalBalance: number;
  cashTotal: number;
  totalWealth: number;
  income: number;
  expenses: number;
  netCashFlow: number;
  portfolio: PortfolioData;
  accounts: FinancialAccount[];
  recentTransactions: Transaction[];
  categoryBreakdown: Array<{ name: string; color: string; amount: number }>;
  budgets: Budget[];
  upcomingRecurring: RecurringTemplate[];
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

export type RecurringTemplate = {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number | string;
  description?: string | null;
  frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";
  nextDueDate: string;
  isActive: boolean;
  accountId: string;
  categoryId?: string | null;
  account?: FinancialAccount;
  category?: Category | null;
};

export type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
};

export type AccountDetail = FinancialAccount & {
  transactions: Transaction[];
  balanceHistory: Array<{ month: string; balance: number }>;
  cashBalance?: number;
  portfolioValue?: number;
  totalBalance?: number;
};

export type PopularTag = {
  tag: string;
  count: number;
};
