import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import type {
  DashboardData,
  FinancialAccount,
  Category,
  Budget,
  PaginatedTransactions,
  UserProfile,
  RecurringTemplate,
  Notification,
  AccountDetail,
  PopularTag,
  SavingsGoal,
  Debt,
  ScheduledTransfer,
  AccountReconciliation,
  TransactionSplit,
} from "@/types";
import type { CreateAccountInput } from "@/lib/validations/account";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import type { CreateCategoryInput } from "@/lib/validations/category";
import type { CreateBudgetInput } from "@/lib/validations/budget";
import type { CreateRecurringInput } from "@/lib/validations/recurring";
import type { CreateSavingsGoalInput } from "@/lib/validations/savings-goal";
import type { CreateDebtInput } from "@/lib/validations/debt";
import type { CreateScheduledTransferInput } from "@/lib/validations/scheduled-transfer";
import type { CreateReconciliationInput } from "@/lib/validations/reconciliation";
import type { UpdateProfileInput } from "@/lib/validations/auth";
import {
  getCurrencySymbol,
  FALLBACK_CURRENCY,
  formatCurrency,
} from "@/lib/utils/currency";
import { convertAmount } from "@/lib/utils/currency-conversion";
import type { ExchangeRates } from "@/lib/utils/currency-conversion";

export type ExchangeRateResponse = {
  base: string;
  date: string;
  rates: ExchangeRates;
  cachedAt: string;
  expiresAt: string;
  updatedAt: string;
};

const EXCHANGE_RATES_STALE_MS = 5 * 60 * 60 * 1000;

export function useExchangeRates() {
  return useQuery({
    queryKey: ["exchange-rates"],
    queryFn: () => apiFetch<ExchangeRateResponse>("/api/exchange-rates"),
    staleTime: EXCHANGE_RATES_STALE_MS,
    gcTime: EXCHANGE_RATES_STALE_MS,
    refetchOnWindowFocus: false,
  });
}

export function useUserCurrency() {
  const { data: profile, isLoading } = useProfile();
  const currency = profile?.currency ?? FALLBACK_CURRENCY;
  return {
    currency,
    symbol: getCurrencySymbol(currency),
    isLoading,
    profile,
  };
}

export function useCurrencyConversion() {
  const {
    currency: userCurrency,
    symbol,
    isLoading: profileLoading,
  } = useUserCurrency();
  const { data: rateData, isLoading: ratesLoading } = useExchangeRates();

  const rates = rateData?.rates;

  const convert = (amount: number, fromCurrency: string) => {
    if (!rates || fromCurrency === userCurrency) return amount;
    return convertAmount(amount, fromCurrency, userCurrency, rates);
  };

  const formatConverted = (amount: number, fromCurrency?: string) => {
    const source = fromCurrency ?? userCurrency;
    const value = convert(amount, source);
    return formatCurrency(value, userCurrency);
  };

  return {
    userCurrency,
    symbol,
    convert,
    formatConverted,
    rates,
    isLoading: profileLoading || ratesLoading,
  };
}

export function useDashboard(month?: number, year?: number) {
  const params = new URLSearchParams();
  if (month) params.set("month", String(month));
  if (year) params.set("year", String(year));

  return useQuery({
    queryKey: ["dashboard", month, year],
    queryFn: async () => {
      const data = await apiFetch<DashboardData>(
        `/api/dashboard?${params.toString()}`,
      );
      return normalizeDashboardData(data);
    },
  });
}

function normalizeDashboardData(data: DashboardData): DashboardData {
  if (
    typeof data.cashTotal === "number" &&
    typeof data.totalWealth === "number" &&
    data.portfolio &&
    Array.isArray(data.portfolio.holdings)
  ) {
    return data;
  }

  const cashTotal = data.cashTotal ?? data.totalBalance ?? 0;
  const portfolioValue = data.portfolio?.valueInUserCurrency ?? 0;

  return {
    ...data,
    cashTotal,
    totalBalance: cashTotal,
    totalWealth: data.totalWealth ?? cashTotal + portfolioValue,
    portfolio: {
      currency: data.portfolio?.currency ?? "PKR",
      totalMarketValue: data.portfolio?.totalMarketValue ?? 0,
      totalCostBasis: data.portfolio?.totalCostBasis ?? 0,
      totalGain: data.portfolio?.totalGain ?? 0,
      totalGainPct: data.portfolio?.totalGainPct ?? 0,
      valueInUserCurrency: data.portfolio?.valueInUserCurrency ?? 0,
      holdings: data.portfolio?.holdings ?? [],
      lastQuoteAt: data.portfolio?.lastQuoteAt ?? null,
      history: data.portfolio?.history ?? [],
      investmentAccounts: data.portfolio?.investmentAccounts ?? [],
      transactions: data.portfolio?.transactions ?? [],
    },
  };
}

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: () => apiFetch<FinancialAccount[]>("/api/accounts"),
  });
}

export function useAccount(id: string) {
  return useQuery({
    queryKey: ["accounts", id],
    queryFn: () => apiFetch<AccountDetail>(`/api/accounts/${id}`),
    enabled: !!id,
  });
}

export function usePopularTags() {
  return useQuery({
    queryKey: ["tags"],
    queryFn: () => apiFetch<PopularTag[]>("/api/tags"),
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () =>
      apiFetch<{ notifications: Notification[]; unreadCount: number }>(
        "/api/notifications",
      ),
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) =>
      apiFetch("/api/notifications", {
        method: "PATCH",
        body: JSON.stringify({ ids }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useCategories(type?: string) {
  const params = type ? `?type=${type}` : "";
  return useQuery({
    queryKey: ["categories", type],
    queryFn: () => apiFetch<Category[]>(`/api/categories${params}`),
  });
}

export function useTransactions(filters?: Record<string, string | number>) {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== "" && value !== undefined) {
        params.set(key, String(value));
      }
    });
  }

  return useQuery({
    queryKey: ["transactions", filters],
    queryFn: () =>
      apiFetch<PaginatedTransactions>(`/api/transactions?${params.toString()}`),
  });
}

export function useBudgets(month?: number, year?: number) {
  const params = new URLSearchParams();
  if (month) params.set("month", String(month));
  if (year) params.set("year", String(year));

  return useQuery({
    queryKey: ["budgets", month, year],
    queryFn: () => apiFetch<Budget[]>(`/api/budgets?${params.toString()}`),
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => apiFetch<UserProfile>("/api/profile"),
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAccountInput) =>
      apiFetch<FinancialAccount>("/api/accounts", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      data: Partial<CreateAccountInput> & { id: string; isActive?: boolean },
    ) =>
      apiFetch<FinancialAccount>("/api/accounts", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/accounts/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTransactionInput) =>
      apiFetch("/api/transactions", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateTransactionInput> & { id: string }) =>
      apiFetch("/api/transactions", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/transactions?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCategoryInput) =>
      apiFetch<Category>("/api/categories", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateCategoryInput> & { id: string }) =>
      apiFetch<Category>("/api/categories", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/categories?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useCreateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBudgetInput) =>
      apiFetch<Budget>("/api/budgets", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateBudgetInput> & { id: string }) =>
      apiFetch<Budget>("/api/budgets", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/budgets?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRecurringTemplates() {
  return useQuery({
    queryKey: ["recurring"],
    queryFn: () => apiFetch<RecurringTemplate[]>("/api/recurring"),
  });
}

export function useCreateRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateRecurringInput) =>
      apiFetch<RecurringTemplate>("/api/recurring", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      data: Partial<CreateRecurringInput> & { id: string; isActive?: boolean },
    ) =>
      apiFetch<RecurringTemplate>("/api/recurring", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/recurring?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useProcessDueRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ processed: number; created: number }>("/api/recurring", {
        method: "POST",
        body: JSON.stringify({ action: "process-due" }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recurring"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateProfileInput) =>
      apiFetch<UserProfile>("/api/profile", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCategoryReport(
  month: number,
  year: number,
  type: "INCOME" | "EXPENSE",
) {
  return useQuery({
    queryKey: ["category-report", month, year, type],
    queryFn: () =>
      apiFetch<
        Array<{
          name: string;
          color: string;
          amount: number;
          count: number;
          percentage: number;
        }>
      >("/api/dashboard", {
        method: "POST",
        body: JSON.stringify({ month, year, type }),
      }),
  });
}

export function useSavingsGoals() {
  return useQuery({
    queryKey: ["savings-goals"],
    queryFn: () => apiFetch<SavingsGoal[]>("/api/savings-goals"),
  });
}

export function useCreateSavingsGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSavingsGoalInput) =>
      apiFetch<SavingsGoal>("/api/savings-goals", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings-goals"] });
    },
  });
}

export function useUpdateSavingsGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateSavingsGoalInput> & { id: string }) =>
      apiFetch<SavingsGoal>("/api/savings-goals", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings-goals"] });
    },
  });
}

export function useDeleteSavingsGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/savings-goals?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["savings-goals"] });
    },
  });
}

export function useDebts() {
  return useQuery({
    queryKey: ["debts"],
    queryFn: () => apiFetch<Debt[]>("/api/debt"),
  });
}

export function useCreateDebt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateDebtInput) =>
      apiFetch<Debt>("/api/debt", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debts"] });
    },
  });
}

export function useUpdateDebt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateDebtInput> & { id: string }) =>
      apiFetch<Debt>("/api/debt", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debts"] });
    },
  });
}

export function useDeleteDebt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/debt?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["debts"] });
    },
  });
}

export function useScheduledTransfers() {
  return useQuery({
    queryKey: ["scheduled-transfers"],
    queryFn: () => apiFetch<ScheduledTransfer[]>("/api/scheduled-transfers"),
  });
}

export function useCreateScheduledTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateScheduledTransferInput) =>
      apiFetch<ScheduledTransfer>("/api/scheduled-transfers", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduled-transfers"] });
    },
  });
}

export function useUpdateScheduledTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      data: Partial<CreateScheduledTransferInput> & {
        id: string;
        isActive?: boolean;
      },
    ) =>
      apiFetch<ScheduledTransfer>("/api/scheduled-transfers", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduled-transfers"] });
    },
  });
}

export function useDeleteScheduledTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/scheduled-transfers?id=${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduled-transfers"] });
    },
  });
}

export function useReconciliations(accountId?: string) {
  const params = accountId ? `?accountId=${accountId}` : "";
  return useQuery({
    queryKey: ["reconciliations", accountId],
    queryFn: () =>
      apiFetch<AccountReconciliation[]>(`/api/reconciliation${params}`),
  });
}

export function useCreateReconciliation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateReconciliationInput) =>
      apiFetch<AccountReconciliation>("/api/reconciliation", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reconciliations"] });
    },
  });
}

export function useTransactionSplits(transactionId: string) {
  return useQuery({
    queryKey: ["transaction-splits", transactionId],
    queryFn: () =>
      apiFetch<TransactionSplit[]>(`/api/transactions/${transactionId}/splits`),
    enabled: !!transactionId,
  });
}

export function useImportTransactions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (csv: string) =>
      apiFetch<{ created: number; skipped: number; skippedDetails: string[] }>(
        "/api/import",
        {
          method: "POST",
          body: JSON.stringify({ csv }),
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useImportOfx() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ofx: string) =>
      apiFetch<{ created: number; skipped: number; skippedDetails: string[] }>(
        "/api/import",
        {
          method: "POST",
          body: JSON.stringify({ ofx }),
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
