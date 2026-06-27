"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Text,
  Stack,
  Paper,
  TextInput,
  Select,
  Button,
  Group,
  Divider,
  Title,
  Switch,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconSun, IconMoon, IconDeviceDesktop, IconRobot } from "@tabler/icons-react";
import { updateProfileSchema, type UpdateProfileInput } from "@/lib/validations/auth";
import { useProfile, useUpdateProfile } from "@/hooks/use-finance";
import { usePreferences, useUpdatePreferences } from "@/hooks/use-ai";
import { CURRENCY_SELECT_OPTIONS, FALLBACK_CURRENCY } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/format";
import { PageHeader } from "@/components/ui/page-header";
import { ColorSchemeToggle } from "@/components/ui/color-scheme-toggle";

export default function SettingsPage() {
  const { data: profile, isLoading } = useProfile();
  const updateMutation = useUpdateProfile();
  const { data: preferences } = usePreferences();
  const updatePrefsMutation = useUpdatePreferences();
  const { colorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme("light");

  const { reset, control, handleSubmit, formState } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: "",
      currency: FALLBACK_CURRENCY,
    },
  });

  useEffect(() => {
    if (!profile) return;

    reset({
      name: profile.name,
      currency: profile.currency,
    });
  }, [profile?.id, profile?.name, profile?.currency, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateMutation.mutateAsync(values);
      notifications.show({
        title: "Saved",
        message: "Profile updated successfully",
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed to save",
        color: "red",
      });
    }
  });

  const schemeLabel =
    colorScheme === "auto"
      ? `System (${computed})`
      : colorScheme.charAt(0).toUpperCase() + colorScheme.slice(1);

  return (
    <Stack gap="lg">
      <PageHeader
        title="Settings"
        description="Manage your profile and preferences"
      />

      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card" maw={640}>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4} size="h5">
              Appearance
            </Title>
            <Text size="sm" c="dimmed">
              Currently: {schemeLabel}
            </Text>
          </div>
          <ColorSchemeToggle />
        </Group>
        <Group gap="lg">
          <Group gap="xs">
            <IconSun size={16} />
            <Text size="sm">Light</Text>
          </Group>
          <Group gap="xs">
            <IconMoon size={16} />
            <Text size="sm">Dark</Text>
          </Group>
          <Group gap="xs">
            <IconDeviceDesktop size={16} />
            <Text size="sm">System</Text>
          </Group>
        </Group>
      </Paper>

      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card" maw={640}>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4} size="h5">
              AI Features
            </Title>
            <Text size="sm" c="dimmed">
              Enable OpenAI-powered parsing, insights, and coaching
            </Text>
          </div>
          <IconRobot size={24} color="var(--mantine-color-teal-6)" />
        </Group>
        <Switch
          label="Enable AI assistant"
          description="When disabled, AI tools are hidden and API calls are blocked"
          checked={preferences?.aiEnabled ?? true}
          onChange={async (e) => {
            try {
              await updatePrefsMutation.mutateAsync({ aiEnabled: e.currentTarget.checked });
              notifications.show({
                title: "Saved",
                message: e.currentTarget.checked ? "AI features enabled" : "AI features disabled",
                color: "teal",
              });
            } catch (error) {
              notifications.show({
                title: "Error",
                message: error instanceof Error ? error.message : "Failed to save",
                color: "red",
              });
            }
          }}
          disabled={updatePrefsMutation.isPending}
        />
      </Paper>

      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card" maw={640}>
        <Title order={4} size="h5" mb="md">
          Profile
        </Title>
        <form onSubmit={onSubmit}>
          <Stack gap="md">
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextInput
                  label="Display Name"
                  size="md"
                  {...field}
                  error={formState.errors.name?.message}
                />
              )}
            />

            <TextInput
              label="Email"
              value={profile?.email ?? ""}
              disabled
              size="md"
              description="Email cannot be changed"
            />

            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <Select
                  label="Default Currency"
                  size="md"
                  data={CURRENCY_SELECT_OPTIONS}
                  {...field}
                  error={formState.errors.currency?.message}
                />
              )}
            />

            {profile?.createdAt && (
              <Text size="sm" c="dimmed">
                Member since {formatDate(profile.createdAt)}
              </Text>
            )}

            <Group justify="flex-end">
              <Button
                type="submit"
                loading={updateMutation.isPending}
                disabled={isLoading}
                size="md"
              >
                Save Changes
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>

      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card" maw={640}>
        <Title order={4} size="h5" mb="sm">
          About
        </Title>
        <Divider mb="md" />
        <Stack gap="xs">
          <Text size="sm">
            <Text span fw={600}>
              Finance Tracker
            </Text>{" "}
            — track accounts, income, expenses, budgets, and reports in one place.
          </Text>
        </Stack>
      </Paper>
    </Stack>
  );
}
