"use client";

import {
  Badge,
  Group,
  Text,
  Table,
  ActionIcon,
  Menu,
  Paper,
  Stack,
  Box,
} from "@mantine/core";
import { IconDots, IconPencil, IconTrash } from "@tabler/icons-react";
import { FALLBACK_CURRENCY } from "@/lib/utils/currency";
import {
  formatDate,
  TRANSACTION_TYPE_COLORS,
  TRANSACTION_TYPE_LABELS,
} from "@/lib/utils/format";
import { EmptyState } from "@/components/ui/empty-state";
import { CurrencyAmount } from "@/components/ui/currency-amount";
import { IconArrowsExchange } from "@tabler/icons-react";
import type { Transaction } from "@/types";

type TransactionsTableProps = {
  transactions: Transaction[];
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (id: string) => void;
};

function TransactionActions({
  transaction,
  onEdit,
  onDelete,
}: {
  transaction: Transaction;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (id: string) => void;
}) {
  if (!onEdit && !onDelete) return null;

  return (
    <Menu shadow="md" width={120} position="bottom-end">
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray" aria-label="Transaction actions">
          <IconDots size={16} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {onEdit && (
          <Menu.Item
            leftSection={<IconPencil size={14} />}
            onClick={() => onEdit(transaction)}
          >
            Edit
          </Menu.Item>
        )}
        {onDelete && (
          <Menu.Item
            color="red"
            leftSection={<IconTrash size={14} />}
            onClick={() => onDelete(transaction.id)}
          >
            Delete
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

function TransactionRowContent({
  transaction,
}: {
  transaction: Transaction;
}) {
  const amount = Number(transaction.amount);
  const isIncome = transaction.type === "INCOME";
  const isTransfer = transaction.type === "TRANSFER";
  const accountCurrency = transaction.account?.currency ?? FALLBACK_CURRENCY;

  return (
    <>
      <Text size="sm" fw={600} lineClamp={1}>
        {transaction.description || "—"}
      </Text>
      <Group gap="xs" mt={4} wrap="wrap">
        <Badge size="xs" color={TRANSACTION_TYPE_COLORS[transaction.type]} variant="light">
          {TRANSACTION_TYPE_LABELS[transaction.type]}
        </Badge>
        <Text size="xs" c="dimmed">
          {formatDate(transaction.date)}
        </Text>
      </Group>
      <Group justify="space-between" mt="xs" wrap="nowrap">
        <Text size="xs" c="dimmed" truncate>
          {transaction.category?.name ?? transaction.account?.name ?? "—"}
          {isTransfer && transaction.toAccount && ` → ${transaction.toAccount.name}`}
        </Text>
        <CurrencyAmount
          amount={amount}
          fromCurrency={accountCurrency}
          prefix={isIncome ? "+" : isTransfer ? "" : "-"}
          fw={700}
          c={isIncome ? "teal" : isTransfer ? "blue" : "red"}
        />
      </Group>
    </>
  );
}

export function TransactionsTable({
  transactions,
  onEdit,
  onDelete,
}: TransactionsTableProps) {
  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={<IconArrowsExchange size={24} />}
        title="No transactions yet"
        description="Add your first income, expense, or transfer to start tracking."
      />
    );
  }

  return (
    <>
      <Stack gap="xs" hiddenFrom="md">
        {transactions.map((transaction) => (
          <Paper
            key={transaction.id}
            p="md"
            radius="lg"
            className="transaction-card"
          >
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Box style={{ flex: 1, minWidth: 0 }}>
                <TransactionRowContent transaction={transaction} />
              </Box>
              <TransactionActions
                transaction={transaction}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </Group>
          </Paper>
        ))}
      </Stack>

      <Paper radius="lg" className="chart-card table-scroll" visibleFrom="md">
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Date</Table.Th>
              <Table.Th>Description</Table.Th>
              <Table.Th>Category</Table.Th>
              <Table.Th>Account</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th ta="right">Amount</Table.Th>
              {(onEdit || onDelete) && <Table.Th w={50} />}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {transactions.map((transaction) => {
              const amount = Number(transaction.amount);
              const isIncome = transaction.type === "INCOME";
              const isTransfer = transaction.type === "TRANSFER";
              const accountCurrency = transaction.account?.currency ?? FALLBACK_CURRENCY;

              return (
                <Table.Tr key={transaction.id}>
                  <Table.Td>{formatDate(transaction.date)}</Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={500}>
                      {transaction.description || "—"}
                    </Text>
                    {isTransfer && transaction.toAccount && (
                      <Text size="xs" c="dimmed">
                        → {transaction.toAccount.name}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{transaction.category?.name ?? "—"}</Table.Td>
                  <Table.Td>{transaction.account?.name ?? "—"}</Table.Td>
                  <Table.Td>
                    <Badge
                      color={TRANSACTION_TYPE_COLORS[transaction.type]}
                      variant="light"
                    >
                      {TRANSACTION_TYPE_LABELS[transaction.type]}
                    </Badge>
                  </Table.Td>
                  <Table.Td ta="right">
                    <CurrencyAmount
                      amount={amount}
                      fromCurrency={accountCurrency}
                      prefix={isIncome ? "+" : isTransfer ? "" : "-"}
                      c={isIncome ? "teal" : isTransfer ? "blue" : "red"}
                    />
                  </Table.Td>
                  {(onEdit || onDelete) && (
                    <Table.Td>
                      <TransactionActions
                        transaction={transaction}
                        onEdit={onEdit}
                        onDelete={onDelete}
                      />
                    </Table.Td>
                  )}
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Paper>
    </>
  );
}
