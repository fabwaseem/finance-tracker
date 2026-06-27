import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import type {
  DashboardData,
  FinancialAccount,
  Category,
  Budget,
  PaginatedTransactions,
  UserProfile,
} from "@/types";
import type { CreateAccountInput } from "@/lib/validations/account";
import type { CreateTransactionInput } from "@/lib/validations/transaction";
import type { CreateCategoryInput } from "@/lib/validations/category";
import type { CreateBudgetInput } from "@/lib/validations/budget";
import type { UpdateProfileInput } from "@/lib/validations/auth";
import { getCurrencySymbol, FALLBACK_CURRENCY, formatCurrency } from "@/lib/utils/currency";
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
  const { currency: userCurrency, symbol, isLoading: profileLoading } = useUserCurrency();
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
    queryFn: () =>
      apiFetch<DashboardData>(`/api/dashboard?${params.toString()}`),
  });
}

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: () => apiFetch<FinancialAccount[]>("/api/accounts"),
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
    },
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateAccountInput> & { id: string; isActive?: boolean }) =>
      apiFetch<FinancialAccount>("/api/accounts", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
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

export function useCategoryReport(month: number, year: number, type: "INCOME" | "EXPENSE") {
  return useQuery({
    queryKey: ["category-report", month, year, type],
    queryFn: () =>
      apiFetch<Array<{ name: string; color: string; amount: number; count: number; percentage: number }>>(
        "/api/dashboard",
        {
          method: "POST",
          body: JSON.stringify({ month, year, type }),
        },
      ),
  });
}
