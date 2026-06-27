import { prisma } from "@/lib/db/prisma";
import { getCategoryReport } from "@/lib/services/dashboard";
import { getExchangeRates } from "@/lib/services/exchange-rates";
import { FALLBACK_CURRENCY, formatCurrency } from "@/lib/utils/currency";
import { Paper, Stack, Text, Title } from "@mantine/core";

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await prisma.shareLink.findUnique({ where: { token } });

  if (!link || link.expiresAt < new Date()) {
    return <Text p="xl">This share link has expired or is invalid.</Text>;
  }

  const user = await prisma.user.findUnique({ where: { id: link.userId } });
  const currency = user?.currency ?? FALLBACK_CURRENCY;
  const now = new Date();
  const { rates } = await getExchangeRates();
  const report = await getCategoryReport(link.userId, now.getMonth() + 1, now.getFullYear(), currency, rates, "EXPENSE");

  return (
    <Stack p="xl" maw={800} mx="auto" gap="md">
      <Title order={2}>Shared expense report</Title>
      <Text c="dimmed">Read-only view · expires {link.expiresAt.toLocaleDateString()}</Text>
      <Paper p="md" withBorder>
        {report.map((row) => (
          <Text key={row.name} size="sm">
            {row.name}: {formatCurrency(row.amount, currency)} ({row.percentage}%)
          </Text>
        ))}
      </Paper>
    </Stack>
  );
}
