"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Title,
  Text,
  TextInput,
  PasswordInput,
  Button,
  Stack,
  Anchor,
  Group,
  ThemeIcon,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconWallet } from "@tabler/icons-react";
import Link from "next/link";
import { signInSchema, type SignInInput } from "@/lib/validations/auth";
import { signIn } from "@/lib/auth-client";
import { dashboardRoutes } from "@/lib/routes";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setLoading(true);
    try {
      const result = await signIn.email({
        email: values.email,
        password: values.password,
      });

      if (result.error) {
        notifications.show({
          title: "Sign in failed",
          message: result.error.message ?? "Invalid credentials",
          color: "red",
        });
        return;
      }

      router.push(dashboardRoutes.home);
      router.refresh();
    } finally {
      setLoading(false);
    }
  });

  return (
    <Stack gap="lg">
      <Group gap="sm" hiddenFrom="md">
        <ThemeIcon size={40} radius="xl" variant="gradient" gradient={{ from: "teal.4", to: "teal.8" }}>
          <IconWallet size={22} />
        </ThemeIcon>
        <Title order={2}>Finance Tracker</Title>
      </Group>

      <div>
        <Title order={3}>Welcome back</Title>
        <Text c="dimmed" size="sm">
          Sign in to manage your finances
        </Text>
      </div>

      <GoogleSignInButton />

      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="email"
            control={form.control}
            render={({ field }) => (
              <TextInput
                label="Email"
                placeholder="you@example.com"
                size="md"
                {...field}
                error={form.formState.errors.email?.message}
              />
            )}
          />
          <Controller
            name="password"
            control={form.control}
            render={({ field }) => (
              <PasswordInput
                label="Password"
                placeholder="Your password"
                size="md"
                {...field}
                error={form.formState.errors.password?.message}
              />
            )}
          />
          <Button type="submit" fullWidth size="md" loading={loading} mt="sm">
            Sign in
          </Button>
          <Text ta="right" size="sm">
            <Anchor component={Link} href="/forgot-password" fw={500}>
              Forgot password?
            </Anchor>
          </Text>
        </Stack>
      </form>

      <Text ta="center" size="sm" c="dimmed">
        Don&apos;t have an account?{" "}
        <Anchor component={Link} href="/register" fw={600}>
          Create one
        </Anchor>
      </Text>
    </Stack>
  );
}
