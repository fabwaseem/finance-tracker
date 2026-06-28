"use client";

import { use } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Badge,
  Anchor,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPencil, IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useAccount } from "@/hooks/use-finance";
import { AccountFormModal } from "@/components/accounts/account-form-modal";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { BalanceHistoryChart } from "@/components/charts/finance-charts";
import { PageHeader } from "@/components/ui/page-header";
import { CurrencyBalance } from "@/components/ui/currency-amount";
import { formatCurrency } from "@/lib/utils/currency";
import { ACCOUNT_TYPE_LABELS } from "@/lib/utils/format";
import { dashboardRoutes } from "@/lib/routes";
import { ReconciliationPanel } from "@/components/reconciliation/reconciliation-panel";
import type { FinancialAccount } from "@/types";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function AccountDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const { data: account, isLoading } = useAccount(id);
  const [opened, { open, close }] = useDisclosure(false);

  if (isLoading) {
    return <Text c="dimmed">Loading account...</Text>;
  }

  if (!account) {
    return (
      <Stack gap="md">
        <Text c="dimmed">Account not found</Text>
        <Button component={Link} href={dashboardRoutes.accounts} variant="light">
          Back to Accounts
        </Button>
      </Stack>
    );
  }

  const accountForEdit: FinancialAccount = {
    id: account.id,
    name: account.name,
    type: account.type,
    balance: account.balance,
    currency: account.currency,
    color: account.color,
    icon: account.icon,
    isActive: account.isActive,
    description: account.description,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };

  return (
    <Stack gap="lg">
      <PageHeader
        title={account.name}
        description={account.description ?? undefined}
        actions={
          <Group>
            <Button
              component={Link}
              href={dashboardRoutes.accounts}
              variant="default"
              leftSection={<IconArrowLeft size={16} />}
            >
              Back
            </Button>
            <Button leftSection={<IconPencil size={16} />} onClick={open}>
              Edit
            </Button>
          </Group>
        }
      />

      <Paper
        p="lg"
        radius="lg"
        className="stat-card"
        style={{
          "--stat-accent": account.color,
          borderTop: `4px solid ${account.color}`,
        } as React.CSSProperties}
      >
        <Group justify="space-between" mb="md">
          <Badge variant="light">{ACCOUNT_TYPE_LABELS[account.type] ?? account.type}</Badge>
          {!account.isActive && (
            <Badge color="gray" variant="outline">
              Inactive
            </Badge>
          )}
        </Group>
        <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
          {account.type === "INVESTMENT" && (account.portfolioValue ?? 0) > 0
            ? "Total Balance (cash + PSX)"
            : "Current Balance"}
        </Text>
        <CurrencyBalance
          amount={Number(account.totalBalance ?? account.effectiveBalance ?? account.balance)}
          currency={account.currency}
        />
        {account.type === "INVESTMENT" && (account.portfolioValue ?? 0) > 0 && (
          <Text size="sm" c="dimmed" mt="xs">
            Cash {formatCurrency(Number(account.cashBalance ?? account.balance), account.currency)} · Stocks{" "}
            {formatCurrency(account.portfolioValue ?? 0, account.currency)}
          </Text>
        )}
      </Paper>

      <BalanceHistoryChart
        data={account.balanceHistory ?? []}
        currency={account.currency}
        title="Balance History (6 months)"
      />

      <ReconciliationPanel accountId={account.id} />

      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>Recent Transactions</Text>
          <Anchor component={Link} href={`${dashboardRoutes.transactions}?accountId=${account.id}`} size="sm">
            View all
          </Anchor>
        </Group>
        <TransactionsTable transactions={account.transactions ?? []} />
      </Stack>

      <AccountFormModal opened={opened} onClose={close} account={accountForEdit} />
    </Stack>
  );
}
