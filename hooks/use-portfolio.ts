import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import type { PortfolioData } from "@/types";
import type {
  CreateOpeningPositionInput,
  CreateStockTransactionInput,
  UpdatePortfolioHoldingNotesInput,
} from "@/lib/validations/portfolio";

export type PsxSymbolSearchResult = {
  symbol: string;
  name: string;
  sectorName: string | null;
  isETF: boolean;
  isDebt: boolean;
};

function invalidatePortfolio(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["portfolio"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  queryClient.invalidateQueries({ queryKey: ["accounts"] });
  queryClient.invalidateQueries({ queryKey: ["insights"] });
}

export function usePortfolio(days = 30) {
  return useQuery({
    queryKey: ["portfolio", days],
    queryFn: () => apiFetch<PortfolioData>(`/api/portfolio?days=${days}`),
  });
}

export function useSearchPsxSymbols(query: string, enabled = true) {
  return useQuery({
    queryKey: ["psx-symbols", query],
    queryFn: () =>
      apiFetch<PsxSymbolSearchResult[]>(
        `/api/psx/symbols?q=${encodeURIComponent(query)}`,
      ),
    enabled: enabled && query.length >= 1,
    staleTime: 60_000,
  });
}

export function useCreateOpeningPosition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOpeningPositionInput) =>
      apiFetch("/api/portfolio", {
        method: "POST",
        body: JSON.stringify({ action: "opening", ...data }),
      }),
    onSuccess: () => invalidatePortfolio(queryClient),
  });
}

export function useCreateStockTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateStockTransactionInput) =>
      apiFetch("/api/portfolio", {
        method: "POST",
        body: JSON.stringify({ action: "transaction", ...data }),
      }),
    onSuccess: () => invalidatePortfolio(queryClient),
  });
}

export function useUpdatePortfolioHoldingNotes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdatePortfolioHoldingNotesInput) =>
      apiFetch("/api/portfolio", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: () => invalidatePortfolio(queryClient),
  });
}

export function useDeletePortfolioHolding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/portfolio?id=${id}`, { method: "DELETE" }),
    onSuccess: () => invalidatePortfolio(queryClient),
  });
}

export function usePsxSyncStatus() {
  return useQuery({
    queryKey: ["psx-sync"],
    queryFn: () =>
      apiFetch<{
        status: string;
        quotesUpserted: number;
        symbolsCount: number;
        startedAt: string;
        finishedAt: string | null;
      } | null>("/api/cron/sync-psx"),
  });
}
