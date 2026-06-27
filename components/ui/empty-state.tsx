"use client";

import { Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Paper withBorder p={{ base: "lg", sm: "xl" }} radius="lg" className="empty-state">
      <Stack align="center" gap="sm">
        {icon && (
          <ThemeIcon size={56} radius="xl" variant="light" color="teal">
            {icon}
          </ThemeIcon>
        )}
        <Text fw={600} size="lg" ta="center">
          {title}
        </Text>
        {description && (
          <Text c="dimmed" size="sm" ta="center" maw={360}>
            {description}
          </Text>
        )}
        {action}
      </Stack>
    </Paper>
  );
}
