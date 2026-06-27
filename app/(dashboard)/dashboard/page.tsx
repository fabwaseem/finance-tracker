"use client";

import {
  Text,
  SimpleGrid,
  Button,
  Paper,
  Progress,
  Stack,
  Badge,
  Title,
  Group,
} from "@mantine/core";
import {
  IconWallet,
  IconTrendingUp,
  IconTrendingDown,
  IconScale,
  IconPlus,
} from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import { useDashboard, useUserCurrency } from "@/hooks/use-finance";
import { StatCard, StatsGridSkeleton } from "@/components/ui/stat-card";
import { TrendChart, CategoryPieChart, ChartSkeleton } from "@/components/charts/finance-charts";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { formatCurrency } from "@/lib/utils/currency";
import { getCurrentMonthYear, formatMonthYear } from "@/lib/utils/format";
import { getBudgetCategoryLabel } from "@/lib/utils/budget";

export default function DashboardPage() {
  const { month, year } = getCurrentMonthYear();
  const { currency } = useUserCurrency();
  const { data, isLoading } = useDashboard(month, year);
  const [opened, { open, close }] = useDisclosure(false);

  return (
    <Stack gap="lg">
      <PageHeader
        title="Dashboard"
        description={`${formatMonthYear(month, year)} overview`}
        actions={
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={open}
            fullWidth
            size="md"
          >
            Add Transaction
          </Button>
        }
      />

      {isLoading || !data ? (
        <>
          <StatsGridSkeleton />
          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing={{ base: "sm", sm: "md" }}>
            <ChartSkeleton />
            <ChartSkeleton />
          </SimpleGrid>
        </>
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing={{ base: "sm", sm: "md" }}>
            <StatCard
              title="Total Balance"
              value={formatCurrency(data.totalBalance, currency)}
              icon={<IconWallet size={24} />}
              color="blue"
              subtitle={`${data.accounts.length} active accounts`}
            />
            <StatCard
              title="Income"
              value={formatCurrency(data.income, currency)}
              icon={<IconTrendingUp size={24} />}
              color="teal"
              subtitle="This month"
            />
            <StatCard
              title="Expenses"
              value={formatCurrency(data.expenses, currency)}
              icon={<IconTrendingDown size={24} />}
              color="red"
              subtitle="This month"
            />
            <StatCard
              title="Net Cash Flow"
              value={formatCurrency(data.netCashFlow, currency)}
              icon={<IconScale size={24} />}
              color={data.netCashFlow >= 0 ? "teal" : "red"}
              subtitle={data.netCashFlow >= 0 ? "Positive" : "Negative"}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing={{ base: "sm", sm: "md" }}>
            <TrendChart data={data.trends} currency={currency} />
            <CategoryPieChart data={data.categoryBreakdown} currency={currency} />
          </SimpleGrid>

          {data.budgets.length > 0 && (
            <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
              <Title order={4} mb="md" size="h5">
                Budget Progress
              </Title>
              <Stack gap="md">
                {data.budgets.map((budget) => (
                  <div key={budget.id}>
                    <Stack gap={4} mb={6}>
                      <Group gap="xs">
                        <Badge size="sm" variant="light" w="fit-content">
                          {getBudgetCategoryLabel(budget)}
                        </Badge>
                        {budget.isOverall && (
                          <Badge size="xs" variant="outline" color="blue">
                            Overall
                          </Badge>
                        )}
                        {budget.isRecurring && (
                          <Badge size="xs" variant="outline" color="teal">
                            Recurring
                          </Badge>
                        )}
                      </Group>
                      <Text size="sm" fw={600}>
                        {budget.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {formatCurrency(budget.spent ?? 0, currency)} /{" "}
                        {formatCurrency(Number(budget.amount), currency)}
                      </Text>
                    </Stack>
                    <Progress
                      value={Math.min(budget.percentUsed ?? 0, 100)}
                      color={
                        (budget.percentUsed ?? 0) >= budget.alertAt ? "red" : "teal"
                      }
                      size="lg"
                      radius="xl"
                    />
                  </div>
                ))}
              </Stack>
            </Paper>
          )}

          <div>
            <Title order={4} mb="md" size="h5">
              Recent Transactions
            </Title>
            <TransactionsTable
              transactions={data.recentTransactions}
            />
          </div>
        </>
      )}

      <TransactionFormModal opened={opened} onClose={close} />
    </Stack>
  );
}
