"use client";

import { Stack, Text, type TextProps } from "@mantine/core";
import type { ReactNode } from "react";
import { AmountInWords } from "@/components/ui/amount-in-words";
import { formatCurrency } from "@/lib/utils/currency";

type MoneyValueProps = {
  amount: number;
  currency: string;
  fw?: number;
  size?: TextProps["size"];
  c?: TextProps["c"];
  truncate?: boolean;
};

export function MoneyValue({
  amount,
  currency,
  fw = 700,
  size = "md",
  c,
  truncate,
}: MoneyValueProps) {
  return (
    <Stack gap={2}>
      <Text fw={fw} size={size} c={c} truncate={truncate}>
        {formatCurrency(amount, currency)}
      </Text>
      <AmountInWords amount={amount} currency={currency} lineClamp={2} />
    </Stack>
  );
}

type SummaryMetricProps = {
  label: string;
  amount: number;
  currency: string;
  labelTransform?: "uppercase" | "none";
  amountSize?: TextProps["size"];
  amountFw?: number;
  amountColor?: TextProps["c"];
  footer?: ReactNode;
};

export function SummaryMetric({
  label,
  amount,
  currency,
  labelTransform = "uppercase",
  amountSize = "xl",
  amountFw = 700,
  amountColor,
  footer,
}: SummaryMetricProps) {
  return (
    <Stack gap={4}>
      <Text
        size="xs"
        c="dimmed"
        tt={labelTransform}
        fw={labelTransform === "uppercase" ? 700 : undefined}
      >
        {label}
      </Text>
      <MoneyValue
        amount={amount}
        currency={currency}
        fw={amountFw}
        size={amountSize}
        c={amountColor}
      />
      {footer}
    </Stack>
  );
}
