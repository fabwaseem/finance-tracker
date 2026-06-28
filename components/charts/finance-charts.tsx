"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { Paper, Text, Skeleton, Box } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { formatCurrency, FALLBACK_CURRENCY } from "@/lib/utils/currency";
import { useChartTheme } from "@/hooks/use-chart-theme";

type TrendChartProps = {
  data: Array<{ month: string; income: number; expenses: number; net: number }>;
  currency?: string;
};

export function TrendChart({ data, currency = FALLBACK_CURRENCY }: TrendChartProps) {
  const mounted = useMounted();
  const theme = useChartTheme();

  if (!mounted) {
    return <ChartSkeleton />;
  }

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Text fw={700} mb="md" size="sm">
        Income vs Expenses (6 months)
      </Text>
      <Box h={{ base: 240, sm: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
            <XAxis dataKey="month" tick={{ fill: theme.axis, fontSize: 12 }} />
            <YAxis
              tick={{ fill: theme.axis, fontSize: 11 }}
              tickFormatter={(v) => formatCurrency(v, currency)}
              width={70}
            />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value), currency)}
              contentStyle={{
                background: theme.tooltipBg,
                border: `1px solid ${theme.tooltipBorder}`,
                borderRadius: 8,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area
              type="monotone"
              dataKey="income"
              stackId="1"
              stroke={theme.income}
              fill={theme.income}
              fillOpacity={0.25}
              name="Income"
            />
            <Area
              type="monotone"
              dataKey="expenses"
              stackId="2"
              stroke={theme.expense}
              fill={theme.expense}
              fillOpacity={0.25}
              name="Expenses"
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}

type CategoryPieProps = {
  data: Array<{ name: string; color: string; amount: number }>;
  currency?: string;
  title?: string;
};

export function CategoryPieChart({
  data,
  currency = FALLBACK_CURRENCY,
  title = "Spending by Category",
}: CategoryPieProps) {
  const mounted = useMounted();
  const theme = useChartTheme();

  if (!mounted) {
    return <ChartSkeleton />;
  }

  if (data.length === 0) {
    return (
      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
        <Text fw={700} mb="md" size="sm">
          {title}
        </Text>
        <Text c="dimmed" ta="center" py="xl">
          No expense data for this period
        </Text>
      </Paper>
    );
  }

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Text fw={700} mb="md" size="sm">
        {title}
      </Text>
      <Box h={{ base: 240, sm: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius="75%"
              label={({ name, percent }) =>
                `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
              }
              labelLine={false}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatCurrency(Number(value), currency)}
              contentStyle={{
                background: theme.tooltipBg,
                border: `1px solid ${theme.tooltipBorder}`,
                borderRadius: 8,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}

type ReportBarProps = {
  data: Array<{ name: string; amount: number; color: string }>;
  currency?: string;
  title?: string;
};

export function ReportBarChart({
  data,
  currency = FALLBACK_CURRENCY,
  title = "Category Breakdown",
}: ReportBarProps) {
  const mounted = useMounted();
  const theme = useChartTheme();

  if (!mounted) {
    return <ChartSkeleton />;
  }

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Text fw={700} mb="md" size="sm">
        {title}
      </Text>
      <Box h={{ base: 280, sm: 350 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 4, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: theme.axis, fontSize: 11 }}
              tickFormatter={(v) => formatCurrency(v, currency)}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={90}
              tick={{ fill: theme.axis, fontSize: 11 }}
            />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value), currency)}
              contentStyle={{
                background: theme.tooltipBg,
                border: `1px solid ${theme.tooltipBorder}`,
                borderRadius: 8,
              }}
            />
            <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}

export function ChartSkeleton() {
  return (
    <Paper p="lg" radius="lg" className="chart-card">
      <Skeleton height={18} width="40%" mb="md" radius="sm" />
      <Skeleton height={280} radius="md" />
    </Paper>
  );
}

type BalanceHistoryChartProps = {
  data: Array<{ month: string; balance: number }>;
  currency?: string;
  title?: string;
};

export function BalanceHistoryChart({
  data,
  currency = FALLBACK_CURRENCY,
  title = "Balance History",
}: BalanceHistoryChartProps) {
  const mounted = useMounted();
  const theme = useChartTheme();

  if (!mounted) {
    return <ChartSkeleton />;
  }

  if (data.length === 0) {
    return (
      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
        <Text fw={700} mb="md" size="sm">
          {title}
        </Text>
        <Text c="dimmed" ta="center" py="xl">
          No balance history available
        </Text>
      </Paper>
    );
  }

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Text fw={700} mb="md" size="sm">
        {title}
      </Text>
      <Box h={{ base: 240, sm: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
            <XAxis dataKey="month" tick={{ fill: theme.axis, fontSize: 12 }} />
            <YAxis
              tick={{ fill: theme.axis, fontSize: 11 }}
              tickFormatter={(v) => formatCurrency(v, currency)}
              width={70}
            />
            <Tooltip
              formatter={(value) => formatCurrency(Number(value), currency)}
              contentStyle={{
                background: theme.tooltipBg,
                border: `1px solid ${theme.tooltipBorder}`,
                borderRadius: 8,
              }}
            />
            <Area
              type="monotone"
              dataKey="balance"
              stroke={theme.income}
              fill={theme.income}
              fillOpacity={0.25}
              name="Balance"
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}
