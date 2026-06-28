"use client";

import { useState } from "react";
import { Stack, Paper, Title, Text, TextInput, Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { modals } from "@mantine/modals";
import { useRouter } from "next/navigation";
import { useProfile } from "@/hooks/use-finance";
import { useDeleteAccount } from "@/hooks/use-settings";
import { signOut } from "@/lib/auth-client";

export default function DeleteAccountPage() {
  const { data: profile } = useProfile();
  const deleteMutation = useDeleteAccount();
  const router = useRouter();
  const [confirmEmail, setConfirmEmail] = useState("");

  const handleDelete = () => {
    modals.openConfirmModal({
      title: "Delete account permanently?",
      children: (
        <Text size="sm">
          This removes all your data. A backup export is returned once before deletion.
        </Text>
      ),
      labels: { confirm: "Delete forever", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(confirmEmail);
          await signOut();
          router.push("/login");
          notifications.show({
            title: "Account deleted",
            message: "Your account has been removed",
            color: "teal",
          });
        } catch (error) {
          notifications.show({
            title: "Error",
            message: error instanceof Error ? error.message : "Failed",
            color: "red",
          });
        }
      },
    });
  };

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Title order={4} size="h5" mb="sm" c="red">
        Delete account
      </Title>
      <Text size="sm" c="dimmed" mb="md">
        Type your email <strong>{profile?.email}</strong> to confirm permanent deletion.
      </Text>
      <Stack gap="md" maw={420}>
        <TextInput
          label="Confirm email"
          value={confirmEmail}
          onChange={(e) => setConfirmEmail(e.currentTarget.value)}
        />
        <Button
          color="red"
          loading={deleteMutation.isPending}
          disabled={confirmEmail !== profile?.email}
          onClick={handleDelete}
        >
          Delete my account
        </Button>
      </Stack>
    </Paper>
  );
}
