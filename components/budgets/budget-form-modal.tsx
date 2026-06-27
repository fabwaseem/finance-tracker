"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  TextInput,
  Select,
  NumberInput,
  Button,
  Group,
  Stack,
  Switch,
  Text,
} from "@mantine/core";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import { notifications } from "@mantine/notifications";
import {
  createBudgetSchema,
  type CreateBudgetInput,
} from "@/lib/validations/budget";
import { useCategories, useCreateBudget, useUpdateBudget, useUserCurrency } from "@/hooks/use-finance";
import {
  OVERALL_BUDGET_CATEGORY,
  toFormCategoryId,
} from "@/lib/utils/budget";
import type { Budget } from "@/types";

type BudgetFormModalProps = {
  opened: boolean;
  onClose: () => void;
  budget?: Budget | null;
  defaultMonth: number;
  defaultYear: number;
};

export function BudgetFormModal({
  opened,
  onClose,
  budget,
  defaultMonth,
  defaultYear,
}: BudgetFormModalProps) {
  const { data: categories = [] } = useCategories("EXPENSE");
  const { currency, symbol: currencySymbol } = useUserCurrency();
  const amountPrefix = `${currencySymbol} `;
  const createMutation = useCreateBudget();
  const updateMutation = useUpdateBudget();

  const { reset, control, handleSubmit, watch, formState } = useForm<CreateBudgetInput>({
    resolver: zodResolver(createBudgetSchema),
    defaultValues: {
      name: "",
      amount: 0,
      isRecurring: false,
      month: defaultMonth,
      year: defaultYear,
      categoryId: OVERALL_BUDGET_CATEGORY,
      alertAt: 80,
      rolloverEnabled: false,
    },
  });

  const categoryOptions = [
    { value: OVERALL_BUDGET_CATEGORY, label: "All (overall budget)" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const isRecurring = watch("isRecurring");
  const defaultCategoryId = OVERALL_BUDGET_CATEGORY;

  useEffect(() => {
    if (!opened) return;

    if (budget) {
      reset({
        name: budget.name,
        amount: Number(budget.amount),
        isRecurring: budget.isRecurring,
        month: budget.isRecurring ? defaultMonth : budget.month,
        year: budget.isRecurring ? defaultYear : budget.year,
        categoryId: toFormCategoryId(budget),
        alertAt: budget.alertAt,
        rolloverEnabled: budget.rolloverEnabled ?? false,
      });
      return;
    }

    reset({
      name: "",
      amount: 0,
      isRecurring: false,
      month: defaultMonth,
      year: defaultYear,
      categoryId: defaultCategoryId,
      alertAt: 80,
      rolloverEnabled: false,
    });
  }, [opened, budget?.id, defaultCategoryId, defaultMonth, defaultYear, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const payload: CreateBudgetInput = {
        ...values,
        month: values.isRecurring ? undefined : values.month,
        year: values.isRecurring ? undefined : values.year,
      };

      if (budget) {
        await updateMutation.mutateAsync({ id: budget.id, ...payload });
        notifications.show({ title: "Updated", message: "Budget updated", color: "teal" });
      } else {
        await createMutation.mutateAsync(payload);
        notifications.show({ title: "Created", message: "Budget created", color: "teal" });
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

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
  }));

  return (
    <Modal opened={opened} onClose={onClose} title={budget ? "Edit Budget" : "Add Budget"}>
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextInput
                label="Budget Name"
                {...field}
                error={formState.errors.name?.message}
              />
            )}
          />

          <Controller
            name="categoryId"
            control={control}
            render={({ field }) => (
              <Select
                label="Category"
                data={categoryOptions}
                {...field}
                error={formState.errors.categoryId?.message}
              />
            )}
          />

          <Controller
            name="amount"
            control={control}
            render={({ field }) => (
              <CurrencyAmountInput
                label="Budget Amount"
                min={0.01}
                currency={currency}
                prefix={amountPrefix}
                value={field.value}
                onChange={field.onChange}
                error={formState.errors.amount?.message}
              />
            )}
          />

          <Controller
            name="isRecurring"
            control={control}
            render={({ field: { value, onChange, ...field } }) => (
              <Switch
                {...field}
                checked={value}
                onChange={(event) => onChange(event.currentTarget.checked)}
                label="Recurring every month"
                description="Same limit applies to all months"
              />
            )}
          />

          {isRecurring ? (
            <Text size="sm" c="dimmed">
              This budget will track spending in every month using the same amount.
            </Text>
          ) : (
            <Group grow>
              <Controller
                name="month"
                control={control}
                render={({ field }) => (
                  <Select
                    label="Month"
                    data={months}
                    value={String(field.value ?? defaultMonth)}
                    onChange={(v) => field.onChange(Number(v))}
                    error={formState.errors.month?.message}
                  />
                )}
              />
              <Controller
                name="year"
                control={control}
                render={({ field }) => (
                  <NumberInput
                    label="Year"
                    min={2000}
                    max={2100}
                    {...field}
                    value={field.value ?? defaultYear}
                    error={formState.errors.year?.message}
                  />
                )}
              />
            </Group>
          )}

          <Controller
            name="alertAt"
            control={control}
            render={({ field }) => (
              <NumberInput
                label="Alert at % usage"
                min={1}
                max={100}
                suffix="%"
                {...field}
              />
            )}
          />

          <Controller
            name="rolloverEnabled"
            control={control}
            render={({ field: { value, onChange, ...field } }) => (
              <Switch
                {...field}
                checked={value ?? false}
                onChange={(event) => onChange(event.currentTarget.checked)}
                label="Enable rollover"
                description="Unused budget carries to the next period"
              />
            )}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {budget ? "Save Changes" : "Create Budget"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
