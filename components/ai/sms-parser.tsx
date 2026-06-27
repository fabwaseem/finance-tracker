"use client";

import { useState } from "react";
import { Textarea, Button, Stack, Text, Alert, Paper } from "@mantine/core";
import { IconMessage } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useParseSms, useAiEnabled } from "@/hooks/use-ai";
import type { TransactionDraft } from "@/lib/types/ai";

type SmsParserProps = {
  onDraft: (draft: TransactionDraft) => void;
};

export function SmsParser({ onDraft }: SmsParserProps) {
  const [text, setText] = useState("");
  const parseMutation = useParseSms();
  const { aiEnabled } = useAiEnabled();

  const handleParse = async () => {
    if (!text.trim()) return;
    try {
      const result = await parseMutation.mutateAsync(text.trim());
      onDraft(result.draft);
      notifications.show({
        title: "SMS parsed",
        message: "Review fields before confirming",
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "Parse failed",
        message: error instanceof Error ? error.message : "Could not parse SMS",
        color: "red",
      });
    }
  };

  if (!aiEnabled) {
    return (
      <Alert color="gray" title="AI disabled">
        Enable AI in Settings to parse bank SMS messages.
      </Alert>
    );
  }

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Text fw={600}>Bank SMS Parser</Text>
        <Text size="sm" c="dimmed">
          Paste a bank alert SMS to extract transaction details
        </Text>
        <Textarea
          placeholder="Your A/C XX1234 debited INR 1,500.00 on 27-Jun-25..."
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          minRows={3}
          autosize
        />
        <Button
          leftSection={<IconMessage size={16} />}
          onClick={handleParse}
          loading={parseMutation.isPending}
          disabled={!text.trim()}
        >
          Parse SMS
        </Button>
      </Stack>
    </Paper>
  );
}
