"use client";

import { useState } from "react";
import {
  Drawer,
  Stack,
  TextInput,
  Button,
  Text,
  Paper,
  ScrollArea,
  ActionIcon,
  Group,
  Alert,
} from "@mantine/core";
import { IconRobot, IconSend } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useFinanceChat, useAiEnabled } from "@/hooks/use-ai";

type Message = { role: "user" | "assistant"; content: string };

type FinanceChatProps = {
  opened: boolean;
  onClose: () => void;
};

export function FinanceChat({ opened, onClose }: FinanceChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const chatMutation = useFinanceChat();
  const { aiEnabled } = useAiEnabled();

  const send = async () => {
    if (!input.trim()) return;
    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

    try {
      const result = await chatMutation.mutateAsync(userMessage);
      setMessages((prev) => [...prev, { role: "assistant", content: result.answer }]);
    } catch (error) {
      notifications.show({
        title: "Chat error",
        message: error instanceof Error ? error.message : "Failed to get response",
        color: "red",
      });
    }
  };

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <IconRobot size={20} />
          <Text fw={600}>Finance Assistant</Text>
        </Group>
      }
      position="right"
      size="md"
    >
      {!aiEnabled ? (
        <Alert color="gray" title="AI disabled">
          Enable AI in Settings to chat with your finance assistant.
        </Alert>
      ) : (
        <Stack h="calc(100vh - 120px)" gap="sm">
          <ScrollArea flex={1} offsetScrollbars>
            <Stack gap="sm" pr="xs">
              {messages.length === 0 && (
                <Text size="sm" c="dimmed" ta="center" py="xl">
                  Ask about your spending, budgets, or financial goals.
                </Text>
              )}
              {messages.map((msg, i) => (
                <Paper
                  key={i}
                  p="sm"
                  radius="md"
                  bg={msg.role === "user" ? "var(--mantine-color-teal-light)" : "var(--mantine-color-gray-light)"}
                >
                  <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                    {msg.content}
                  </Text>
                </Paper>
              ))}
            </Stack>
          </ScrollArea>

          <Group align="flex-end" wrap="nowrap">
            <TextInput
              flex={1}
              placeholder="Ask a question..."
              value={input}
              onChange={(e) => setInput(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <Button
              onClick={() => void send()}
              loading={chatMutation.isPending}
              leftSection={<IconSend size={16} />}
            >
              Send
            </Button>
          </Group>
        </Stack>
      )}
    </Drawer>
  );
}

export function FinanceChatButton() {
  const [opened, setOpened] = useState(false);
  const { aiEnabled } = useAiEnabled();

  if (!aiEnabled) return null;

  return (
    <>
      <ActionIcon
        variant="light"
        color="teal"
        size="lg"
        radius="xl"
        onClick={() => setOpened(true)}
        aria-label="Open finance chat"
        style={{
          position: "fixed",
          bottom: 80,
          right: 24,
          zIndex: 150,
          boxShadow: "var(--mantine-shadow-md)",
        }}
      >
        <IconRobot size={22} />
      </ActionIcon>
      <FinanceChat opened={opened} onClose={() => setOpened(false)} />
    </>
  );
}
