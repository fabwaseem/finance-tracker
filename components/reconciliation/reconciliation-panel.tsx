"use client";

import { useState } from "react";
import {
  Stack,
  Paper,
  Title,
  Text,
  NumberInput,
  Textarea,
  Button,
  Group,
  Table,
  Badge,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  useCreateReconciliation,
  useReconciliations,
  useAccount,
} from "@/hooks/use-finance";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/format";

type ReconciliationPanelProps = {
  accountId: string;
};

export function ReconciliationPanel({ accountId }: ReconciliationPanelProps) {
  const { data: account } = useAccount(accountId);
  const { data: records = [], isLoading } = useReconciliations(accountId);
  const createMutation = useCreateReconciliation();
  const [statementBalance, setStatementBalance] = useState<number | string>("");
  const [notes, setNotes] = useState("");

  const trackedBalance = account ? Number(account.balance) : 0;

  const handleReconcile = async () => {
    const stmt = Number(statementBalance);
    if (Number.isNaN(stmt)) {
      notifications.show({ title: "Error", message: "Enter a valid balance", color: "red" });
      return;
    }

    try {
      await createMutation.mutateAsync({
        accountId,
        statementBalance: stmt,
        trackedBalance,
        notes: notes || undefined,
      });
      notifications.show({ title: "Saved", message: "Reconciliation recorded", color: "teal" });
      setStatementBalance("");
      setNotes("");
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    }
  };

  const diff =
    statementBalance !== "" && !Number.isNaN(Number(statementBalance))
      ? Number(statementBalance) - trackedBalance
      : null;

  return (
    <Paper p="md" radius="lg" withBorder>
      <Title order={4} mb="sm">
        Reconciliation
      </Title>
      <Text size="sm" c="dimmed" mb="md">
        Compare your bank statement balance with the tracked balance in this app.
      </Text>

      <Stack gap="md" mb="lg">
        <Group grow align="flex-start">
          <div>
            <Text size="xs" c="dimmed">
              Tracked balance
            </Text>
            <Text fw={600}>
              {formatCurrency(trackedBalance, account?.currency ?? "USD")}
            </Text>
          </div>
          <NumberInput
            label="Statement balance"
            value={statementBalance}
            onChange={setStatementBalance}
            decimalScale={2}
            fixedDecimalScale
          />
        </Group>
        {diff !== null && (
          <Badge color={diff === 0 ? "teal" : "orange"} variant="light">
            Difference: {formatCurrency(diff, account?.currency ?? "USD")}
          </Badge>
        )}
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          minRows={2}
        />
        <Button onClick={handleReconcile} loading={createMutation.isPending}>
          Record reconciliation
        </Button>
      </Stack>

      {isLoading ? (
        <Text size="sm" c="dimmed">
          Loading history...
        </Text>
      ) : records.length > 0 ? (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Date</Table.Th>
              <Table.Th>Statement</Table.Th>
              <Table.Th>Tracked</Table.Th>
              <Table.Th>Diff</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {records.map((r) => (
              <Table.Tr key={r.id}>
                <Table.Td>{formatDate(r.reconciledAt)}</Table.Td>
                <Table.Td>{formatCurrency(Number(r.statementBalance), account?.currency ?? "USD")}</Table.Td>
                <Table.Td>{formatCurrency(Number(r.trackedBalance), account?.currency ?? "USD")}</Table.Td>
                <Table.Td>
                  {formatCurrency(
                    Number(r.statementBalance) - Number(r.trackedBalance),
                    account?.currency ?? "USD",
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      ) : null}
    </Paper>
  );
}
