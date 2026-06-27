import { FALLBACK_CURRENCY } from "@/lib/utils/currency";

export type ExchangeRates = Record<string, number>;

/** Rates from exchangerate-api.com are USD-based: 1 USD = rates[code] units of `code`. */
export function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: ExchangeRates,
): number {
  if (fromCurrency === toCurrency) return amount;

  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  const fromRate = from === "USD" ? 1 : rates[from];
  const toRate = to === "USD" ? 1 : rates[to];

  if (!fromRate || !toRate) return amount;

  const amountInUsd = from === "USD" ? amount : amount / fromRate;
  const converted = to === "USD" ? amountInUsd : amountInUsd * toRate;

  return Math.round(converted * 100) / 100;
}

export function convertToUserCurrency(
  amount: number,
  fromCurrency: string | undefined,
  userCurrency: string,
  rates: ExchangeRates,
): number {
  return convertAmount(
    amount,
    fromCurrency ?? FALLBACK_CURRENCY,
    userCurrency,
    rates,
  );
}
