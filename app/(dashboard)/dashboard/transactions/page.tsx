"use client";

import { useState } from "react";
import {
  Title,
  Text,
  Group,
  Button,
  Stack,
  TextInput,
  Select,
  Pagination,
  Paper,
  SimpleGrid,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import {
  useTransactions,
  useDeleteTransaction,
  useAccounts,
  useCategories,
} from "@/hooks/use-finance";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import type { Transaction } from "@/types";

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const filters = {
    page,
    limit: 15,
    ...(search ? { search } : {}),
    ...(type ? { type } : {}),
    ...(accountId ? { accountId } : {}),
    ...(categoryId ? { categoryId } : {}),
  };

  const { data, isLoading } = useTransactions(filters);
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const deleteMutation = useDeleteTransaction();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<Transaction | null>(null);

  const handleEdit = (transaction: Transaction) => {
    setEditing(transaction);
    open();
  };

  const handleDelete = (id: string) => {
    modals.openConfirmModal({
      title: "Delete Transaction",
      children: <Text size="sm">This will reverse the balance effect. Continue?</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(id);
          notifications.show({ title: "Deleted", message: "Transaction removed", color: "teal" });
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

  return (
    <Stack gap="lg">
      <PageHeader
        title="Transactions"
        description="Track all income, expenses, and transfers"
        actions={
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => {
              setEditing(null);
              open();
            }}
            fullWidth
            size="md"
          >
            Add Transaction
          </Button>
        }
      />

      <Paper p={{ base: "sm", sm: "md" }} radius="lg" className="chart-card">
        <Stack gap="sm">
          <TextInput
            placeholder="Search transactions..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value);
              setPage(1);
            }}
          />
          <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
            <Select
              placeholder="Type"
              clearable
              data={[
                { value: "INCOME", label: "Income" },
                { value: "EXPENSE", label: "Expense" },
                { value: "TRANSFER", label: "Transfer" },
              ]}
              value={type}
              onChange={(v) => {
                setType(v);
                setPage(1);
              }}
            />
            <Select
              placeholder="Account"
              clearable
              data={accounts.map((a) => ({ value: a.id, label: a.name }))}
              value={accountId}
              onChange={(v) => {
                setAccountId(v);
                setPage(1);
              }}
            />
            <Select
              placeholder="Category"
              clearable
              data={categories.map((c) => ({ value: c.id, label: c.name }))}
              value={categoryId}
              onChange={(v) => {
                setCategoryId(v);
                setPage(1);
              }}
            />
          </SimpleGrid>
        </Stack>
      </Paper>

      {isLoading ? (
        <Text c="dimmed">Loading transactions...</Text>
      ) : (
        <>
          <TransactionsTable
            transactions={data?.transactions ?? []}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />

          {data && data.pagination.totalPages > 1 && (
            <Group justify="center">
              <Pagination
                total={data.pagination.totalPages}
                value={page}
                onChange={setPage}
              />
            </Group>
          )}
        </>
      )}

      <TransactionFormModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(null);
        }}
        transaction={editing}
      />
    </Stack>
  );
}
