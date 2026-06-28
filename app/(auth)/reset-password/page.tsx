"use client";

import { Suspense, useState } from "react";
import { Stack, TextInput, Button, Text, Anchor, Title, PasswordInput } from "@mantine/core";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { notifications } from "@mantine/notifications";
import { resetPassword } from "@/lib/auth-client";
import { AuthLayout } from "@/components/layout/auth-layout";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      notifications.show({ title: "Error", message: "Passwords do not match", color: "red" });
      return;
    }
    if (!token) {
      notifications.show({ title: "Error", message: "Invalid reset link", color: "red" });
      return;
    }

    setLoading(true);
    try {
      await resetPassword({ newPassword: password, token });
      notifications.show({ title: "Success", message: "Password updated", color: "teal" });
      router.push("/login");
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed to reset password",
        color: "red",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        <PasswordInput
          label="New password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.currentTarget.value)}
        />
        <PasswordInput
          label="Confirm password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.currentTarget.value)}
        />
        <Button type="submit" loading={loading} fullWidth>
          Reset password
        </Button>
        <Anchor component={Link} href="/login" size="sm" ta="center">
          Back to login
        </Anchor>
      </Stack>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <Stack gap="lg">
        <div>
          <Title order={3}>Reset password</Title>
          <Text c="dimmed" size="sm">
            Choose a new password
          </Text>
        </div>
        <Suspense fallback={<Text c="dimmed">Loading...</Text>}>
          <ResetPasswordForm />
        </Suspense>
      </Stack>
    </AuthLayout>
  );
}
