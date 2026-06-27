"use client";

import { Stack, Paper, Title, Text, Button } from "@mantine/core";
import { PageHeader } from "@/components/ui/page-header";

export default function AdminPage() {
  return (
    <Stack gap="lg">
      <PageHeader title="Admin" description="Support and system overview" />
      <Paper p="md" radius="lg" withBorder>
        <Title order={4} mb="sm">Admin panel</Title>
        <Text size="sm" c="dimmed" mb="md">
          Access restricted to emails listed in ADMIN_EMAILS environment variable.
        </Text>
        <Button variant="light" disabled>View all users (requires admin role)</Button>
      </Paper>
    </Stack>
  );
}
