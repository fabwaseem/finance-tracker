"use client";

import { Text, type TextProps } from "@mantine/core";
import { formatAmountInWords } from "@/lib/utils/amount-words";

type AmountInWordsProps = TextProps & {
  amount: number;
  currency: string;
};

export function AmountInWords({ amount, currency, ...props }: AmountInWordsProps) {
  const words = formatAmountInWords(amount, currency);
  if (!words) return null;

  return (
    <Text size="xs" c="dimmed" {...props}>
      {words}
    </Text>
  );
}
