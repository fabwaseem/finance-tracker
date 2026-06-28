"use client";

import { useState } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Badge,
  ActionIcon,
  Menu,
  Switch,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconDots, IconPencil, IconTrash } from "@tabler/icons-react";
import {
  useDeleteScheduledTransfer,
  useScheduledTransfers,
  useUpdateScheduledTransfer,
  useUserCurrency,
} from "@/hooks/use-finance";
import { ScheduledTransferFormModal } from "@/components/scheduled-transfers/scheduled-transfer-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils/currency";
import type { ScheduledTransfer } from "@/types";

export default function ScheduledTransfersPage() {
  const { currency } = useUserCurrency();
  const { data: transfers = [], isLoading } = useScheduledTransfers();
  const deleteMutation = useDeleteScheduledTransfer();
  const updateMutation = useUpdateScheduledTransfer();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<ScheduledTransfer | null>(null);

  const handleDelete = (transfer: ScheduledTransfer) => {
    modals.openConfirmModal({
      title: "Delete scheduled transfer",
      children: <Text size="sm">Delete this scheduled transfer?</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(transfer.id);
          notifications.show({ title: "Deleted", message: "Transfer removed", color: "teal" });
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
        title="Scheduled Transfers"
        description="Automate transfers between your accounts"
        actions={
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => {
              setEditing(null);
              open();
            }}
          >
            Add Transfer
          </Button>
        }
      />

      {isLoading ? (
        <Text c="dimmed">Loading...</Text>
      ) : transfers.length === 0 ? (
        <EmptyState
          title="No scheduled transfers"
          description="Set up recurring transfers between accounts, like savings allocations."
          action={
            <Button leftSection={<IconPlus size={16} />} onClick={open}>
              Add Transfer
            </Button>
          }
        />
      ) : (
        <Stack gap="sm">
          {transfers.map((transfer) => (
            <Paper key={transfer.id} p="md" radius="md" withBorder>
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <Stack gap={4} style={{ minWidth: 0 }}>
                  <Group gap="xs">
                    <Text fw={600}>
                      {transfer.fromAccount?.name ?? "From"} → {transfer.toAccount?.name ?? "To"}
                    </Text>
                    <Badge size="sm" variant="light">
                      {transfer.frequency}
                    </Badge>
                  </Group>
                  <Text size="sm" c="dimmed">
                    {formatCurrency(Number(transfer.amount), currency)} · Next:{" "}
                    {new Date(transfer.nextRunDate).toLocaleDateString()}
                  </Text>
                </Stack>
                <Group gap="xs" wrap="nowrap">
                  <Switch
                    checked={transfer.isActive}
                    onChange={async () => {
                      try {
                        await updateMutation.mutateAsync({
                          id: transfer.id,
                          isActive: !transfer.isActive,
                        });
                      } catch (error) {
                        notifications.show({
                          title: "Error",
                          message: error instanceof Error ? error.message : "Failed",
                          color: "red",
                        });
                      }
                    }}
                  />
                  <Menu position="bottom-end">
                    <Menu.Target>
                      <ActionIcon variant="subtle" color="gray">
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => {
                          setEditing(transfer);
                          open();
                        }}
                      >
                        Edit
                      </Menu.Item>
                      <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={14} />}
                        onClick={() => handleDelete(transfer)}
                      >
                        Delete
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>
              </Group>
            </Paper>
          ))}
        </Stack>
      )}

      <ScheduledTransferFormModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(null);
        }}
        transfer={editing}
      />
    </Stack>
  );
}
