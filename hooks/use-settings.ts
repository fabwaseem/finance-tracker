import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import type { TransactionAttachment } from "@/types";

type SessionRow = {
  id: string;
  createdAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
};

type ApiKeyRow = {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  createdAt: string;
};

type ShareLinkRow = {
  id: string;
  token: string;
  type: string;
  expiresAt: string;
  createdAt: string;
  url: string;
};

export function useAttachments(transactionId: string) {
  return useQuery({
    queryKey: ["attachments", transactionId],
    queryFn: () =>
      apiFetch<TransactionAttachment[]>(`/api/attachments?transactionId=${transactionId}`),
    enabled: !!transactionId,
  });
}

export function useCreateAttachment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      transactionId: string;
      filename: string;
      mimeType: string;
      dataUrl: string;
    }) =>
      apiFetch<TransactionAttachment>("/api/attachments", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["attachments", vars.transactionId] });
    },
  });
}

export function useDeleteAttachment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, transactionId }: { id: string; transactionId: string }) =>
      apiFetch(`/api/attachments?id=${id}`, { method: "DELETE" }).then(() => transactionId),
    onSuccess: (transactionId) => {
      queryClient.invalidateQueries({ queryKey: ["attachments", transactionId] });
    },
  });
}

export function useSessions() {
  return useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiFetch<SessionRow[]>("/api/sessions"),
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/sessions?id=${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}

export function useApiKeys() {
  return useQuery({
    queryKey: ["api-keys"],
    queryFn: () => apiFetch<ApiKeyRow[]>("/api/api-keys"),
  });
}

export function useCreateApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      apiFetch<ApiKeyRow & { key: string }>("/api/api-keys", {
        method: "POST",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });
}

export function useDeleteApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/api-keys?id=${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });
}

export function useShareLinks() {
  return useQuery({
    queryKey: ["share-links"],
    queryFn: () => apiFetch<ShareLinkRow[]>("/api/share"),
  });
}

export function useCreateShareLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { type?: string; days?: number }) =>
      apiFetch<ShareLinkRow>("/api/share", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["share-links"] }),
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: (confirmEmail: string) =>
      apiFetch("/api/profile/delete", {
        method: "POST",
        body: JSON.stringify({ confirmEmail }),
      }),
  });
}
