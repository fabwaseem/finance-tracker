"use client";

import { useState } from "react";
import { Stack, TextInput, Button, Text, Anchor, Title } from "@mantine/core";
import Link from "next/link";
import { notifications } from "@mantine/notifications";
import { AuthLayout } from "@/components/layout/auth-layout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(data?.message ?? "Failed to send reset email");
      }

      setSent(true);
      notifications.show({
        title: "Check your email",
        message: "If an account exists, a reset link was sent.",
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed to send reset email",
        color: "red",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <Stack gap="lg">
        <div>
          <Title order={3}>Forgot password</Title>
          <Text c="dimmed" size="sm">
            We&apos;ll send you a reset link
          </Text>
        </div>
        {sent ? (
          <Text size="sm" c="dimmed">
            Check your inbox for a password reset link.{" "}
            <Anchor component={Link} href="/login">
              Back to login
            </Anchor>
          </Text>
        ) : (
          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              <TextInput
                label="Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
              />
              <Button type="submit" loading={loading} fullWidth>
                Send reset link
              </Button>
              <Anchor component={Link} href="/login" size="sm" ta="center">
                Back to login
              </Anchor>
            </Stack>
          </form>
        )}
      </Stack>
    </AuthLayout>
  );
}
