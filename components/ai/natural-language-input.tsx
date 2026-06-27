"use client";

import { useState } from "react";
import { Textarea, Button, Stack, Text, Alert } from "@mantine/core";
import { IconSparkles } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useParseTransaction, useAiEnabled } from "@/hooks/use-ai";
import type { TransactionDraft } from "@/lib/types/ai";

type NaturalLanguageInputProps = {
  onDraft: (draft: TransactionDraft) => void;
};

export function NaturalLanguageInput({ onDraft }: NaturalLanguageInputProps) {
  const [text, setText] = useState("");
  const parseMutation = useParseTransaction();
  const { aiEnabled } = useAiEnabled();

  const handleParse = async () => {
    if (!text.trim()) return;
    try {
      const result = await parseMutation.mutateAsync(text.trim());
      onDraft(result.draft);
      notifications.show({
        title: "Parsed",
        message: "Review the suggested fields before saving",
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "Parse failed",
        message: error instanceof Error ? error.message : "Could not parse",
        color: "red",
      });
    }
  };

  if (!aiEnabled) {
    return (
      <Alert color="gray" title="AI disabled">
        Enable AI in Settings to use natural language parsing.
      </Alert>
    );
  }

  return (
    <Stack gap="sm">
      <Text size="sm" c="dimmed">
        Describe a transaction in plain language (e.g. &quot;Spent $45 on groceries from checking yesterday&quot;)
      </Text>
      <Textarea
        placeholder="Spent $32.50 on coffee at Starbucks from my credit card"
        value={text}
        onChange={(e) => setText(e.currentTarget.value)}
        minRows={2}
        autosize
      />
      <Button
        leftSection={<IconSparkles size={16} />}
        onClick={handleParse}
        loading={parseMutation.isPending}
        disabled={!text.trim()}
        variant="light"
      >
        Parse with AI
      </Button>
      <Text size="xs" c="dimmed">
        AI suggestions require your confirmation before saving.
      </Text>
    </Stack>
  );
}
