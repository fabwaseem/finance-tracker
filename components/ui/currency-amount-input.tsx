"use client";

import { NumberInput, Stack, Text, type NumberInputProps } from "@mantine/core";
import { formatAmountInWords } from "@/lib/utils/amount-words";

const NO_DECIMAL_CURRENCIES = new Set(["JPY"]);

type CurrencyAmountInputProps = Omit<
  NumberInputProps,
  "value" | "onChange" | "decimalScale" | "fixedDecimalScale"
> & {
  currency: string;
  value: number | undefined;
  onChange: (value: number) => void;
};

export function CurrencyAmountInput({
  currency,
  value,
  onChange,
  hideControls = true,
  thousandSeparator = ",",
  allowDecimal,
  ...props
}: CurrencyAmountInputProps) {
  const noDecimals = NO_DECIMAL_CURRENCIES.has(currency.toUpperCase());
  const words = formatAmountInWords(value ?? 0, currency);
  const displayValue = value === 0 || value === undefined ? "" : value;

  return (
    <Stack gap={4}>
      <NumberInput
        {...props}
        hideControls={hideControls}
        thousandSeparator={thousandSeparator}
        allowDecimal={allowDecimal ?? !noDecimals}
        decimalScale={noDecimals ? 0 : undefined}
        value={displayValue}
        onChange={(next) => {
          if (next === "" || next === undefined) {
            onChange(0);
            return;
          }
          onChange(typeof next === "number" ? next : Number(next));
        }}
      />
      {words && (
        <Text size="xs" c="dimmed">
          {words}
        </Text>
      )}
    </Stack>
  );
}
