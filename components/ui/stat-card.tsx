"use client";

import {
  Paper,
  Text,
  Group,
  ThemeIcon,
  SimpleGrid,
  Skeleton,
  Box,
} from "@mantine/core";
import type { ReactNode } from "react";
import { MoneyValue } from "@/components/ui/money-value";

const accentMap: Record<string, string> = {
  blue: "var(--mantine-color-blue-6)",
  teal: "var(--mantine-color-teal-6)",
  red: "var(--mantine-color-red-6)",
  orange: "var(--mantine-color-orange-6)",
  violet: "var(--mantine-color-violet-6)",
};

type StatCardProps = {
  title: string;
  amount: number;
  currency: string;
  icon: ReactNode;
  color: string;
  subtitle?: string;
  valueColor?: string;
};

export function StatCard({
  title,
  amount,
  currency,
  icon,
  color,
  subtitle,
  valueColor,
}: StatCardProps) {
  return (
    <Paper
      p="lg"
      radius="lg"
      className="stat-card"
      style={{ "--stat-accent": accentMap[color] ?? accentMap.teal } as React.CSSProperties}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Box style={{ minWidth: 0, flex: 1 }}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={700} lh={1.3}>
            {title}
          </Text>
          <Box mt={6}>
            <MoneyValue
              amount={amount}
              currency={currency}
              fw={800}
              size="xl"
              c={valueColor}
              truncate
            />
          </Box>
          {subtitle && (
            <Text size="xs" c="dimmed" mt={6}>
              {subtitle}
            </Text>
          )}
        </Box>
        <ThemeIcon
          color={color}
          variant="light"
          size={48}
          radius="xl"
          style={{ flexShrink: 0 }}
        >
          {icon}
        </ThemeIcon>
      </Group>
    </Paper>
  );
}

export function StatCardSkeleton() {
  return (
    <Paper withBorder p="lg" radius="lg">
      <Skeleton height={14} width="45%" mb="sm" radius="sm" />
      <Skeleton height={32} width="65%" radius="sm" />
    </Paper>
  );
}

export function StatsGridSkeleton() {
  return (
    <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing={{ base: "sm", sm: "md" }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </SimpleGrid>
  );
}
