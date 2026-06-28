"use client";

import { Stack, Paper, NavLink, Group } from "@mantine/core";
import {
  IconUser,
  IconShield,
  IconDevices,
  IconKey,
  IconTrash,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { dashboardRoutes } from "@/lib/routes";

const settingsLinks = [
  { label: "General", href: dashboardRoutes.settings, icon: IconUser },
  { label: "Security", href: `${dashboardRoutes.settings}/security`, icon: IconShield },
  { label: "Sessions", href: dashboardRoutes.sessions, icon: IconDevices },
  { label: "Integrations", href: `${dashboardRoutes.settings}/integrations`, icon: IconKey },
  { label: "Delete account", href: `${dashboardRoutes.settings}/delete`, icon: IconTrash },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <Stack gap="lg">
      <PageHeader title="Settings" description="Manage your profile, security, and integrations" />
      <Group align="flex-start" wrap="nowrap" gap="lg">
        <Paper p="sm" radius="lg" withBorder w={{ base: "100%", sm: 240 }} visibleFrom="sm">
          <Stack gap={4}>
            {settingsLinks.map((link) => (
              <NavLink
                key={link.href}
                component={Link}
                href={link.href}
                label={link.label}
                leftSection={<link.icon size={16} />}
                active={pathname === link.href}
              />
            ))}
          </Stack>
        </Paper>
        <Stack style={{ flex: 1, minWidth: 0 }}>{children}</Stack>
      </Group>
    </Stack>
  );
}
