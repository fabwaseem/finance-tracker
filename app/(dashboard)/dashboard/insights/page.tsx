"use client";

import { Stack, Paper, Title, Text, SimpleGrid, Badge, Table, Progress, Group } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import { PageHeader } from "@/components/ui/page-header";
import { SummaryMetric } from "@/components/ui/money-value";
import { formatCurrency } from "@/lib/utils/currency";
import { useUserCurrency } from "@/hooks/use-finance";
import { getCurrentMonthYear } from "@/lib/utils/format";
import { ReportBarChart } from "@/components/charts/finance-charts";

type InsightsData = {
  cashFlow: { currentBalance: number; avgDailySpend: number; projectedBalance: number; runLowDate: string | null };
  anomalies: Array<{ message: string; category: string; amount: number }>;
  categoryTrends: Array<{ category: string; changes: Array<{ month: string; amount: number; changePct: number | null }> }>;
  incomeExpenseRatio: Array<{ month: string; ratio: number; income: number; expenses: number }>;
  merchants: Array<{ merchant: string; amount: number; count: number }>;
  fire: { savingsRate: number; netWorth: number; fireNumber: number; yearsToFire: number | null; monthlySavings: number };
  tax: { total: number; count: number; disclaimer: string };
  netWorth: { current: { assets: number; liabilities: number; netWorth: number } };
  yearReview: { year: number; income: number; expenses: number; net: number; transactionCount: number; topCategory: { name: string; amount: number } | null };
};

export default function InsightsPage() {
  const { month, year } = getCurrentMonthYear();
  const { currency } = useUserCurrency();
  const { data, isLoading } = useQuery({
    queryKey: ["insights", month, year],
    queryFn: () => apiFetch<InsightsData>(`/api/insights?month=${month}&year=${year}`),
  });

  return (
    <Stack gap="lg">
      <PageHeader title="Insights" description="Analytics, forecasts, and financial health" />

      {isLoading || !data ? (
        <Text c="dimmed">Loading insights...</Text>
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
            <Paper p="md" radius="lg" withBorder>
              <Text size="xs" c="dimmed">Savings rate</Text>
              <Title order={3}>{data.fire.savingsRate}%</Title>
            </Paper>
            <Paper p="md" radius="lg" withBorder>
              <SummaryMetric
                label="Net worth"
                amount={data.netWorth.current.netWorth}
                currency={currency}
                labelTransform="none"
                amountSize="xl"
              />
            </Paper>
            <Paper p="md" radius="lg" withBorder>
              <SummaryMetric
                label="30-day forecast"
                amount={data.cashFlow.projectedBalance}
                currency={currency}
                labelTransform="none"
                amountSize="xl"
              />
            </Paper>
            <Paper p="md" radius="lg" withBorder>
              <SummaryMetric
                label="FIRE target"
                amount={data.fire.fireNumber}
                currency={currency}
                labelTransform="none"
                amountSize="xl"
              />
            </Paper>
          </SimpleGrid>

          <Paper p="md" radius="lg" withBorder>
            <Title order={4} mb="sm">Cash flow forecast</Title>
            <Text size="sm" c="dimmed" mb="md">
              Avg daily spend {formatCurrency(data.cashFlow.avgDailySpend, currency)}
              {data.cashFlow.runLowDate ? ` · may run low by ${data.cashFlow.runLowDate}` : ""}
            </Text>
            <Progress value={Math.min((data.cashFlow.currentBalance / Math.max(data.fire.fireNumber, 1)) * 100, 100)} size="lg" />
          </Paper>

          <Paper p="md" radius="lg" withBorder>
            <Title order={4} mb="sm">Net worth breakdown</Title>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <SummaryMetric
                label="Assets"
                amount={data.netWorth.current.assets}
                currency={currency}
                labelTransform="none"
                amountSize="md"
              />
              <SummaryMetric
                label="Liabilities"
                amount={data.netWorth.current.liabilities}
                currency={currency}
                labelTransform="none"
                amountSize="md"
              />
              <SummaryMetric
                label="Net worth"
                amount={data.netWorth.current.netWorth}
                currency={currency}
                labelTransform="none"
                amountSize="md"
              />
            </SimpleGrid>
          </Paper>

          {data.categoryTrends.length > 0 && (
            <Paper p="md" radius="lg" withBorder>
              <Title order={4} mb="md">Category trends</Title>
              <Stack gap="md">
                {data.categoryTrends.slice(0, 6).map((trend) => (
                  <div key={trend.category}>
                    <Group justify="space-between" mb={4}>
                      <Text fw={600} size="sm">{trend.category}</Text>
                      <Text size="xs" c="dimmed">
                        Latest: {formatCurrency(trend.changes.at(-1)?.amount ?? 0, currency)}
                      </Text>
                    </Group>
                    <ReportBarChart
                      data={trend.changes.map((c) => ({
                        name: c.month,
                        amount: c.amount,
                        color: "#12b886",
                      }))}
                      currency={currency}
                    />
                  </div>
                ))}
              </Stack>
            </Paper>
          )}

          {data.anomalies.length > 0 && (
            <Paper p="md" radius="lg" withBorder>
              <Title order={4} mb="sm">Spending anomalies</Title>
              <Stack gap="xs">
                {data.anomalies.map((a, i) => (
                  <Badge key={i} color="orange" variant="light" fullWidth>
                    {a.message}: {formatCurrency(a.amount, currency)}
                  </Badge>
                ))}
              </Stack>
            </Paper>
          )}

          <Paper p="md" radius="lg" withBorder>
            <Title order={4} mb="md">Income vs expense ratio</Title>
            <ReportBarChart
              data={data.incomeExpenseRatio.map((r) => ({
                name: r.month,
                amount: r.ratio,
                color: "#228be6",
              }))}
              currency={currency}
            />
          </Paper>

          <Paper p="md" radius="lg" withBorder>
            <Title order={4} mb="md">Top merchants</Title>
            <Table>
              <Table.Thead>
                <Table.Tr><Table.Th>Merchant</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Count</Table.Th></Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.merchants.slice(0, 10).map((m) => (
                  <Table.Tr key={m.merchant}>
                    <Table.Td>{m.merchant}</Table.Td>
                    <Table.Td>{formatCurrency(m.amount, currency)}</Table.Td>
                    <Table.Td>{m.count}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <Paper p="md" radius="lg" withBorder>
            <Title order={4} mb="sm">{data.yearReview.year} in review</Title>
            <Text size="sm">Income {formatCurrency(data.yearReview.income, currency)} · Expenses {formatCurrency(data.yearReview.expenses, currency)}</Text>
            {data.yearReview.topCategory && (
              <Text size="sm" c="dimmed">Top category: {data.yearReview.topCategory.name}</Text>
            )}
          </Paper>

          <Paper p="md" radius="lg" withBorder>
            <Title order={4} mb="sm">Tax deductible summary</Title>
            <Text size="sm">{formatCurrency(data.tax.total, currency)} across {data.tax.count} transactions</Text>
            <Text size="xs" c="dimmed" mt="xs">{data.tax.disclaimer}</Text>
          </Paper>
        </>
      )}
    </Stack>
  );
}
