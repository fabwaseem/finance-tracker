"use client";

import { useState } from "react";
import {
  Text,
  Group,
  Button,
  SimpleGrid,
  Paper,
  Badge,
  ActionIcon,
  Menu,
  Stack,
  Box,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import Link from "next/link";
import {
  IconPlus,
  IconDots,
  IconPencil,
  IconTrash,
  IconEyeOff,
} from "@tabler/icons-react";
import {
  useAccounts,
  useDeleteAccount,
  useUpdateAccount,
  useCurrencyConversion,
} from "@/hooks/use-finance";
import { AccountFormModal } from "@/components/accounts/account-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { CurrencyBalance } from "@/components/ui/currency-amount";
import { SummaryMetric } from "@/components/ui/money-value";
import { formatCurrency } from "@/lib/utils/currency";
import { ACCOUNT_TYPE_LABELS } from "@/lib/utils/format";
import { dashboardRoutes } from "@/lib/routes";
import type { FinancialAccount } from "@/types";

export default function AccountsPage() {
  const { userCurrency, convert, isLoading: ratesLoading } = useCurrencyConversion();
  const { data: accounts = [], isLoading } = useAccounts();
  const deleteMutation = useDeleteAccount();
  const updateMutation = useUpdateAccount();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<FinancialAccount | null>(null);

  const handleEdit = (account: FinancialAccount) => {
    setEditing(account);
    open();
  };

  const handleCreate = () => {
    setEditing(null);
    open();
  };

  const handleDeactivate = async (account: FinancialAccount) => {
    try {
      await updateMutation.mutateAsync({
        id: account.id,
        isActive: !account.isActive,
      });
      notifications.show({
        title: account.isActive ? "Deactivated" : "Activated",
        message: `Account ${account.isActive ? "deactivated" : "activated"}`,
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    }
  };

  const handleDelete = (account: FinancialAccount) => {
    modals.openConfirmModal({
      title: "Delete Account",
      children: (
        <Text size="sm">
          Are you sure you want to delete &quot;{account.name}&quot;? This only works if
          the account has no transactions.
        </Text>
      ),
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(account.id);
          notifications.show({ title: "Deleted", message: "Account removed", color: "teal" });
        } catch (error) {
          notifications.show({
            title: "Error",
            message: error instanceof Error ? error.message : "Failed",
            color: "red",
          });
        }
      },
    });
  };

  const activeAccounts = accounts.filter((a) => a.isActive);
  const totalConverted = activeAccounts.reduce((sum, account) => {
    const amount = account.effectiveBalance ?? Number(account.balance);
    return sum + convert(amount, account.currency || userCurrency);
  }, 0);
  const hasMultipleCurrencies =
    new Set(activeAccounts.map((a) => a.currency)).size > 1;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Accounts"
        description="Manage your financial accounts"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={handleCreate} fullWidth size="md">
            Add Account
          </Button>
        }
      />

      {!isLoading && activeAccounts.length > 0 && (
        <Paper p="md" radius="lg" className="stat-card" style={{ "--stat-accent": "var(--mantine-color-blue-6)" } as React.CSSProperties}>
          <SummaryMetric
            label="Total Balance"
            amount={totalConverted}
            currency={userCurrency}
            footer={
              hasMultipleCurrencies && !ratesLoading ? (
                <Text size="xs" c="dimmed">
                  Converted to {userCurrency} from {activeAccounts.length} accounts
                </Text>
              ) : undefined
            }
          />
        </Paper>
      )}

      {isLoading ? (
        <Text c="dimmed">Loading accounts...</Text>
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={<IconPlus size={20} />}
          title="No accounts yet"
          description="Create your first account to start tracking balances."
          action={
            <Button onClick={handleCreate} leftSection={<IconPlus size={16} />}>
              Add Account
            </Button>
          }
        />
      ) : (
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing={{ base: "sm", sm: "md" }}>
          {accounts.map((account) => {
            const accountHref = dashboardRoutes.accountDetail(account.id);
            const linkStyle = {
              textDecoration: "none" as const,
              color: "inherit" as const,
              display: "block" as const,
            };

            return (
              <Paper
                key={account.id}
                withBorder
                p="lg"
                radius="lg"
                className="account-card"
                style={{
                  borderTop: `4px solid ${account.color}`,
                  opacity: account.isActive ? 1 : 0.6,
                }}
              >
                <Group justify="space-between" align="flex-start" mb="md" wrap="nowrap">
                  <Box component={Link} href={accountHref} style={{ ...linkStyle, flex: 1, minWidth: 0 }}>
                    <Text fw={600}>{account.name}</Text>
                    <Badge size="sm" variant="light" mt={4}>
                      {ACCOUNT_TYPE_LABELS[account.type] ?? account.type}
                    </Badge>
                  </Box>
                  <Menu shadow="md" width={160}>
                    <Menu.Target>
                      <ActionIcon variant="subtle" color="gray" aria-label="Account actions">
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => handleEdit(account)}
                      >
                        Edit
                      </Menu.Item>
                      <Menu.Item
                        leftSection={<IconEyeOff size={14} />}
                        onClick={() => handleDeactivate(account)}
                      >
                        {account.isActive ? "Deactivate" : "Activate"}
                      </Menu.Item>
                      <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={14} />}
                        onClick={() => handleDelete(account)}
                      >
                        Delete
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>

                <Box component={Link} href={accountHref} style={linkStyle}>
                  <CurrencyBalance
                    amount={Number(account.effectiveBalance ?? account.balance)}
                    currency={account.currency || userCurrency}
                  />
                  {account.type === "INVESTMENT" && (account.portfolioValue ?? 0) > 0 && (
                    <Text size="xs" c="dimmed" mt={4}>
                      Cash {formatCurrency(Number(account.balance), account.currency)} + stocks{" "}
                      {formatCurrency(account.portfolioValue ?? 0, account.currency)}
                    </Text>
                  )}
                  {account.description && (
                    <Text size="xs" c="dimmed" mt="xs">
                      {account.description}
                    </Text>
                  )}
                </Box>
              </Paper>
            );
          })}
        </SimpleGrid>
      )}

      <AccountFormModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(null);
        }}
        account={editing}
      />
    </Stack>
  );
}
