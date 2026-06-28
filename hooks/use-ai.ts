import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import type {
  AnomalyAlert,
  BudgetSuggestion,
  CategorySuggestion,
  DuplicateCheck,
  ReceiptData,
  RecurringBillSuggestion,
  SavingsTip,
  TransactionDraft,
} from "@/lib/types/ai";
import type { UpdatePreferencesInput } from "@/lib/validations/ai";

type AiAction = string;

async function aiPost<T>(body: Record<string, unknown>): Promise<T> {
  return apiFetch<T>("/api/ai", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: ["preferences"],
    queryFn: () =>
      apiFetch<{
        aiEnabled: boolean;
        onboardingCompleted: boolean;
        weeklyDigestEnabled: boolean;
        locale: string;
      }>("/api/preferences"),
  });
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdatePreferencesInput) =>
      apiFetch<{ aiEnabled: boolean }>("/api/preferences", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["preferences"] });
    },
  });
}

export function useAiEnabled() {
  const { data, isLoading } = usePreferences();
  return { aiEnabled: data?.aiEnabled ?? true, isLoading };
}

export function useParseTransaction() {
  return useMutation({
    mutationFn: (text: string) =>
      aiPost<{ draft: TransactionDraft; requiresConfirmation: boolean }>({
        action: "parse-transaction",
        text,
      }),
  });
}

export function useParseSms() {
  return useMutation({
    mutationFn: (text: string) =>
      aiPost<{ draft: TransactionDraft; requiresConfirmation: boolean }>({
        action: "parse-sms",
        text,
      }),
  });
}

export function useParseReceipt() {
  return useMutation({
    mutationFn: (image: string) =>
      aiPost<{
        receipt: ReceiptData;
        draft: TransactionDraft;
        requiresConfirmation: boolean;
      }>({ action: "parse-receipt", image }),
  });
}

export function useSuggestCategory() {
  return useMutation({
    mutationFn: (params: { description: string; type?: string }) =>
      aiPost<CategorySuggestion>({
        action: "suggest-category",
        ...params,
      }),
  });
}

export function useDetectDuplicates() {
  return useMutation({
    mutationFn: (transaction: {
      type: "INCOME" | "EXPENSE" | "TRANSFER";
      amount: number;
      description?: string | null;
      date: string;
      accountId: string;
      categoryId?: string | null;
    }) =>
      aiPost<DuplicateCheck>({
        action: "detect-duplicates",
        transaction,
      }),
  });
}

export function useFinanceChat() {
  return useMutation({
    mutationFn: (message: string) =>
      aiPost<{ answer: string }>({ action: "chat", message }),
  });
}

export function useWeeklySummary() {
  return useQuery({
    queryKey: ["ai", "weekly-summary"],
    queryFn: () => aiPost<{ summary: string }>({ action: "weekly-summary" }),
    staleTime: 60 * 60 * 1000,
  });
}

export function useBudgetCoach(month?: number, year?: number) {
  return useMutation({
    mutationFn: () =>
      aiPost<{ suggestions: BudgetSuggestion[] }>({
        action: "budget-coach",
        ...(month ? { month } : {}),
        ...(year ? { year } : {}),
      }),
  });
}

export function useNarrativeReport() {
  return useMutation({
    mutationFn: (params?: { month?: number; year?: number }) =>
      aiPost<{ report: string }>({
        action: "narrative-report",
        ...params,
      }),
  });
}

export function useGoalPlan() {
  return useMutation({
    mutationFn: (goal: { name: string; targetAmount: number; deadline?: string }) =>
      aiPost<{ plan: string }>({ action: "goal-plan", goal }),
  });
}

export function useTaxPrep() {
  return useMutation({
    mutationFn: (year?: number) =>
      aiPost<{ summary: string }>({
        action: "tax-prep",
        ...(year ? { year } : {}),
      }),
  });
}

export function useWhatIf() {
  return useMutation({
    mutationFn: (scenario: string) =>
      aiPost<{ answer: string }>({ action: "what-if", scenario }),
  });
}

export function useDetectBills() {
  return useMutation({
    mutationFn: () => aiPost<{ bills: RecurringBillSuggestion[] }>({ action: "detect-bills" }),
  });
}

export function useAnomalies() {
  return useMutation({
    mutationFn: () => aiPost<{ alerts: AnomalyAlert[] }>({ action: "anomalies" }),
  });
}

export function useSavingsTips() {
  return useMutation({
    mutationFn: () => aiPost<{ tips: SavingsTip[] }>({ action: "savings-tips" }),
  });
}

export function useCashFlowForecast() {
  return useMutation({
    mutationFn: () => aiPost<{ forecast: string }>({ action: "cash-flow-forecast" }),
  });
}

export type { AiAction };
