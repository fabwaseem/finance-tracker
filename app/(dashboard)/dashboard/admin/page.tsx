"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Stack, Paper, Title, Text, Button, Group, SimpleGrid } from "@mantine/core";
import { useSession } from "@/lib/auth-client";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import { useUpdatePreferences } from "@/hooks/use-ai";
import { dashboardRoutes } from "@/lib/routes";
import { PageHeader } from "@/components/ui/page-header";

type AdminStats = {
  users: number;
  transactions: number;
  accounts: number;
};

export default function AdminPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const email = session?.user?.email;
  const updatePrefs = useUpdatePreferences();

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => apiFetch<AdminStats>("/api/admin/stats"),
    retry: false,
  });

  useEffect(() => {
    if (error) {
      router.replace(dashboardRoutes.home);
    }
  }, [error, router]);

  if (!stats && isLoading) {
    return <Text c="dimmed">Loading admin panel...</Text>;
  }

  if (!stats) return null;

  return (
    <Stack gap="lg">
      <PageHeader
        title="Admin"
        description={`Signed in as ${email}`}
        actions={
          <Button
            variant="light"
            onClick={() => updatePrefs.mutateAsync({ weeklyDigestEnabled: true })}
          >
            Enable weekly digest (all users pref stub)
          </Button>
        }
      />
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <Paper p="md" radius="lg" withBorder>
          <Text size="xs" c="dimmed">
            Users
          </Text>
          <Title order={3}>{stats.users}</Title>
        </Paper>
        <Paper p="md" radius="lg" withBorder>
          <Text size="xs" c="dimmed">
            Accounts
          </Text>
          <Title order={3}>{stats.accounts}</Title>
        </Paper>
        <Paper p="md" radius="lg" withBorder>
          <Text size="xs" c="dimmed">
            Transactions
          </Text>
          <Title order={3}>{stats.transactions}</Title>
        </Paper>
      </SimpleGrid>
      <Paper p="md" radius="lg" withBorder>
        <Title order={4} mb="sm">
          System
        </Title>
        <Group>
          <Button component="a" href="/api/cron/process-recurring" variant="light">
            Cron endpoint (manual)
          </Button>
        </Group>
      </Paper>
    </Stack>
  );
}
