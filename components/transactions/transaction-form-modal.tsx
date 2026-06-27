"use client";

import { useEffect } from "react";
import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  TextInput,
  Select,
  NumberInput,
  Textarea,
  Button,
  Group,
  Stack,
} from "@mantine/core";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import {
  createTransactionFormSchema,
  type CreateTransactionInput,
} from "@/lib/validations/transaction";
import {
  useAccounts,
  useCategories,
  useCreateTransaction,
  useUpdateTransaction,
  useUserCurrency,
} from "@/hooks/use-finance";
import type { Transaction } from "@/types";
import { getCurrencySymbol } from "@/lib/utils/currency";

type TransactionFormModalProps = {
  opened: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
};

export function TransactionFormModal({
  opened,
  onClose,
  transaction,
}: TransactionFormModalProps) {
  const { currency } = useUserCurrency();
  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const { data: accounts = [] } = useAccounts();

  const { reset, control, handleSubmit, watch, formState } =
    useForm<CreateTransactionInput>({
      resolver: zodResolver(createTransactionFormSchema) as Resolver<CreateTransactionInput>,
      defaultValues: {
        type: "EXPENSE",
        amount: 0,
        description: "",
        notes: "",
        date: new Date(),
        accountId: "",
        categoryId: null,
        toAccountId: null,
        tags: [],
      },
    });

  const watchType = watch("type");
  const watchAccountId = watch("accountId");
  const { data: categories = [] } = useCategories(
    watchType === "TRANSFER" ? undefined : watchType,
  );

  const amountCurrency =
    accounts.find((a) => a.id === watchAccountId)?.currency ?? currency;
  const amountPrefix = `${getCurrencySymbol(amountCurrency)} `;

  const defaultAccountId =
    accounts.find((a) => a.isActive)?.id ?? accounts[0]?.id ?? "";

  useEffect(() => {
    if (!opened) return;

    if (transaction) {
      reset({
        type: transaction.type,
        amount: Number(transaction.amount),
        description: transaction.description ?? "",
        notes: transaction.notes ?? "",
        date: new Date(transaction.date),
        accountId: transaction.accountId,
        categoryId: transaction.categoryId ?? null,
        toAccountId: transaction.toAccountId ?? null,
        tags: transaction.tags ?? [],
      });
      return;
    }

    reset({
      type: "EXPENSE",
      amount: 0,
      description: "",
      notes: "",
      date: new Date(),
      accountId: defaultAccountId,
      categoryId: null,
      toAccountId: null,
      tags: [],
    });
  }, [opened, transaction?.id, defaultAccountId, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (transaction) {
        await updateMutation.mutateAsync({ id: transaction.id, ...values });
        notifications.show({
          title: "Updated",
          message: "Transaction updated",
          color: "teal",
        });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({
          title: "Created",
          message: "Transaction added",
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

  const activeAccounts = accounts.filter((a) => a.isActive);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={transaction ? "Edit Transaction" : "Add Transaction"}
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
                    { value: "TRANSFER", label: "Transfer" },
                  ]}
                  {...field}
                />
              )}
            />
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
          </Group>

          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <TextInput
                label="Description"
                placeholder="What was this for?"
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
            {watchType === "TRANSFER" ? (
              <Controller
                name="toAccountId"
                control={control}
                render={({ field }) => (
                  <Select
                    label="To Account"
                    data={activeAccounts
                      .filter((a) => a.id !== watchAccountId)
                      .map((a) => ({ value: a.id, label: a.name }))}
                    value={field.value ?? null}
                    onChange={field.onChange}
                    error={formState.errors.toAccountId?.message}
                  />
                )}
              />
            ) : (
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
            )}
          </Group>

          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Date"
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
                error={formState.errors.date?.message}
              />
            )}
          />

          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <Textarea label="Notes" placeholder="Optional notes" {...field} />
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
              {transaction ? "Save Changes" : "Add Transaction"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
