"use client";

import { useState } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Progress,
  Badge,
  ActionIcon,
  Menu,
  SimpleGrid,
  Select,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconDots, IconPencil, IconTrash, IconSparkles } from "@tabler/icons-react";
import { useDeleteBudget, useDashboard, useUserCurrency } from "@/hooks/use-finance";
import { BudgetFormModal } from "@/components/budgets/budget-form-modal";
import { BudgetCoachModal } from "@/components/ai/budget-coach-modal";
import { PageHeader } from "@/components/ui/page-header";
import { formatCurrency } from "@/lib/utils/currency";
import { getCurrentMonthYear, formatMonthYear } from "@/lib/utils/format";
import { getBudgetCategoryLabel } from "@/lib/utils/budget";
import type { Budget } from "@/types";

export default function BudgetsPage() {
  const { month: currentMonth, year: currentYear } = getCurrentMonthYear();
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const { currency } = useUserCurrency();
  const { data: dashboard, isLoading } = useDashboard(month, year);
  const deleteMutation = useDeleteBudget();
  const [opened, { open, close }] = useDisclosure(false);
  const [coachOpened, { open: openCoach, close: closeCoach }] = useDisclosure(false);
  const [editing, setEditing] = useState<Budget | null>(null);

  const budgets = dashboard?.budgets ?? [];

  const handleDelete = (budget: Budget) => {
    modals.openConfirmModal({
      title: "Delete Budget",
      children: (
        <Text size="sm">
          Delete {budget.isRecurring ? "recurring " : ""}budget &quot;{budget.name}&quot;?
        </Text>
      ),
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(budget.id);
          notifications.show({ title: "Deleted", message: "Budget removed", color: "teal" });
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

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
  }));

  return (
    <Stack gap="lg">
      <PageHeader
        title="Budgets"
        description="Set spending limits and track progress"
        actions={
          <Group>
            <Button
              variant="light"
              leftSection={<IconSparkles size={16} />}
              onClick={openCoach}
              size="md"
            >
              AI Coach
            </Button>
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={() => {
                setEditing(null);
                open();
              }}
              size="md"
            >
              Add Budget
            </Button>
          </Group>
        }
      />

      <Paper p={{ base: "sm", sm: "md" }} radius="lg" className="chart-card">
        <Group grow preventGrowOverflow={false} align="flex-end">
          <Select
            label="Month"
            data={months}
            value={String(month)}
            onChange={(v) => setMonth(Number(v))}
            w={160}
          />
          <Select
            label="Year"
            data={Array.from({ length: 5 }, (_, i) => ({
              value: String(currentYear - 2 + i),
              label: String(currentYear - 2 + i),
            }))}
            value={String(year)}
            onChange={(v) => setYear(Number(v))}
            w={120}
          />
        </Group>
      </Paper>

      {isLoading ? (
        <Text c="dimmed">Loading budgets...</Text>
      ) : budgets.length === 0 ? (
        <Paper withBorder p="xl" radius="md">
          <Text c="dimmed" ta="center">
            No budgets for {formatMonthYear(month, year)}. Create one to start tracking.
          </Text>
        </Paper>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }}>
          {budgets.map((budget) => {
            const percent = budget.percentUsed ?? 0;
            const isOverBudget = percent >= 100;
            const isAlert = percent >= budget.alertAt;

            return (
              <Paper key={budget.id} withBorder p="lg" radius="md">
                <Group justify="space-between" mb="md">
                  <div>
                    <Group gap="xs" mb={4}>
                      <Text fw={600}>{budget.name}</Text>
                      {budget.isOverall && (
                        <Badge size="xs" variant="outline" color="blue">
                          Overall
                        </Badge>
                      )}
                      {budget.isRecurring && (
                        <Badge size="xs" variant="outline" color="teal">
                          Recurring
                        </Badge>
                      )}
                    </Group>
                    <Badge size="sm" variant="light">
                      {getBudgetCategoryLabel(budget)}
                    </Badge>
                  </div>
                  <Menu shadow="md" width={140}>
                    <Menu.Target>
                      <ActionIcon variant="subtle" color="gray">
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => {
                          setEditing(budget);
                          open();
                        }}
                      >
                        Edit
                      </Menu.Item>
                      <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={14} />}
                        onClick={() => handleDelete(budget)}
                      >
                        Delete
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>

                <Group justify="space-between" mb="xs">
                  <Text size="sm" c="dimmed">
                    Spent
                  </Text>
                  <Text size="sm" fw={500}>
                    {formatCurrency(budget.spent ?? 0, currency)} /{" "}
                    {formatCurrency(Number(budget.amount), currency)}
                  </Text>
                </Group>

                <Progress
                  value={Math.min(percent, 100)}
                  color={isOverBudget ? "red" : isAlert ? "orange" : "teal"}
                  size="xl"
                  radius="xl"
                  mb="xs"
                />

                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    {percent}% used
                  </Text>
                  <Text size="xs" c={isOverBudget ? "red" : "dimmed"}>
                    {isOverBudget
                      ? "Over budget!"
                      : `${formatCurrency(budget.remaining ?? 0, currency)} remaining`}
                  </Text>
                </Group>
              </Paper>
            );
          })}
        </SimpleGrid>
      )}

      <BudgetFormModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(null);
        }}
        budget={editing}
        defaultMonth={month}
        defaultYear={year}
      />
      <BudgetCoachModal
        opened={coachOpened}
        onClose={closeCoach}
        month={month}
        year={year}
        currency={currency}
      />
    </Stack>
  );
}
