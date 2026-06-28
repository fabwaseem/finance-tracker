"use client";

import {
  AppShell,
  Burger,
  Group,
  NavLink,
  Text,
  Avatar,
  Menu,
  Button,
  rem,
  Box,
  Stack,
  Divider,
  ScrollArea,
} from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import {
  IconLayoutDashboard,
  IconWallet,
  IconArrowsExchange,
  IconCategory,
  IconChartPie,
  IconRepeat,
  IconArrowsRightLeft,
  IconChartLine,
  IconReportAnalytics,
  IconTarget,
  IconCreditCard,
  IconFileImport,
  IconSettings,
  IconLogout,
  IconChevronDown,
  IconRobot,
  IconChartBar,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { ColorSchemeToggle } from "@/components/ui/color-scheme-toggle";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { dashboardRoutes, isDashboardNavActive } from "@/lib/routes";

const navItems = [
  { label: "Dashboard", href: dashboardRoutes.home, icon: IconLayoutDashboard },
  { label: "Accounts", href: dashboardRoutes.accounts, icon: IconWallet },
  { label: "Transactions", href: dashboardRoutes.transactions, icon: IconArrowsExchange },
  { label: "Categories", href: dashboardRoutes.categories, icon: IconCategory },
  { label: "Budgets", href: dashboardRoutes.budgets, icon: IconChartPie },
  { label: "Recurring", href: dashboardRoutes.recurring, icon: IconRepeat },
  { label: "Scheduled Transfers", href: dashboardRoutes.scheduledTransfers, icon: IconArrowsRightLeft },
  { label: "PSX Portfolio", href: dashboardRoutes.portfolio, icon: IconChartLine },
  { label: "Goals", href: dashboardRoutes.goals, icon: IconTarget },
  { label: "Debt", href: dashboardRoutes.debt, icon: IconCreditCard },
  { label: "Import / Export", href: dashboardRoutes.importExport, icon: IconFileImport },
  { label: "Reports", href: dashboardRoutes.reports, icon: IconReportAnalytics },
  { label: "Insights", href: dashboardRoutes.insights, icon: IconChartBar },
  { label: "AI Assistant", href: dashboardRoutes.ai, icon: IconRobot },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [opened, { toggle, close }] = useDisclosure();
  const isMobile = useMediaQuery("(max-width: 48em)", false, {
    getInitialValueInEffect: true,
  });
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const handleNavClick = () => {
    if (isMobile) close();
  };

  return (
    <>
      <AppShell
        header={{ height: { base: 56, sm: 64 } }}
        navbar={{
          width: 280,
          breakpoint: "sm",
          collapsed: { mobile: !opened },
        }}
        padding={{ base: "sm", sm: "md", lg: "xl" }}
        className="dashboard-shell"
      >
        <AppShell.Header>
          <Group h="100%" px={{ base: "sm", sm: "md" }} justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
              <Button
                component={Link}
                href={dashboardRoutes.home}
                variant="subtle"
                color="gray"
                px="xs"
                styles={{ root: { height: "auto" } }}
              >
                <Group gap="xs" wrap="nowrap">
                  <Box
                    w={36}
                    h={36}
                    style={{
                      borderRadius: 10,
                      display: "grid",
                      placeItems: "center",
                      background: "linear-gradient(135deg, var(--mantine-color-teal-5), var(--mantine-color-teal-7))",
                      flexShrink: 0,
                    }}
                  >
                    <IconWallet size={18} color="white" />
                  </Box>
                  <Text fw={700} size="md" visibleFrom="xs" truncate>
                    Finance Tracker
                  </Text>
                </Group>
              </Button>
            </Group>

            <Group gap="xs" wrap="nowrap">
              <NotificationBell />
              <ColorSchemeToggle />
              <Menu shadow="md" width={220} position="bottom-end">
                <Menu.Target>
                  <Button
                    variant="subtle"
                    color="gray"
                    aria-label="Account menu"
                    px="xs"
                    styles={{ root: { height: "auto" } }}
                    rightSection={
                      <IconChevronDown style={{ width: rem(14), height: rem(14) }} />
                    }
                  >
                    <Group gap="xs" wrap="nowrap">
                      <Avatar radius="xl" color="teal" size="md">
                        {session?.user?.name?.charAt(0)?.toUpperCase() ?? "U"}
                      </Avatar>
                      <Box visibleFrom="md">
                        <Text size="sm" fw={500} lh={1.2} truncate maw={140}>
                          {session?.user?.name ?? "User"}
                        </Text>
                        <Text size="xs" c="dimmed" truncate maw={140}>
                          {session?.user?.email}
                        </Text>
                      </Box>
                    </Group>
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>{session?.user?.email}</Menu.Label>
                  <Menu.Item
                    component={Link}
                    href={dashboardRoutes.settings}
                    leftSection={<IconSettings size={14} />}
                  >
                    Settings
                  </Menu.Item>
                  <Menu.Divider />
                  <Menu.Item
                    color="red"
                    leftSection={<IconLogout size={14} />}
                    onClick={handleSignOut}
                  >
                    Sign out
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar p="md">
          <Stack justify="space-between" h="100%" gap="md">
            <ScrollArea flex={1} type="auto" offsetScrollbars>
              <Stack gap={4}>
                <Text className="nav-section-label">Menu</Text>
                {navItems.map((item) => (
                  <NavLink
                    key={item.href}
                    component={Link}
                    href={item.href}
                    label={item.label}
                    leftSection={<item.icon size={18} stroke={1.5} />}
                    active={isDashboardNavActive(pathname, item.href)}
                    onClick={handleNavClick}
                    variant="light"
                  />
                ))}
              </Stack>
            </ScrollArea>

            <Box>
              <Divider mb="sm" />
              <NavLink
                component={Link}
                href={dashboardRoutes.settings}
                label="Settings"
                leftSection={<IconSettings size={18} stroke={1.5} />}
                active={isDashboardNavActive(pathname, dashboardRoutes.settings)}
                onClick={handleNavClick}
                variant="light"
              />
            </Box>
          </Stack>
        </AppShell.Navbar>

        <AppShell.Main className="dashboard-main">
          <Box className="page-container">{children}</Box>
        </AppShell.Main>
      </AppShell>

      <MobileBottomNav />
    </>
  );
}
