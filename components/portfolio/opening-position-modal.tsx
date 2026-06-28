"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  NumberInput,
  Select,
  Button,
  Group,
  Stack,
  Textarea,
  Combobox,
  InputBase,
  useCombobox,
  Text,
  Alert,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import {
  createOpeningPositionSchema,
  type CreateOpeningPositionInput,
} from "@/lib/validations/portfolio";
import { useCreateOpeningPosition, useSearchPsxSymbols } from "@/hooks/use-portfolio";
import { useAccounts } from "@/hooks/use-finance";
import { formatCurrency } from "@/lib/utils/currency";

type OpeningPositionModalProps = {
  opened: boolean;
  onClose: () => void;
};

export function OpeningPositionModal({ opened, onClose }: OpeningPositionModalProps) {
  const createMutation = useCreateOpeningPosition();
  const { data: accounts = [] } = useAccounts();
  const investmentAccounts = useMemo(
    () => accounts.filter((a) => a.type === "INVESTMENT" && a.isActive),
    [accounts],
  );
  const defaultAccountId = investmentAccounts[0]?.id ?? "";
  const combobox = useCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });
  const [symbolQuery, setSymbolQuery] = useState("");
  const { data: symbolResults = [] } = useSearchPsxSymbols(symbolQuery, opened);

  const { reset, control, handleSubmit, setValue, watch, formState } =
    useForm<CreateOpeningPositionInput>({
      resolver: zodResolver(createOpeningPositionSchema),
      defaultValues: {
        symbol: "",
        shares: 0,
        avgCost: 0,
        accountId: defaultAccountId,
        notes: null,
      },
    });

  const shares = watch("shares");
  const avgCost = watch("avgCost");
  const accountId = watch("accountId");
  const selectedAccount = investmentAccounts.find((a) => a.id === accountId);
  const totalCostPkr = (shares || 0) * (avgCost || 0);

  useEffect(() => {
    if (!opened) return;
    reset({
      symbol: "",
      shares: 0,
      avgCost: 0,
      accountId: defaultAccountId,
      notes: null,
    });
    setSymbolQuery("");
  }, [opened, defaultAccountId, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync(values);
      notifications.show({
        title: "Position added",
        message: `${values.symbol} opening position recorded`,
        color: "teal",
      });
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
    <Modal opened={opened} onClose={onClose} title="Add Existing Position" size="md">
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Alert color="blue" variant="light">
            Use this when you already own shares. Cash equal to cost basis will be deducted
            from your investment account.
          </Alert>

          <Combobox
            store={combobox}
            onOptionSubmit={(value) => {
              setValue("symbol", value);
              setSymbolQuery(value);
              combobox.closeDropdown();
            }}
          >
            <Combobox.Target>
              <InputBase
                label="PSX Symbol"
                placeholder="Search e.g. ENGRO, HBL"
                value={symbolQuery}
                onChange={(event) => {
                  const value = event.currentTarget.value.toUpperCase();
                  setSymbolQuery(value);
                  setValue("symbol", value);
                  combobox.openDropdown();
                }}
                onClick={() => combobox.openDropdown()}
                onFocus={() => combobox.openDropdown()}
                rightSection={<Combobox.Chevron />}
                error={formState.errors.symbol?.message}
                required
              />
            </Combobox.Target>
            <Combobox.Dropdown>
              <Combobox.Options>
                {symbolResults.length === 0 ? (
                  <Combobox.Empty>Type a symbol or company name</Combobox.Empty>
                ) : (
                  symbolResults.map((item) => (
                    <Combobox.Option value={item.symbol} key={item.symbol}>
                      <Text fw={600}>{item.symbol}</Text>
                      <Text size="xs" c="dimmed">{item.name}</Text>
                    </Combobox.Option>
                  ))
                )}
              </Combobox.Options>
            </Combobox.Dropdown>
          </Combobox>

          <Controller
            name="accountId"
            control={control}
            render={({ field }) => (
              <Select
                label="Investment account"
                required
                data={investmentAccounts.map((a) => ({
                  value: a.id,
                  label: `${a.name} (${formatCurrency(Number(a.balance), a.currency)} cash)`,
                }))}
                value={field.value}
                onChange={(value) => field.onChange(value ?? "")}
                error={formState.errors.accountId?.message}
              />
            )}
          />

          <Group grow>
            <Controller
              name="shares"
              control={control}
              render={({ field }) => (
                <NumberInput
                  label="Shares"
                  min={0}
                  decimalScale={4}
                  required
                  value={field.value}
                  onChange={(value) => field.onChange(Number(value) || 0)}
                  error={formState.errors.shares?.message}
                />
              )}
            />
            <Controller
              name="avgCost"
              control={control}
              render={({ field }) => (
                <NumberInput
                  label="Avg cost per share (PKR)"
                  min={0}
                  decimalScale={2}
                  required
                  value={field.value}
                  onChange={(value) => field.onChange(Number(value) || 0)}
                  error={formState.errors.avgCost?.message}
                />
              )}
            />
          </Group>

          {totalCostPkr > 0 && (
            <Text size="sm" c="dimmed">
              Total cost: {formatCurrency(totalCostPkr, "PKR")}
              {selectedAccount &&
                ` · deducted from ${selectedAccount.name} (${selectedAccount.currency})`}
            </Text>
          )}

          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Position date"
                value={field.value ?? null}
                onChange={field.onChange}
                maxDate={new Date()}
              />
            )}
          />

          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <Textarea
                label="Notes"
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.currentTarget.value || null)}
              />
            )}
          />

          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Add position
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
