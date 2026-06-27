"use client";

import { useState } from "react";
import { Stack, Paper, TextInput, Button, Text, Group, Badge } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/utils/api";
import { PageHeader } from "@/components/ui/page-header";

export default function HouseholdPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const { data: membership } = useQuery({
    queryKey: ["household"],
    queryFn: () => apiFetch<{ household: { name: string; inviteCode: string; members: Array<{ user: { name: string } }> } } | null>("/api/household"),
  });

  const createMutation = useMutation({
    mutationFn: () => apiFetch("/api/household", { method: "POST", body: JSON.stringify({ action: "create", name }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["household"] }),
  });

  const joinMutation = useMutation({
    mutationFn: () => apiFetch("/api/household", { method: "POST", body: JSON.stringify({ action: "join", inviteCode }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["household"] }),
  });

  return (
    <Stack gap="lg">
      <PageHeader title="Household" description="Share budgets with family members" />

      {membership?.household ? (
        <Paper p="md" radius="lg" withBorder>
          <Text fw={600}>{membership.household.name}</Text>
          <Text size="sm" c="dimmed">Invite code: {membership.household.inviteCode}</Text>
          <Group mt="md" gap="xs">
            {membership.household.members.map((m, i) => (
              <Badge key={i}>{m.user.name}</Badge>
            ))}
          </Group>
        </Paper>
      ) : (
        <>
          <Paper p="md" radius="lg" withBorder>
            <Text fw={600} mb="sm">Create household</Text>
            <Group>
              <TextInput placeholder="Household name" value={name} onChange={(e) => setName(e.currentTarget.value)} />
              <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>Create</Button>
            </Group>
          </Paper>
          <Paper p="md" radius="lg" withBorder>
            <Text fw={600} mb="sm">Join with invite code</Text>
            <Group>
              <TextInput placeholder="Invite code" value={inviteCode} onChange={(e) => setInviteCode(e.currentTarget.value)} />
              <Button loading={joinMutation.isPending} onClick={() => joinMutation.mutate()}>Join</Button>
            </Group>
          </Paper>
        </>
      )}
    </Stack>
  );
}
