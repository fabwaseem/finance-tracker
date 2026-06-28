"use client";

import { useEffect } from "react";
import { useForm, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  Select,
  Button,
  Group,
  Stack,
  Switch,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import {
  createScheduledTransferSchema,
  type CreateScheduledTransferInput,
} from "@/lib/validations/scheduled-transfer";
import {
  useAccounts,
  useCreateScheduledTransfer,
  useUpdateScheduledTransfer,
  useUserCurrency,
} from "@/hooks/use-finance";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import type { ScheduledTransfer } from "@/types";

const FREQUENCY_OPTIONS = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "BIWEEKLY", label: "Biweekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

type ScheduledTransferFormModalProps = {
  opened: boolean;
  onClose: () => void;
  transfer?: ScheduledTransfer | null;
};

export function ScheduledTransferFormModal({
  opened,
  onClose,
  transfer,
}: ScheduledTransferFormModalProps) {
  const { data: accounts = [] } = useAccounts();
  const { currency } = useUserCurrency();
  const createMutation = useCreateScheduledTransfer();
  const updateMutation = useUpdateScheduledTransfer();
  const accountOptions = accounts.map((a) => ({ value: a.id, label: a.name }));

  const { reset, control, handleSubmit, formState } = useForm<CreateScheduledTransferInput>({
    resolver: zodResolver(createScheduledTransferSchema) as Resolver<CreateScheduledTransferInput>,
    defaultValues: {
      fromAccountId: "",
      toAccountId: "",
      amount: 0,
      frequency: "MONTHLY",
      nextRunDate: new Date(),
      isActive: true,
    },
  });

  useEffect(() => {
    if (!opened) return;
    if (transfer) {
      reset({
        fromAccountId: transfer.fromAccountId,
        toAccountId: transfer.toAccountId,
        amount: Number(transfer.amount),
        frequency: transfer.frequency,
        nextRunDate: new Date(transfer.nextRunDate),
        isActive: transfer.isActive,
      });
      return;
    }
    reset({
      fromAccountId: accounts[0]?.id ?? "",
      toAccountId: accounts[1]?.id ?? accounts[0]?.id ?? "",
      amount: 0,
      frequency: "MONTHLY",
      nextRunDate: new Date(),
      isActive: true,
    });
  }, [opened, transfer?.id, accounts, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (transfer) {
        await updateMutation.mutateAsync({ id: transfer.id, ...values });
        notifications.show({ title: "Updated", message: "Transfer updated", color: "teal" });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({ title: "Created", message: "Scheduled transfer created", color: "teal" });
      }
      onClose();
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    }
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={transfer ? "Edit scheduled transfer" : "New scheduled transfer"}
    >
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="fromAccountId"
            control={control}
            render={({ field }) => (
              <Select
                label="From account"
                data={accountOptions}
                {...field}
                error={formState.errors.fromAccountId?.message}
              />
            )}
          />
          <Controller
            name="toAccountId"
            control={control}
            render={({ field }) => (
              <Select
                label="To account"
                data={accountOptions}
                {...field}
                error={formState.errors.toAccountId?.message}
              />
            )}
          />
          <Controller
            name="amount"
            control={control}
            render={({ field }) => (
              <CurrencyAmountInput
                label="Amount"
                currency={currency}
                value={field.value}
                onChange={field.onChange}
                error={formState.errors.amount?.message}
              />
            )}
          />
          <Controller
            name="frequency"
            control={control}
            render={({ field }) => (
              <Select label="Frequency" data={FREQUENCY_OPTIONS} {...field} />
            )}
          />
          <Controller
            name="nextRunDate"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Next run date"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            name="isActive"
            control={control}
            render={({ field: { value, onChange, ...field } }) => (
              <Switch
                {...field}
                checked={value ?? true}
                onChange={(e) => onChange(e.currentTarget.checked)}
                label="Active"
              />
            )}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
              {transfer ? "Save" : "Create"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
