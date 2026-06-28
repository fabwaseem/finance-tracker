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
  SegmentedControl,
  Alert,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import {
  createStockTransactionSchema,
  type CreateStockTransactionInput,
} from "@/lib/validations/portfolio";
import { useCreateStockTransaction, useSearchPsxSymbols } from "@/hooks/use-portfolio";
import { useAccounts } from "@/hooks/use-finance";
import { formatCurrency } from "@/lib/utils/currency";
import type { PortfolioHolding } from "@/types";

type StockTransactionModalProps = {
  opened: boolean;
  onClose: () => void;
  holdings?: PortfolioHolding[];
  defaultHolding?: PortfolioHolding | null;
};

export function StockTransactionModal({
  opened,
  onClose,
  holdings = [],
  defaultHolding,
}: StockTransactionModalProps) {
  const createMutation = useCreateStockTransaction();
  const { data: accounts = [] } = useAccounts();
  const investmentAccounts = useMemo(
    () => accounts.filter((a) => a.type === "INVESTMENT" && a.isActive),
    [accounts],
  );
  const combobox = useCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });
  const [symbolQuery, setSymbolQuery] = useState("");
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const { data: symbolResults = [] } = useSearchPsxSymbols(
    symbolQuery,
    opened && mode === "new",
  );

  const { reset, control, handleSubmit, setValue, watch, formState } =
    useForm<CreateStockTransactionInput>({
      resolver: zodResolver(createStockTransactionSchema),
      defaultValues: {
        type: "BUY",
        symbol: "",
        accountId: "",
        shares: 0,
        pricePerShare: 0,
        fees: 0,
        notes: null,
      },
    });

  const txType = watch("type");
  const shares = watch("shares");
  const pricePerShare = watch("pricePerShare");
  const fees = watch("fees") ?? 0;
  const accountId = watch("accountId");
  const symbol = watch("symbol");
  const selectedAccount = investmentAccounts.find((a) => a.id === accountId);
  const selectedHolding = holdings.find(
    (h) => h.symbol === symbol && h.accountId === accountId,
  );
  const gross = (shares || 0) * (pricePerShare || 0);
  const netPkr = txType === "BUY" ? gross + fees : Math.max(gross - fees, 0);

  useEffect(() => {
    if (!opened) return;

    if (defaultHolding) {
      reset({
        type: "BUY",
        symbol: defaultHolding.symbol,
        accountId: defaultHolding.accountId,
        shares: 0,
        pricePerShare: defaultHolding.price,
        fees: 0,
        notes: null,
      });
      setSymbolQuery(defaultHolding.symbol);
      setMode("existing");
      return;
    }

    reset({
      type: "BUY",
      symbol: holdings[0]?.symbol ?? "",
      accountId: holdings[0]?.accountId ?? investmentAccounts[0]?.id ?? "",
      shares: 0,
      pricePerShare: 0,
      fees: 0,
      notes: null,
    });
    setSymbolQuery(holdings[0]?.symbol ?? "");
    setMode(holdings.length > 0 ? "existing" : "new");
  }, [opened, defaultHolding?.id, holdings, investmentAccounts, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync(values);
      notifications.show({
        title: values.type === "BUY" ? "Buy recorded" : "Sell recorded",
        message: `${values.symbol} ${values.type.toLowerCase()} transaction saved`,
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
    <Modal opened={opened} onClose={onClose} title="Record Stock Transaction" size="md">
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <SegmentedControl
                value={field.value}
                onChange={(value) => field.onChange(value as "BUY" | "SELL")}
                data={[
                  { label: "Buy", value: "BUY" },
                  { label: "Sell", value: "SELL" },
                ]}
                fullWidth
              />
            )}
          />

          {txType === "SELL" && !selectedHolding && symbol && accountId && (
            <Alert color="orange" variant="light">
              You do not hold {symbol} in the selected account.
            </Alert>
          )}

          {holdings.length > 0 && (
            <SegmentedControl
              value={mode}
              onChange={(value) => setMode(value as "existing" | "new")}
              data={[
                { label: "Existing holding", value: "existing" },
                { label: "New symbol", value: "new" },
              ]}
              fullWidth
            />
          )}

          {mode === "existing" && holdings.length > 0 ? (
            <Select
              label="Holding"
              required
              data={holdings.map((h) => ({
                value: `${h.symbol}::${h.accountId}`,
                label: `${h.symbol} · ${h.accountName} (${h.shares} shares)`,
              }))}
              value={symbol && accountId ? `${symbol}::${accountId}` : null}
              onChange={(value) => {
                if (!value) return;
                const [sym, accId] = value.split("::");
                setValue("symbol", sym);
                setValue("accountId", accId);
                setSymbolQuery(sym);
                const holding = holdings.find((h) => h.symbol === sym && h.accountId === accId);
                if (holding) setValue("pricePerShare", holding.price);
              }}
            />
          ) : (
            <>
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
                    placeholder="Search symbol"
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
                      <Combobox.Empty>Type a symbol</Combobox.Empty>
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
            </>
          )}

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
              name="pricePerShare"
              control={control}
              render={({ field }) => (
                <NumberInput
                  label="Price per share (PKR)"
                  min={0}
                  decimalScale={2}
                  required
                  value={field.value}
                  onChange={(value) => field.onChange(Number(value) || 0)}
                  error={formState.errors.pricePerShare?.message}
                />
              )}
            />
          </Group>

          <Controller
            name="fees"
            control={control}
            render={({ field }) => (
              <NumberInput
                label="Fees (PKR)"
                min={0}
                decimalScale={2}
                value={field.value}
                onChange={(value) => field.onChange(Number(value) || 0)}
              />
            )}
          />

          {netPkr > 0 && (
            <Text size="sm" c="dimmed">
              {txType === "BUY" ? "Cash out" : "Cash in"}: {formatCurrency(netPkr, "PKR")}
              {selectedAccount && ` · ${selectedAccount.name}`}
              {selectedHolding && txType === "SELL" && ` · ${selectedHolding.shares} shares held`}
            </Text>
          )}

          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Transaction date"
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
              Record {txType === "BUY" ? "buy" : "sell"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
