"use client";

import { Paper, UnstyledButton, Stack, Text } from "@mantine/core";
import {
  IconLayoutDashboard,
  IconArrowsExchange,
  IconWallet,
  IconChartPie,
  IconMenu2,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { dashboardRoutes, isDashboardNavActive } from "@/lib/routes";

const mobileNavItems = [
  { label: "Home", href: dashboardRoutes.home, icon: IconLayoutDashboard },
  { label: "Activity", href: dashboardRoutes.transactions, icon: IconArrowsExchange },
  { label: "Accounts", href: dashboardRoutes.accounts, icon: IconWallet },
  { label: "Budgets", href: dashboardRoutes.budgets, icon: IconChartPie },
  { label: "More", href: dashboardRoutes.settings, icon: IconMenu2 },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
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
          {mobileNavItems.map((item) => {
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
        </div>
      </Stack>
    </Paper>
  );
}
