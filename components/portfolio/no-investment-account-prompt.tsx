"use client";

import Link from "next/link";
import { Button, Paper, Stack, Text, Title } from "@mantine/core";
import { IconWallet } from "@tabler/icons-react";
import { dashboardRoutes } from "@/lib/routes";

type NoInvestmentAccountPromptProps = {
  onCreateAccount?: () => void;
};

export function NoInvestmentAccountPrompt({ onCreateAccount }: NoInvestmentAccountPromptProps) {
  return (
    <Paper p="xl" radius="lg" withBorder>
      <Stack align="center" gap="md" ta="center">
        <IconWallet size={40} stroke={1.5} color="var(--mantine-color-teal-6)" />
        <Title order={3} size="h4">
          Create an investment account first
        </Title>
        <Text size="sm" c="dimmed" maw={420}>
          PSX stocks must be linked to an investment account. Cash is deducted when you add
          existing positions or record buy transactions, and credited when you sell.
        </Text>
        {onCreateAccount ? (
          <Button onClick={onCreateAccount}>Create investment account</Button>
        ) : (
          <Button component={Link} href={dashboardRoutes.accounts}>
            Create investment account
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
