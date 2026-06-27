"use client";

import { useState } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  ActionIcon,
  Menu,
  Badge,
  Table,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconDots, IconPencil, IconTrash } from "@tabler/icons-react";
import {
  useDebts,
  useDeleteDebt,
  useUserCurrency,
} from "@/hooks/use-finance";
import { DebtFormModal } from "@/components/debt/debt-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils/currency";
import type { Debt } from "@/types";

export default function DebtPage() {
  const { currency } = useUserCurrency();
  const { data: debts = [], isLoading } = useDebts();
  const deleteMutation = useDeleteDebt();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<Debt | null>(null);

  const totalBalance = debts.reduce((sum, d) => sum + Number(d.balance), 0);
  const totalMinimum = debts.reduce((sum, d) => sum + Number(d.minimumPayment), 0);

  const handleDelete = (debt: Debt) => {
    modals.openConfirmModal({
      title: "Delete Debt",
      children: <Text size="sm">Delete &quot;{debt.name}&quot;?</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(debt.id);
          notifications.show({ title: "Deleted", message: "Debt removed", color: "teal" });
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
    <>
      <PageHeader
        title="Debt Tracker"
        description="Monitor balances, interest rates, and minimum payments"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={() => { setEditing(null); open(); }}>
            Add Debt
          </Button>
        }
      />

      {debts.length > 0 && (
        <Group mb="lg" grow>
          <Paper p="md" withBorder radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>Total Balance</Text>
            <Text size="xl" fw={700}>{formatCurrency(totalBalance, currency)}</Text>
          </Paper>
          <Paper p="md" withBorder radius="md">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>Monthly Minimums</Text>
            <Text size="xl" fw={700}>{formatCurrency(totalMinimum, currency)}</Text>
          </Paper>
        </Group>
      )}

      {isLoading ? (
        <Text c="dimmed">Loading debts...</Text>
      ) : debts.length === 0 ? (
        <EmptyState
          title="No debts tracked"
          description="Add credit cards, loans, or other liabilities to monitor them here."
          action={
            <Button onClick={() => { setEditing(null); open(); }}>
              Add Debt
            </Button>
          }
        />
      ) : (
        <Paper withBorder radius="md">
          <Table.ScrollContainer minWidth={600}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Name</Table.Th>
                  <Table.Th>Balance</Table.Th>
                  <Table.Th>Rate</Table.Th>
                  <Table.Th>Min Payment</Table.Th>
                  <Table.Th>Account</Table.Th>
                  <Table.Th w={50} />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {debts.map((debt) => (
                  <Table.Tr key={debt.id}>
                    <Table.Td fw={500}>{debt.name}</Table.Td>
                    <Table.Td>{formatCurrency(Number(debt.balance), currency)}</Table.Td>
                    <Table.Td>{Number(debt.interestRate).toFixed(2)}%</Table.Td>
                    <Table.Td>{formatCurrency(Number(debt.minimumPayment), currency)}</Table.Td>
                    <Table.Td>
                      {debt.account ? (
                        <Badge variant="light">{debt.account.name}</Badge>
                      ) : (
                        <Text size="sm" c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Menu position="bottom-end">
                        <Menu.Target>
                          <ActionIcon variant="subtle" color="gray">
                            <IconDots size={16} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item
                            leftSection={<IconPencil size={14} />}
                            onClick={() => { setEditing(debt); open(); }}
                          >
                            Edit
                          </Menu.Item>
                          <Menu.Item
                            color="red"
                            leftSection={<IconTrash size={14} />}
                            onClick={() => handleDelete(debt)}
                          >
                            Delete
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}

      <DebtFormModal opened={opened} onClose={close} debt={editing} />
    </>
  );
}
