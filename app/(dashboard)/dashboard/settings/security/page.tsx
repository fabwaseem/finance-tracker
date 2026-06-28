"use client";

import { useState } from "react";
import { Stack, Paper, Title, Text, PasswordInput, Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { resetPassword, changePassword } from "@/lib/auth-client";

export default function SecuritySettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notifications.show({ title: "Error", message: "Passwords do not match", color: "red" });
      return;
    }

    setLoading(true);
    try {
      await changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      notifications.show({ title: "Saved", message: "Password updated", color: "teal" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed to change password",
        color: "red",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Title order={4} size="h5" mb="sm">
        Change password
      </Title>
      <Text size="sm" c="dimmed" mb="md">
        Update your password and revoke other active sessions.
      </Text>
      <form onSubmit={handleChangePassword}>
        <Stack gap="md" maw={420}>
          <PasswordInput
            label="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.currentTarget.value)}
            required
          />
          <PasswordInput
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.currentTarget.value)}
            required
            minLength={8}
          />
          <PasswordInput
            label="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.currentTarget.value)}
            required
          />
          <Button type="submit" loading={loading} w="fit-content">
            Update password
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}
