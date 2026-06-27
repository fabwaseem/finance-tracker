"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  TextInput,
  Select,
  Button,
  Group,
  Stack,
  NumberInput,
} from "@mantine/core";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import { notifications } from "@mantine/notifications";
import { createDebtSchema, type CreateDebtInput } from "@/lib/validations/debt";
import {
  useAccounts,
  useCreateDebt,
  useUpdateDebt,
  useUserCurrency,
} from "@/hooks/use-finance";
import { getCurrencySymbol } from "@/lib/utils/currency";
import type { Debt } from "@/types";

type DebtFormModalProps = {
  opened: boolean;
  onClose: () => void;
  debt?: Debt | null;
};

export function DebtFormModal({ opened, onClose, debt }: DebtFormModalProps) {
  const { currency } = useUserCurrency();
  const createMutation = useCreateDebt();
  const updateMutation = useUpdateDebt();
  const { data: accounts = [] } = useAccounts();

  const { reset, control, handleSubmit, formState } = useForm<CreateDebtInput>({
    resolver: zodResolver(createDebtSchema),
    defaultValues: {
      name: "",
      balance: 0,
      interestRate: 0,
      minimumPayment: 0,
      accountId: null,
    },
  });

  useEffect(() => {
    if (!opened) return;

    if (debt) {
      reset({
        name: debt.name,
        balance: Number(debt.balance),
        interestRate: Number(debt.interestRate),
        minimumPayment: Number(debt.minimumPayment),
        accountId: debt.accountId ?? null,
      });
      return;
    }

    reset({
      name: "",
      balance: 0,
      interestRate: 0,
      minimumPayment: 0,
      accountId: null,
    });
  }, [opened, debt?.id, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (debt) {
        await updateMutation.mutateAsync({ id: debt.id, ...values });
        notifications.show({ title: "Updated", message: "Debt updated", color: "teal" });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({ title: "Created", message: "Debt added", color: "teal" });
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
    <Modal opened={opened} onClose={onClose} title={debt ? "Edit Debt" : "Add Debt"}>
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextInput label="Name" {...field} error={formState.errors.name?.message} />
            )}
          />

          <Controller
            name="balance"
            control={control}
            render={({ field }) => (
              <CurrencyAmountInput
                label="Balance"
                min={0}
                currency={currency}
                prefix={prefix}
                value={field.value}
                onChange={field.onChange}
                error={formState.errors.balance?.message}
              />
            )}
          />

          <Group grow>
            <Controller
              name="interestRate"
              control={control}
              render={({ field }) => (
                <NumberInput
                  label="Interest Rate"
                  min={0}
                  max={100}
                  decimalScale={2}
                  suffix="%"
                  {...field}
                  error={formState.errors.interestRate?.message}
                />
              )}
            />
            <Controller
              name="minimumPayment"
              control={control}
              render={({ field }) => (
                <CurrencyAmountInput
                  label="Minimum Payment"
                  min={0}
                  currency={currency}
                  prefix={prefix}
                  value={field.value}
                  onChange={field.onChange}
                  error={formState.errors.minimumPayment?.message}
                />
              )}
            />
          </Group>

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

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
              {debt ? "Save Changes" : "Add Debt"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
