"use client";

import { useEffect } from "react";
import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  TextInput,
  Select,
  Button,
  Group,
  Stack,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import { RandomColorInput } from "@/components/ui/random-color-input";
import { notifications } from "@mantine/notifications";
import {
  createSavingsGoalSchema,
  type CreateSavingsGoalInput,
} from "@/lib/validations/savings-goal";
import {
  useAccounts,
  useCreateSavingsGoal,
  useUpdateSavingsGoal,
  useUserCurrency,
} from "@/hooks/use-finance";
import { getCurrencySymbol } from "@/lib/utils/currency";
import type { SavingsGoal } from "@/types";

type SavingsGoalFormModalProps = {
  opened: boolean;
  onClose: () => void;
  goal?: SavingsGoal | null;
};

export function SavingsGoalFormModal({
  opened,
  onClose,
  goal,
}: SavingsGoalFormModalProps) {
  const { currency } = useUserCurrency();
  const createMutation = useCreateSavingsGoal();
  const updateMutation = useUpdateSavingsGoal();
  const { data: accounts = [] } = useAccounts();

  const { reset, control, handleSubmit, formState } = useForm<CreateSavingsGoalInput>({
    resolver: zodResolver(createSavingsGoalSchema) as Resolver<CreateSavingsGoalInput>,
    defaultValues: {
      name: "",
      targetAmount: 0,
      currentAmount: 0,
      deadline: null,
      color: "#40c057",
      accountId: null,
    },
  });

  useEffect(() => {
    if (!opened) return;

    if (goal) {
      reset({
        name: goal.name,
        targetAmount: Number(goal.targetAmount),
        currentAmount: Number(goal.currentAmount),
        deadline: goal.deadline ? new Date(goal.deadline) : null,
        color: goal.color,
        accountId: goal.accountId ?? null,
      });
      return;
    }

    reset({
      name: "",
      targetAmount: 0,
      currentAmount: 0,
      deadline: null,
      color: "#40c057",
      accountId: null,
    });
  }, [opened, goal?.id, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (goal) {
        await updateMutation.mutateAsync({ id: goal.id, ...values });
        notifications.show({ title: "Updated", message: "Savings goal updated", color: "teal" });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({ title: "Created", message: "Savings goal created", color: "teal" });
      }
      onClose();
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Something went wrong",
        color: "red",
      });
    }
  });

  const prefix = `${getCurrencySymbol(currency)} `;

  return (
    <Modal opened={opened} onClose={onClose} title={goal ? "Edit Goal" : "Add Savings Goal"}>
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextInput label="Goal Name" {...field} error={formState.errors.name?.message} />
            )}
          />

          <Group grow>
            <Controller
              name="targetAmount"
              control={control}
              render={({ field }) => (
                <CurrencyAmountInput
                  label="Target Amount"
                  min={0.01}
                  currency={currency}
                  prefix={prefix}
                  value={field.value}
                  onChange={field.onChange}
                  error={formState.errors.targetAmount?.message}
                />
              )}
            />
            <Controller
              name="currentAmount"
              control={control}
              render={({ field }) => (
                <CurrencyAmountInput
                  label="Current Amount"
                  min={0}
                  currency={currency}
                  prefix={prefix}
                  value={field.value ?? 0}
                  onChange={field.onChange}
                />
              )}
            />
          </Group>

          <Controller
            name="deadline"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Deadline"
                clearable
                value={field.value instanceof Date ? field.value : field.value ? new Date(field.value) : null}
                onChange={(value) => field.onChange(value)}
              />
            )}
          />

          <Controller
            name="accountId"
            control={control}
            render={({ field }) => (
              <Select
                label="Linked Account"
                clearable
                data={accounts.filter((a) => a.isActive).map((a) => ({ value: a.id, label: a.name }))}
                value={field.value ?? null}
                onChange={field.onChange}
              />
            )}
          />

          <Controller
            name="color"
            control={control}
            render={({ field }) => <RandomColorInput label="Color" {...field} />}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
              {goal ? "Save Changes" : "Create Goal"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
