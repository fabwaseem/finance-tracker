export const DASHBOARD_BASE = "/dashboard";

export const dashboardRoutes = {
  home: DASHBOARD_BASE,
  accounts: `${DASHBOARD_BASE}/accounts`,
  transactions: `${DASHBOARD_BASE}/transactions`,
  categories: `${DASHBOARD_BASE}/categories`,
  budgets: `${DASHBOARD_BASE}/budgets`,
  reports: `${DASHBOARD_BASE}/reports`,
  settings: `${DASHBOARD_BASE}/settings`,
} as const;

export function isDashboardNavActive(pathname: string, href: string) {
  if (href === DASHBOARD_BASE) {
    return pathname === DASHBOARD_BASE;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
