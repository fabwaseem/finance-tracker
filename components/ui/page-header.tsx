"use client";

import { Group, Stack, Title, Text, Box } from "@mantine/core";
import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <Group
      justify="space-between"
      align="flex-start"
      wrap="wrap"
      gap="md"
      mb="md"
    >
      <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
        <Title order={2} size="h3" style={{ lineHeight: 1.2 }}>
          {title}
        </Title>
        {description && (
          <Text c="dimmed" size="sm">
            {description}
          </Text>
        )}
      </Stack>
      {actions && (
        <Box w={{ base: "100%", xs: "auto" }} style={{ flexShrink: 0 }}>
          {actions}
        </Box>
      )}
    </Group>
  );
}
