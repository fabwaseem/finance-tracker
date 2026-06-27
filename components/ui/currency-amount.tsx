"use client";

import { Text, Stack } from "@mantine/core";
import { AmountInWords } from "@/components/ui/amount-in-words";
import { formatCurrency } from "@/lib/utils/currency";
import { useCurrencyConversion } from "@/hooks/use-finance";

type CurrencyAmountProps = {
  amount: number;
  fromCurrency?: string;
  /** Show native account currency when it differs from profile currency */
  showNative?: boolean;
  prefix?: string;
  fw?: number;
  size?: string;
  c?: string;
};

export function CurrencyAmount({
  amount,
  fromCurrency,
  showNative = true,
  prefix = "",
  fw = 600,
  size = "sm",
  c,
}: CurrencyAmountProps) {
  const { userCurrency, convert, isLoading } = useCurrencyConversion();

  const sourceCurrency = fromCurrency ?? userCurrency;
  const needsConversion = sourceCurrency !== userCurrency;
  const displayAmount = needsConversion && !isLoading ? convert(amount, sourceCurrency) : amount;
  const displayCurrency = needsConversion && !isLoading ? userCurrency : sourceCurrency;

  return (
    <Stack gap={2} align="flex-end">
      <Text fw={fw} size={size} c={c}>
        {prefix}
        {formatCurrency(displayAmount, displayCurrency)}
      </Text>
      <AmountInWords amount={displayAmount} currency={displayCurrency} ta="right" />
      {showNative && needsConversion && !isLoading && (
        <Text size="xs" c="dimmed">
          {formatCurrency(amount, sourceCurrency)}
        </Text>
      )}
    </Stack>
  );
}

type CurrencyBalanceProps = {
  amount: number;
  currency: string;
  size?: "sm" | "md" | "lg" | "xl";
  fw?: number;
};

export function CurrencyBalance({
  amount,
  currency,
  size = "xl",
  fw = 700,
}: CurrencyBalanceProps) {
  const { userCurrency, convert, isLoading } = useCurrencyConversion();

  const needsConversion = currency !== userCurrency;
  const converted = needsConversion && !isLoading ? convert(amount, currency) : amount;

  return (
    <Stack gap={4}>
      <Text size={size} fw={fw}>
        {formatCurrency(amount, currency)}
      </Text>
      <AmountInWords amount={amount} currency={currency} />
      {needsConversion && !isLoading && (
        <Text size="xs" c="dimmed">
          ≈ {formatCurrency(converted, userCurrency)}
        </Text>
      )}
    </Stack>
  );
}
