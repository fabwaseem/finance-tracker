"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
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
import { RandomColorInput } from "@/components/ui/random-color-input";
import { notifications } from "@mantine/notifications";
import {
  createAccountSchema,
  type CreateAccountInput,
} from "@/lib/validations/account";
import { useCreateAccount, useUpdateAccount, useUserCurrency } from "@/hooks/use-finance";
import { ACCOUNT_TYPE_LABELS } from "@/lib/utils/format";
import { CURRENCY_SELECT_OPTIONS, getCurrencySymbol } from "@/lib/utils/currency";
import type { FinancialAccount } from "@/types";

type AccountFormModalProps = {
  opened: boolean;
  onClose: () => void;
  account?: FinancialAccount | null;
  defaultType?: CreateAccountInput["type"];
};

export function AccountFormModal({
  opened,
  onClose,
  account,
  defaultType = "CHECKING",
}: AccountFormModalProps) {
  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const { currency: defaultCurrency } = useUserCurrency();

  const { reset, control, handleSubmit, watch, formState } = useForm<CreateAccountInput>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: {
      name: "",
      type: "CHECKING",
      balance: 0,
      currency: defaultCurrency,
      color: "#228be6",
      icon: "wallet",
      description: "",
    },
  });

  const selectedCurrency = watch("currency") || defaultCurrency;
  const currencyPrefix = `${getCurrencySymbol(selectedCurrency)} `;

  useEffect(() => {
    if (!opened) return;

    if (account) {
      reset({
        name: account.name,
        type: account.type as CreateAccountInput["type"],
        balance: Number(account.balance),
        currency: account.currency,
        color: account.color,
        icon: account.icon,
        description: account.description ?? "",
      });
      return;
    }

    reset({
      name: "",
      type: defaultType,
      balance: 0,
      currency: defaultCurrency,
      color: "#228be6",
      icon: "wallet",
      description: "",
    });
  }, [opened, account?.id, reset, defaultCurrency, defaultType]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (account) {
        await updateMutation.mutateAsync({ id: account.id, ...values });
        notifications.show({ title: "Updated", message: "Account updated", color: "teal" });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({ title: "Created", message: "Account created", color: "teal" });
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
      title={account ? "Edit Account" : "Add Account"}
    >
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextInput
                label="Account Name"
                placeholder="e.g. Main Checking"
                {...field}
                error={formState.errors.name?.message}
              />
            )}
          />

          <Group grow>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select
                  label="Type"
                  data={Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                  {...field}
                />
              )}
            />
            {!account && (
              <Controller
                name="balance"
                control={control}
                render={({ field }) => (
                  <CurrencyAmountInput
                    label="Opening Balance"
                    currency={selectedCurrency}
                    prefix={currencyPrefix}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            )}
          </Group>

          <Group grow>
            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <Select
                  label="Currency"
                  data={CURRENCY_SELECT_OPTIONS}
                  {...field}
                />
              )}
            />
            <Controller
              name="color"
              control={control}
              render={({ field }) => <RandomColorInput label="Color" {...field} />}
            />
          </Group>

          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <Textarea label="Description" placeholder="Optional" {...field} />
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
              {account ? "Save Changes" : "Create Account"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
