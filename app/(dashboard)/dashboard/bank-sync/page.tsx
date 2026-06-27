"use client";

import { Stack, Paper, Title, Text, Button, Group } from "@mantine/core";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { dashboardRoutes } from "@/lib/routes";

export default function BankSyncPage() {
  return (
    <Stack gap="lg">
      <PageHeader title="Bank Sync" description="Connect your bank for automatic imports" />
      <Paper p="xl" radius="lg" withBorder ta="center">
        <Title order={3} mb="sm">Plaid integration coming soon</Title>
        <Text c="dimmed" mb="lg">
          Automatic bank sync requires a Plaid (or regional) API key. Use manual CSV import in the meantime.
        </Text>
        <Group justify="center">
          <Button component={Link} href={dashboardRoutes.importExport}>Import CSV manually</Button>
        </Group>
      </Paper>
    </Stack>
  );
}
