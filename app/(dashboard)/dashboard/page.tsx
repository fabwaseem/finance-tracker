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
  IconChartLine,
} from "@tabler/icons-react";
import Link from "next/link";
import { useDisclosure } from "@mantine/hooks";
import { useDashboard, useUserCurrency } from "@/hooks/use-finance";
import { StatCard, StatsGridSkeleton } from "@/components/ui/stat-card";
import {
  TrendChart,
  CategoryPieChart,
  ChartSkeleton,
} from "@/components/charts/finance-charts";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { WeeklySummaryCard } from "@/components/ai/weekly-summary-card";
import { FinanceChatButton } from "@/components/ai/finance-chat";
import { PageHeader } from "@/components/ui/page-header";
import { SummaryMetric } from "@/components/ui/money-value";
import { formatCurrency } from "@/lib/utils/currency";
import { getCurrentMonthYear, formatMonthYear, formatDate } from "@/lib/utils/format";
import { getBudgetCategoryLabel } from "@/lib/utils/budget";
import { dashboardRoutes } from "@/lib/routes";
import {
  RECURRENCE_FREQUENCY_LABELS,
  getRecurringStatus,
} from "@/lib/utils/recurring";

export default function DashboardPage() {
  const { month, year } = getCurrentMonthYear();
  const { currency } = useUserCurrency();
  const { data, isLoading } = useDashboard(month, year);
  const [opened, { open, close }] = useDisclosure(false);
  const portfolio = data?.portfolio;
  const portfolioHoldings = portfolio?.holdings ?? [];
  const hasPortfolio = portfolioHoldings.length > 0;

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
          <SimpleGrid
            cols={{ base: 1, lg: 2 }}
            spacing={{ base: "sm", sm: "md" }}
          >
            <ChartSkeleton />
            <ChartSkeleton />
          </SimpleGrid>
        </>
      ) : (
        <>
          <SimpleGrid
            cols={{ base: 1, xs: 2, lg: hasPortfolio ? 5 : 4 }}
            spacing={{ base: "sm", sm: "md" }}
          >
            <StatCard
              title="Total Balance"
              amount={data.cashTotal}
              currency={currency}
              icon={<IconWallet size={24} />}
              color="blue"
              subtitle={`${data.accounts.length} active accounts · cash only`}
            />
            {hasPortfolio && (
              <StatCard
                title="Total Wealth"
                amount={data.totalWealth}
                currency={currency}
                icon={<IconChartLine size={24} />}
                color="violet"
                subtitle={`Cash + ${portfolioHoldings.length} PSX stocks`}
              />
            )}
            <StatCard
              title="Income"
              amount={data.income}
              currency={currency}
              icon={<IconTrendingUp size={24} />}
              color="teal"
              subtitle="This month"
            />
            <StatCard
              title="Expenses"
              amount={data.expenses}
              currency={currency}
              icon={<IconTrendingDown size={24} />}
              color="red"
              subtitle="This month"
            />
            <StatCard
              title="Net Cash Flow"
              amount={data.netCashFlow}
              currency={currency}
              icon={<IconScale size={24} />}
              color={data.netCashFlow >= 0 ? "teal" : "red"}
              valueColor={data.netCashFlow >= 0 ? "teal" : "red"}
              subtitle={data.netCashFlow >= 0 ? "Positive" : "Negative"}
            />
          </SimpleGrid>

          {hasPortfolio && portfolio && (
            <Paper
              p={{ base: "md", sm: "lg" }}
              radius="lg"
              className="chart-card"
            >
              <Group justify="space-between" mb="sm">
                <Title order={4} size="h5">
                  PSX Portfolio
                </Title>
                <Button
                  component={Link}
                  href={dashboardRoutes.portfolio}
                  variant="light"
                  size="xs"
                >
                  View portfolio
                </Button>
              </Group>
              <Group gap="xl" align="flex-start">
                <SummaryMetric
                  label="Market value"
                  amount={portfolio.totalMarketValue}
                  currency="PKR"
                  labelTransform="none"
                  amountSize="md"
                />
                <SummaryMetric
                  label="Unrealized P/L"
                  amount={portfolio.totalGain}
                  currency="PKR"
                  labelTransform="none"
                  amountSize="md"
                  amountColor={portfolio.totalGain >= 0 ? "teal" : "red"}
                />
                <SummaryMetric
                  label={`In ${currency}`}
                  amount={portfolio.valueInUserCurrency ?? 0}
                  currency={currency}
                  labelTransform="none"
                  amountSize="md"
                />
              </Group>
            </Paper>
          )}

          <SimpleGrid
            cols={{ base: 1, lg: 2 }}
            spacing={{ base: "sm", sm: "md" }}
          >
            <TrendChart data={data.trends} currency={currency} />
            <CategoryPieChart
              data={data.categoryBreakdown}
              currency={currency}
            />
          </SimpleGrid>

          <WeeklySummaryCard />

          {data.budgets.length > 0 && (
            <Paper
              p={{ base: "md", sm: "lg" }}
              radius="lg"
              className="chart-card"
            >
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
                        (budget.percentUsed ?? 0) >= budget.alertAt
                          ? "red"
                          : "teal"
                      }
                      size="lg"
                      radius="xl"
                    />
                  </div>
                ))}
              </Stack>
            </Paper>
          )}

          {data.upcomingRecurring.length > 0 && (
            <Paper
              p={{ base: "md", sm: "lg" }}
              radius="lg"
              className="chart-card"
            >
              <Group justify="space-between" mb="md">
                <Title order={4} size="h5">
                  Upcoming Recurring
                </Title>
                <Button
                  component={Link}
                  href={dashboardRoutes.recurring}
                  variant="subtle"
                  size="xs"
                >
                  View all
                </Button>
              </Group>
              <Stack gap="sm">
                {data.upcomingRecurring.map((item) => {
                  const status = getRecurringStatus({
                    isActive: item.isActive,
                    nextDueDate: new Date(item.nextDueDate),
                  });
                  const accountCurrency = item.account?.currency ?? currency;

                  return (
                    <Group key={item.id} justify="space-between" wrap="nowrap">
                      <Stack gap={2} style={{ minWidth: 0 }}>
                        <Text size="sm" fw={600} truncate>
                          {item.description || "Untitled"}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {formatCurrency(Number(item.amount), accountCurrency)}{" "}
                          · {RECURRENCE_FREQUENCY_LABELS[item.frequency]}
                        </Text>
                      </Stack>
                      <Stack gap={2} align="flex-end">
                        <Badge size="sm" variant="light" color={status.color}>
                          {status.label}
                        </Badge>
                        <Text size="xs" c="dimmed">
                          {formatDate(item.nextDueDate, {
                            month: "short",
                            day: "numeric",
                          })}
                        </Text>
                      </Stack>
                    </Group>
                  );
                })}
              </Stack>
            </Paper>
          )}

          <div>
            <Title order={4} mb="md" size="h5">
              Recent Transactions
            </Title>
            <TransactionsTable transactions={data.recentTransactions} />
          </div>
        </>
      )}

      <TransactionFormModal opened={opened} onClose={close} />
      <FinanceChatButton />
    </Stack>
  );
}
