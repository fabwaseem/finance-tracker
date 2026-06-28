"use client";

import { useState } from "react";
import { Drawer, NavLink, Paper, Stack, Text, UnstyledButton } from "@mantine/core";
import {
  IconLayoutDashboard,
  IconArrowsExchange,
  IconWallet,
  IconChartPie,
  IconMenu2,
  IconCategory,
  IconReportAnalytics,
  IconRepeat,
  IconSettings,
  IconTarget,
  IconCreditCard,
  IconFileImport,
  IconChartLine,
  IconRobot,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { dashboardRoutes, isDashboardNavActive } from "@/lib/routes";

const primaryNavItems = [
  { label: "Home", href: dashboardRoutes.home, icon: IconLayoutDashboard },
  { label: "Activity", href: dashboardRoutes.transactions, icon: IconArrowsExchange },
  { label: "Accounts", href: dashboardRoutes.accounts, icon: IconWallet },
  { label: "Budgets", href: dashboardRoutes.budgets, icon: IconChartPie },
];

const moreNavItems = [
  { label: "Categories", href: dashboardRoutes.categories, icon: IconCategory },
  { label: "Goals", href: dashboardRoutes.goals, icon: IconTarget },
  { label: "Debt", href: dashboardRoutes.debt, icon: IconCreditCard },
  { label: "Import / Export", href: dashboardRoutes.importExport, icon: IconFileImport },
  { label: "Reports", href: dashboardRoutes.reports, icon: IconReportAnalytics },
  { label: "Recurring", href: dashboardRoutes.recurring, icon: IconRepeat },
  { label: "PSX Portfolio", href: dashboardRoutes.portfolio, icon: IconChartLine },
  { label: "AI Assistant", href: dashboardRoutes.ai, icon: IconRobot },
  { label: "Settings", href: dashboardRoutes.settings, icon: IconSettings },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const [drawerOpened, setDrawerOpened] = useState(false);

  const isMoreActive = moreNavItems.some((item) =>
    isDashboardNavActive(pathname, item.href),
  );

  return (
    <>
      <Paper
        hiddenFrom="sm"
        className="mobile-bottom-nav"
        radius={0}
        p="xs"
        withBorder
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 200,
          borderTop: "1px solid var(--app-border-color)",
          background: "var(--app-header-bg)",
          backdropFilter: "blur(12px)",
          paddingBottom: "max(8px, env(safe-area-inset-bottom))",
        }}
      >
        <Stack gap={0}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: 4,
            }}
          >
            {primaryNavItems.map((item) => {
              const isActive = isDashboardNavActive(pathname, item.href);
              const Icon = item.icon;

              return (
                <UnstyledButton
                  key={item.href}
                  component={Link}
                  href={item.href}
                  className={`mobile-nav-item${isActive ? " active" : ""}`}
                  py={6}
                  style={{ borderRadius: 10 }}
                >
                  <Stack align="center" gap={2}>
                    <Icon size={20} stroke={isActive ? 2 : 1.5} />
                    <Text size="10px" fw={isActive ? 700 : 500} lh={1}>
                      {item.label}
                    </Text>
                  </Stack>
                </UnstyledButton>
              );
            })}

            <UnstyledButton
              className={`mobile-nav-item${isMoreActive ? " active" : ""}`}
              py={6}
              style={{ borderRadius: 10 }}
              onClick={() => setDrawerOpened(true)}
            >
              <Stack align="center" gap={2}>
                <IconMenu2 size={20} stroke={isMoreActive ? 2 : 1.5} />
                <Text size="10px" fw={isMoreActive ? 700 : 500} lh={1}>
                  More
                </Text>
              </Stack>
            </UnstyledButton>
          </div>
        </Stack>
      </Paper>

      <Drawer
        opened={drawerOpened}
        onClose={() => setDrawerOpened(false)}
        title="More"
        position="bottom"
        size="auto"
        hiddenFrom="sm"
      >
        <Stack gap={4}>
          {moreNavItems.map((item) => (
            <NavLink
              key={item.href}
              component={Link}
              href={item.href}
              label={item.label}
              leftSection={<item.icon size={18} stroke={1.5} />}
              active={isDashboardNavActive(pathname, item.href)}
              onClick={() => setDrawerOpened(false)}
              variant="light"
            />
          ))}
        </Stack>
      </Drawer>
    </>
  );
}
