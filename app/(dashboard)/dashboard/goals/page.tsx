"use client";

import { useState } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Progress,
  ActionIcon,
  Menu,
  Badge,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconDots, IconPencil, IconTrash } from "@tabler/icons-react";
import {
  useDeleteSavingsGoal,
  useSavingsGoals,
  useUserCurrency,
} from "@/hooks/use-finance";
import { SavingsGoalFormModal } from "@/components/goals/savings-goal-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AmountInWords } from "@/components/ui/amount-in-words";
import { formatCurrency } from "@/lib/utils/currency";
import type { SavingsGoal } from "@/types";

export default function GoalsPage() {
  const { currency } = useUserCurrency();
  const { data: goals = [], isLoading } = useSavingsGoals();
  const deleteMutation = useDeleteSavingsGoal();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);

  const handleDelete = (goal: SavingsGoal) => {
    modals.openConfirmModal({
      title: "Delete Savings Goal",
      children: <Text size="sm">Delete goal &quot;{goal.name}&quot;?</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(goal.id);
          notifications.show({ title: "Deleted", message: "Goal removed", color: "teal" });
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
        title="Savings Goals"
        description="Track progress toward your financial targets"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={() => { setEditing(null); open(); }}>
            Add Goal
          </Button>
        }
      />

      {isLoading ? (
        <Text c="dimmed">Loading goals...</Text>
      ) : goals.length === 0 ? (
        <EmptyState
          title="No savings goals yet"
          description="Create a goal to track your progress toward a target amount."
          action={
            <Button onClick={() => { setEditing(null); open(); }}>
              Add Goal
            </Button>
          }
        />
      ) : (
        <Stack gap="md">
          {goals.map((goal) => {
            const current = Number(goal.currentAmount);
            const target = Number(goal.targetAmount);
            const percent = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

            return (
              <Paper key={goal.id} p="md" radius="md" withBorder>
                <Group justify="space-between" mb="sm">
                  <Group gap="sm">
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: goal.color,
                      }}
                    />
                    <Text fw={600}>{goal.name}</Text>
                    {goal.deadline && (
                      <Badge variant="light" color="gray">
                        Due {new Date(goal.deadline).toLocaleDateString()}
                      </Badge>
                    )}
                  </Group>
                  <Menu position="bottom-end">
                    <Menu.Target>
                      <ActionIcon variant="subtle" color="gray">
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => { setEditing(goal); open(); }}
                      >
                        Edit
                      </Menu.Item>
                      <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={14} />}
                        onClick={() => handleDelete(goal)}
                      >
                        Delete
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>

                <Group justify="space-between" mb={6} align="flex-end">
                  <Stack gap={2}>
                    <Text size="sm" c="dimmed">
                      {formatCurrency(current, currency)} of {formatCurrency(target, currency)}
                    </Text>
                    <AmountInWords amount={target} currency={currency} />
                  </Stack>
                  <Text size="sm" fw={600}>{percent}%</Text>
                </Group>
                <Progress value={percent} color="teal" size="lg" radius="xl" />
                {goal.account && (
                  <Text size="xs" c="dimmed" mt="xs">
                    Linked to {goal.account.name}
                  </Text>
                )}
              </Paper>
            );
          })}
        </Stack>
      )}

      <SavingsGoalFormModal
        opened={opened}
        onClose={close}
        goal={editing}
      />
    </>
  );
}
