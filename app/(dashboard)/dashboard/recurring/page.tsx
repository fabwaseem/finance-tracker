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
import {
  IconPlus,
  IconDots,
  IconPencil,
  IconTrash,
  IconPlayerPlay,
} from "@tabler/icons-react";
import {
  useDeleteRecurring,
  useProcessDueRecurring,
  useRecurringTemplates,
  useUpdateRecurring,
  useUserCurrency,
} from "@/hooks/use-finance";
import { RecurringFormModal } from "@/components/recurring/recurring-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency } from "@/lib/utils/currency";
import {
  RECURRENCE_FREQUENCY_LABELS,
  getRecurringStatus,
} from "@/lib/utils/recurring";
import type { RecurringTemplate } from "@/types";

function getRecurringStatusFromTemplate(template: RecurringTemplate) {
  return getRecurringStatus({
    isActive: template.isActive,
    nextDueDate: new Date(template.nextDueDate),
  });
}

export default function RecurringPage() {
  const { currency } = useUserCurrency();
  const { data: templates = [], isLoading } = useRecurringTemplates();
  const deleteMutation = useDeleteRecurring();
  const updateMutation = useUpdateRecurring();
  const processMutation = useProcessDueRecurring();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<RecurringTemplate | null>(null);

  const handleDelete = (template: RecurringTemplate) => {
    modals.openConfirmModal({
      title: "Delete Recurring Rule",
      children: (
        <Text size="sm">
          Delete recurring rule &quot;{template.description || "Untitled"}&quot;?
        </Text>
      ),
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(template.id);
          notifications.show({
            title: "Deleted",
            message: "Recurring rule removed",
            color: "teal",
          });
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

  const handleToggleActive = async (template: RecurringTemplate) => {
    try {
      await updateMutation.mutateAsync({
        id: template.id,
        isActive: !template.isActive,
      });
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    }
  };

  const handleProcessDue = async () => {
    try {
      const result = await processMutation.mutateAsync();
      notifications.show({
        title: "Processed",
        message:
          result.created > 0
            ? `Created ${result.created} transaction${result.created === 1 ? "" : "s"}`
            : "No due recurring rules right now",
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

  return (
    <Stack gap="lg">
      <PageHeader
        title="Recurring"
        description="Automate income and expenses on a schedule"
        actions={
          <Group gap="sm">
            <Button
              variant="light"
              leftSection={<IconPlayerPlay size={16} />}
              onClick={handleProcessDue}
              loading={processMutation.isPending}
            >
              Process due
            </Button>
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={() => {
                setEditing(null);
                open();
              }}
            >
              Add Rule
            </Button>
          </Group>
        }
      />

      {isLoading ? (
        <Text c="dimmed">Loading...</Text>
      ) : templates.length === 0 ? (
        <EmptyState
          title="No recurring rules yet"
          description="Create rules for rent, salary, subscriptions, and other repeating transactions."
          action={
            <Button leftSection={<IconPlus size={16} />} onClick={open}>
              Add Recurring Rule
            </Button>
          }
        />
      ) : (
        <Stack gap="sm">
          {templates.map((template) => {
            const status = getRecurringStatusFromTemplate(template);
            const accountCurrency = template.account?.currency ?? currency;

            return (
              <Paper key={template.id} p="md" radius="md" withBorder>
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Stack gap={4} style={{ minWidth: 0 }}>
                    <Group gap="xs">
                      <Text fw={600} truncate>
                        {template.description || "Untitled"}
                      </Text>
                      <Badge size="sm" variant="light" color={status.color}>
                        {status.label}
                      </Badge>
                      <Badge size="sm" variant="outline">
                        {template.type}
                      </Badge>
                    </Group>
                    <Text size="sm" c="dimmed">
                      {formatCurrency(Number(template.amount), accountCurrency)} ·{" "}
                      {RECURRENCE_FREQUENCY_LABELS[template.frequency]} ·{" "}
                      {template.account?.name ?? "Account"}
                      {template.category ? ` · ${template.category.name}` : ""}
                    </Text>
                    <Text size="xs" c="dimmed">
                      Next due:{" "}
                      {new Date(template.nextDueDate).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </Text>
                  </Stack>

                  <Group gap="xs" wrap="nowrap">
                    <Switch
                      checked={template.isActive}
                      onChange={() => handleToggleActive(template)}
                      aria-label="Toggle active"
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
                            setEditing(template);
                            open();
                          }}
                        >
                          Edit
                        </Menu.Item>
                        <Menu.Item
                          color="red"
                          leftSection={<IconTrash size={14} />}
                          onClick={() => handleDelete(template)}
                        >
                          Delete
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </Group>
                </Group>
              </Paper>
            );
          })}
        </Stack>
      )}

      <RecurringFormModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(null);
        }}
        template={editing}
      />
    </Stack>
  );
}
