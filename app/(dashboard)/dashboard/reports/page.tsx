"use client";

import { useState } from "react";
import {
  Title,
  Text,
  Stack,
  Group,
  Select,
  Paper,
  SimpleGrid,
  Table,
  Badge,
  Anchor,
} from "@mantine/core";
import { useDashboard, useUserCurrency, usePopularTags } from "@/hooks/use-finance";
import { TrendChart, CategoryPieChart, ReportBarChart } from "@/components/charts/finance-charts";
import { PageHeader } from "@/components/ui/page-header";
import { formatCurrency } from "@/lib/utils/currency";
import { getCurrentMonthYear, formatMonthYear } from "@/lib/utils/format";
import { apiFetch } from "@/lib/utils/api";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { dashboardRoutes } from "@/lib/routes";

export default function ReportsPage() {
  const { month: currentMonth, year: currentYear } = getCurrentMonthYear();
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const { currency } = useUserCurrency();
  const { data: dashboard, isLoading } = useDashboard(month, year);
  const { data: popularTags = [] } = usePopularTags();

  const { data: expenseReport = [] } = useQuery({
    queryKey: ["expense-report", month, year],
    queryFn: () =>
      apiFetch<
        Array<{ name: string; color: string; amount: number; count: number; percentage: number }>
      >("/api/dashboard", {
        method: "POST",
        body: JSON.stringify({ month, year, type: "EXPENSE" }),
      }),
  });

  const { data: incomeReport = [] } = useQuery({
    queryKey: ["income-report", month, year],
    queryFn: () =>
      apiFetch<
        Array<{ name: string; color: string; amount: number; count: number; percentage: number }>
      >("/api/dashboard", {
        method: "POST",
        body: JSON.stringify({ month, year, type: "INCOME" }),
      }),
  });

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
  }));

  const totalExpenses = expenseReport.reduce((sum, r) => sum + r.amount, 0);
  const totalIncome = incomeReport.reduce((sum, r) => sum + r.amount, 0);

  return (
    <Stack gap="lg">
      <PageHeader
        title="Reports"
        description="Analyze your financial patterns"
        actions={
          <Group grow preventGrowOverflow={false}>
            <Select
              data={months}
              value={String(month)}
              onChange={(v) => setMonth(Number(v))}
            />
            <Select
              data={Array.from({ length: 5 }, (_, i) => ({
                value: String(currentYear - 2 + i),
                label: String(currentYear - 2 + i),
              }))}
              value={String(year)}
              onChange={(v) => setYear(Number(v))}
            />
          </Group>
        }
      />

      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing={{ base: "sm", sm: "md" }}>
        <Paper p="md" radius="lg" className="stat-card" style={{ "--stat-accent": "var(--mantine-color-teal-6)" } as React.CSSProperties}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Total Income
          </Text>
          <Text fw={700} size="xl" c="teal">
            {formatCurrency(totalIncome, currency)}
          </Text>
          <Text size="xs" c="dimmed">
            {formatMonthYear(month, year)}
          </Text>
        </Paper>
        <Paper p="md" radius="lg" className="stat-card" style={{ "--stat-accent": "var(--mantine-color-red-6)" } as React.CSSProperties}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Total Expenses
          </Text>
          <Text fw={700} size="xl" c="red">
            {formatCurrency(totalExpenses, currency)}
          </Text>
          <Text size="xs" c="dimmed">
            {formatMonthYear(month, year)}
          </Text>
        </Paper>
        <Paper p="md" radius="lg" className="stat-card" style={{ "--stat-accent": "var(--mantine-color-blue-6)" } as React.CSSProperties}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Net Savings
          </Text>
          <Text
            fw={700}
            size="xl"
            c={totalIncome - totalExpenses >= 0 ? "teal" : "red"}
          >
            {formatCurrency(totalIncome - totalExpenses, currency)}
          </Text>
          <Text size="xs" c="dimmed">
            Income minus expenses
          </Text>
        </Paper>
      </SimpleGrid>

      {!isLoading && dashboard && (
        <TrendChart data={dashboard.trends} currency={currency} />
      )}

      <SimpleGrid cols={{ base: 1, lg: 2 }}>
        <CategoryPieChart
          data={expenseReport.map((r) => ({
            name: r.name,
            color: r.color,
            amount: r.amount,
          }))}
          currency={currency}
          title="Expense Distribution"
        />
        <CategoryPieChart
          data={incomeReport.map((r) => ({
            name: r.name,
            color: r.color,
            amount: r.amount,
          }))}
          currency={currency}
          title="Income Distribution"
        />
      </SimpleGrid>

      <ReportBarChart
        data={expenseReport.map((r) => ({
          name: r.name,
          amount: r.amount,
          color: r.color,
        }))}
        currency={currency}
        title="Top Expense Categories"
      />

      {popularTags.length > 0 && (
        <Paper p="md" radius="lg" className="chart-card">
          <Text fw={700} mb="md" size="sm">
            Popular Tags
          </Text>
          <Group gap="xs">
            {popularTags.map((item) => (
              <Anchor
                key={item.tag}
                component={Link}
                href={`${dashboardRoutes.transactions}?tag=${encodeURIComponent(item.tag)}`}
                underline="never"
              >
                <Badge variant="light" size="lg" style={{ cursor: "pointer" }}>
                  {item.tag} ({item.count})
                </Badge>
              </Anchor>
            ))}
          </Group>
        </Paper>
      )}

      <Paper withBorder radius="md" style={{ overflow: "hidden" }}>
        <Text fw={600} p="md" pb={0}>
          Detailed Breakdown
        </Text>
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Category</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th ta="right">Transactions</Table.Th>
              <Table.Th ta="right">Amount</Table.Th>
              <Table.Th ta="right">Share</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {[...expenseReport.map((r) => ({ ...r, reportType: "Expense" as const })),
              ...incomeReport.map((r) => ({ ...r, reportType: "Income" as const })),
            ].map((row) => (
              <Table.Tr key={`${row.reportType}-${row.name}`}>
                <Table.Td>
                  <Group gap="xs">
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        backgroundColor: row.color,
                      }}
                    />
                    {row.name}
                  </Group>
                </Table.Td>
                <Table.Td>{row.reportType}</Table.Td>
                <Table.Td ta="right">{row.count}</Table.Td>
                <Table.Td ta="right">
                  {formatCurrency(row.amount, currency)}
                </Table.Td>
                <Table.Td ta="right">{row.percentage}%</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Paper>
    </Stack>
  );
}
