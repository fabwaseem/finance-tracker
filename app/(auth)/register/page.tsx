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
import { signUpSchema, type SignUpInput } from "@/lib/validations/auth";
import { signUp } from "@/lib/auth-client";
import { dashboardRoutes } from "@/lib/routes";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setLoading(true);
    try {
      const result = await signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      if (result.error) {
        notifications.show({
          title: "Registration failed",
          message: result.error.message ?? "Could not create account",
          color: "red",
        });
        return;
      }

      notifications.show({
        title: "Account created",
        message: "Welcome! Your default accounts and categories are ready.",
        color: "teal",
      });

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
        <Title order={3}>Create account</Title>
        <Text c="dimmed" size="sm">
          Start tracking your finances today
        </Text>
      </div>

      <GoogleSignInButton label="Sign up with Google" />

      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="name"
            control={form.control}
            render={({ field }) => (
              <TextInput
                label="Full Name"
                placeholder="John Doe"
                size="md"
                {...field}
                error={form.formState.errors.name?.message}
              />
            )}
          />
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
                placeholder="Min. 8 characters"
                size="md"
                {...field}
                error={form.formState.errors.password?.message}
              />
            )}
          />
          <Controller
            name="confirmPassword"
            control={form.control}
            render={({ field }) => (
              <PasswordInput
                label="Confirm Password"
                placeholder="Repeat password"
                size="md"
                {...field}
                error={form.formState.errors.confirmPassword?.message}
              />
            )}
          />
          <Button type="submit" fullWidth size="md" loading={loading} mt="sm">
            Create account
          </Button>
        </Stack>
      </form>

      <Text ta="center" size="sm" c="dimmed">
        Already have an account?{" "}
        <Anchor component={Link} href="/login" fw={600}>
          Sign in
        </Anchor>
      </Text>
    </Stack>
  );
}
