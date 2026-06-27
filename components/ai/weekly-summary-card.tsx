"use client";

import { Paper, Text, Stack, Button, Group, Skeleton, Alert } from "@mantine/core";
import { IconSparkles, IconRefresh } from "@tabler/icons-react";
import { useWeeklySummary, useAiEnabled } from "@/hooks/use-ai";

export function WeeklySummaryCard() {
  const { aiEnabled } = useAiEnabled();
  const { data, isLoading, isError, error, refetch, isFetching } = useWeeklySummary();

  if (!aiEnabled) return null;

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Group justify="space-between" mb="md">
        <Group gap="xs">
          <IconSparkles size={18} color="var(--mantine-color-teal-6)" />
          <Text fw={600} size="lg">
            AI Weekly Summary
          </Text>
        </Group>
        <Button
          variant="subtle"
          size="xs"
          leftSection={<IconRefresh size={14} />}
          onClick={() => void refetch()}
          loading={isFetching}
        >
          Refresh
        </Button>
      </Group>

      {isLoading ? (
        <Stack gap="xs">
          <Skeleton height={12} />
          <Skeleton height={12} />
          <Skeleton height={12} width="80%" />
        </Stack>
      ) : isError ? (
        <Alert color="red" title="Could not load summary">
          {error instanceof Error ? error.message : "Try again later"}
        </Alert>
      ) : (
        <Text size="sm" style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
          {data?.summary}
        </Text>
      )}
    </Paper>
  );
}
