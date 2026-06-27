"use client";

import {
  Modal,
  Stack,
  Text,
  Button,
  Paper,
  Group,
  Badge,
  Loader,
  Alert,
} from "@mantine/core";
import { IconSparkles } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useBudgetCoach, useAiEnabled } from "@/hooks/use-ai";
import { formatCurrency } from "@/lib/utils/currency";

type BudgetCoachModalProps = {
  opened: boolean;
  onClose: () => void;
  month: number;
  year: number;
  currency: string;
};

export function BudgetCoachModal({
  opened,
  onClose,
  month,
  year,
  currency,
}: BudgetCoachModalProps) {
  const coachMutation = useBudgetCoach(month, year);
  const { aiEnabled } = useAiEnabled();

  const runCoach = async () => {
    try {
      await coachMutation.mutateAsync();
    } catch (error) {
      notifications.show({
        title: "Coach unavailable",
        message: error instanceof Error ? error.message : "Failed to get suggestions",
        color: "red",
      });
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <IconSparkles size={18} />
          <Text fw={600}>AI Budget Coach</Text>
        </Group>
      }
      size="lg"
    >
      {!aiEnabled ? (
        <Alert color="gray" title="AI disabled">
          Enable AI in Settings to get budget coaching suggestions.
        </Alert>
      ) : (
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            Get personalized budget limit suggestions based on your spending history for{" "}
            {month}/{year}.
          </Text>

          {coachMutation.data?.suggestions.length ? (
            <Stack gap="sm">
              {coachMutation.data.suggestions.map((s, i) => (
                <Paper key={i} withBorder p="md" radius="md">
                  <Group justify="space-between" mb="xs">
                    <Text fw={600}>{s.categoryName ?? "Overall"}</Text>
                    <Badge color="teal" variant="light">
                      {formatCurrency(s.suggestedAmount, currency)}
                    </Badge>
                  </Group>
                  <Text size="sm" c="dimmed">
                    {s.reason}
                  </Text>
                </Paper>
              ))}
            </Stack>
          ) : coachMutation.isPending ? (
            <Group justify="center" py="xl">
              <Loader size="sm" />
              <Text size="sm" c="dimmed">
                Analyzing your budgets...
              </Text>
            </Group>
          ) : null}

          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
            <Button
              leftSection={<IconSparkles size={16} />}
              onClick={() => void runCoach()}
              loading={coachMutation.isPending}
            >
              {coachMutation.data ? "Refresh Suggestions" : "Get Suggestions"}
            </Button>
          </Group>

          <Text size="xs" c="dimmed">
            Suggestions are AI-generated. Review and apply manually to your budgets.
          </Text>
        </Stack>
      )}
    </Modal>
  );
}
