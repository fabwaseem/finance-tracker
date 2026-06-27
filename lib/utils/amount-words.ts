const INDIAN_NUMBERING_CURRENCIES = new Set([
  "PKR",
  "INR",
  "BDT",
  "NPR",
  "LKR",
]);

const WESTERN_UNITS = [
  { value: 1_000_000_000_000, name: "Trillion" },
  { value: 1_000_000_000, name: "Billion" },
  { value: 1_000_000, name: "Million" },
  { value: 1_000, name: "Thousand" },
] as const;

function formatScaleParts(
  amount: number,
  units: ReadonlyArray<{ value: number; name: string }>,
): string {
  let remaining = Math.round(amount);
  if (remaining < 1_000) {
    return remaining.toLocaleString("en-US");
  }

  const parts: string[] = [];

  for (const unit of units) {
    const count = Math.floor(remaining / unit.value);
    if (count <= 0) continue;
    parts.push(`${count.toLocaleString("en-US")} ${unit.name}`);
    remaining %= unit.value;
  }

  if (remaining > 0) {
    parts.push(remaining.toLocaleString("en-US"));
  }

  return parts.join(" ");
}

function formatIndianScale(amount: number): string {
  return formatScaleParts(amount, [
    { value: 10_000_000, name: "Crore" },
    { value: 100_000, name: "Lac" },
    { value: 1_000, name: "Hazar" },
  ]);
}

function formatWesternScale(amount: number): string {
  return formatScaleParts(amount, WESTERN_UNITS);
}

export function formatAmountInWords(
  amount: number,
  currency: string,
): string | null {
  if (!Number.isFinite(amount) || amount === 0) return null;

  const abs = Math.abs(amount);
  const scaled = INDIAN_NUMBERING_CURRENCIES.has(currency.toUpperCase())
    ? formatIndianScale(abs)
    : formatWesternScale(abs);

  return amount < 0 ? `−${scaled}` : scaled;
}
