"use client";

import { useRef, useState } from "react";
import {
  Button,
  Stack,
  Text,
  Alert,
  Paper,
  Group,
  Badge,
} from "@mantine/core";
import { IconCamera, IconSparkles } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useParseReceipt, useAiEnabled } from "@/hooks/use-ai";
import type { TransactionDraft } from "@/lib/types/ai";
import { formatCurrency } from "@/lib/utils/currency";

type ReceiptUploadProps = {
  onDraft: (draft: TransactionDraft) => void;
  currency?: string;
};

export function ReceiptUpload({ onDraft, currency = "USD" }: ReceiptUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [merchant, setMerchant] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const parseMutation = useParseReceipt();
  const { aiEnabled } = useAiEnabled();

  const handleFile = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setPreview(dataUrl);
      const base64 = dataUrl.split(",")[1];
      if (!base64) return;

      try {
        const result = await parseMutation.mutateAsync(base64);
        setMerchant(result.receipt.merchant ?? null);
        setAmount(result.receipt.amount ?? null);
        onDraft(result.draft);
        notifications.show({
          title: "Receipt scanned",
          message: "Review extracted data before saving",
          color: "teal",
        });
      } catch (error) {
        notifications.show({
          title: "Scan failed",
          message: error instanceof Error ? error.message : "Could not read receipt",
          color: "red",
        });
      }
    };
    reader.readAsDataURL(file);
  };

  if (!aiEnabled) {
    return (
      <Alert color="gray" title="AI disabled">
        Enable AI in Settings to scan receipts.
      </Alert>
    );
  }

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Text fw={600}>Receipt Scanner</Text>
        <Text size="sm" c="dimmed">
          Upload a receipt photo to extract merchant, amount, and date
        </Text>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        <Group>
          <Button
            leftSection={<IconCamera size={16} />}
            onClick={() => inputRef.current?.click()}
            loading={parseMutation.isPending}
            variant="light"
          >
            Upload Receipt
          </Button>
          {merchant && (
            <Badge leftSection={<IconSparkles size={12} />} variant="light" color="teal">
              {merchant}
              {amount != null && ` · ${formatCurrency(amount, currency)}`}
            </Badge>
          )}
        </Group>

        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt="Receipt preview"
            style={{ maxHeight: 120, borderRadius: 8, objectFit: "cover" }}
          />
        )}

        <Text size="xs" c="dimmed">
          Confirm all fields before saving — AI may misread receipts.
        </Text>
      </Stack>
    </Paper>
  );
}
