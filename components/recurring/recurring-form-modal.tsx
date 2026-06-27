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
  Switch,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import {
  createRecurringSchema,
  type CreateRecurringInput,
} from "@/lib/validations/recurring";
import {
  useAccounts,
  useCategories,
  useCreateRecurring,
  useUpdateRecurring,
  useUserCurrency,
} from "@/hooks/use-finance";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import { RECURRENCE_FREQUENCY_OPTIONS } from "@/lib/utils/recurring";
import { getCurrencySymbol } from "@/lib/utils/currency";
import type { RecurringTemplate } from "@/types";

type RecurringFormModalProps = {
  opened: boolean;
  onClose: () => void;
  template?: RecurringTemplate | null;
};

type RecurringFormValues = CreateRecurringInput & { isActive?: boolean };

export function RecurringFormModal({
  opened,
  onClose,
  template,
}: RecurringFormModalProps) {
  const createMutation = useCreateRecurring();
  const updateMutation = useUpdateRecurring();
  const { data: accounts = [] } = useAccounts();
  const { currency: defaultCurrency } = useUserCurrency();

  const { reset, control, handleSubmit, watch, formState } =
    useForm<RecurringFormValues>({
      resolver: zodResolver(createRecurringSchema) as Resolver<RecurringFormValues>,
      defaultValues: {
        type: "EXPENSE",
        amount: 0,
        description: "",
        frequency: "MONTHLY",
        nextDueDate: new Date(),
        accountId: "",
        categoryId: null,
        isActive: true,
      },
    });

  const watchType = watch("type");
  const watchAccountId = watch("accountId");
  const { data: categories = [] } = useCategories(watchType);

  const amountCurrency =
    accounts.find((a) => a.id === watchAccountId)?.currency ?? defaultCurrency;
  const amountPrefix = `${getCurrencySymbol(amountCurrency)} `;

  const activeAccounts = accounts.filter((a) => a.isActive);
  const defaultAccountId =
    activeAccounts.find((a) => a.isActive)?.id ?? activeAccounts[0]?.id ?? "";

  useEffect(() => {
    if (!opened) return;

    if (template) {
      reset({
        type: template.type === "TRANSFER" ? "EXPENSE" : template.type,
        amount: Number(template.amount),
        description: template.description ?? "",
        frequency: template.frequency,
        nextDueDate: new Date(template.nextDueDate),
        accountId: template.accountId,
        categoryId: template.categoryId ?? null,
        isActive: template.isActive,
      });
      return;
    }

    reset({
      type: "EXPENSE",
      amount: 0,
      description: "",
      frequency: "MONTHLY",
      nextDueDate: new Date(),
      accountId: defaultAccountId,
      categoryId: null,
      isActive: true,
    });
  }, [opened, template?.id, defaultAccountId, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (template) {
        await updateMutation.mutateAsync({
          id: template.id,
          ...values,
          isActive: values.isActive,
        });
        notifications.show({
          title: "Updated",
          message: "Recurring rule updated",
          color: "teal",
        });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({
          title: "Created",
          message: "Recurring rule created",
          color: "teal",
        });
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

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={template ? "Edit Recurring Rule" : "Add Recurring Rule"}
      size="lg"
    >
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Group grow>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select
                  label="Type"
                  data={[
                    { value: "INCOME", label: "Income" },
                    { value: "EXPENSE", label: "Expense" },
                  ]}
                  {...field}
                />
              )}
            />
            <Controller
              name="frequency"
              control={control}
              render={({ field }) => (
                <Select
                  label="Frequency"
                  data={RECURRENCE_FREQUENCY_OPTIONS}
                  {...field}
                />
              )}
            />
          </Group>

          <Controller
            name="amount"
            control={control}
            render={({ field }) => (
              <CurrencyAmountInput
                label="Amount"
                min={0.01}
                currency={amountCurrency}
                prefix={amountPrefix}
                value={field.value}
                onChange={field.onChange}
                error={formState.errors.amount?.message}
              />
            )}
          />

          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <TextInput
                label="Description"
                placeholder="e.g. Rent, Salary, Netflix"
                {...field}
              />
            )}
          />

          <Group grow>
            <Controller
              name="accountId"
              control={control}
              render={({ field }) => (
                <Select
                  label="Account"
                  data={activeAccounts.map((a) => ({
                    value: a.id,
                    label: a.name,
                  }))}
                  {...field}
                  error={formState.errors.accountId?.message}
                />
              )}
            />
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Select
                  label="Category"
                  clearable
                  data={categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  value={field.value ?? null}
                  onChange={field.onChange}
                />
              )}
            />
          </Group>

          <Controller
            name="nextDueDate"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Next due date"
                value={
                  field.value instanceof Date
                    ? field.value
                    : field.value
                      ? new Date(field.value)
                      : null
                }
                onChange={(value) => {
                  if (value === null) return;
                  field.onChange(value);
                }}
                error={formState.errors.nextDueDate?.message}
              />
            )}
          />

          {template && (
            <Controller
              name="isActive"
              control={control}
              render={({ field: { value, onChange, ...field } }) => (
                <Switch
                  {...field}
                  checked={value ?? true}
                  onChange={(event) => onChange(event.currentTarget.checked)}
                  label="Active"
                  description="Paused rules won't create transactions"
                />
              )}
            />
          )}

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {template ? "Save Changes" : "Create Rule"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
