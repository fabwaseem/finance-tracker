export const DASHBOARD_BASE = "/dashboard";

export const dashboardRoutes = {
  home: DASHBOARD_BASE,
  accounts: `${DASHBOARD_BASE}/accounts`,
  accountDetail: (id: string) => `${DASHBOARD_BASE}/accounts/${id}`,
  transactions: `${DASHBOARD_BASE}/transactions`,
  categories: `${DASHBOARD_BASE}/categories`,
  budgets: `${DASHBOARD_BASE}/budgets`,
  recurring: `${DASHBOARD_BASE}/recurring`,
  scheduledTransfers: `${DASHBOARD_BASE}/scheduled-transfers`,
  portfolio: `${DASHBOARD_BASE}/portfolio`,
  goals: `${DASHBOARD_BASE}/goals`,
  debt: `${DASHBOARD_BASE}/debt`,
  importExport: `${DASHBOARD_BASE}/import-export`,
  reports: `${DASHBOARD_BASE}/reports`,
  ai: `${DASHBOARD_BASE}/ai`,
  insights: `${DASHBOARD_BASE}/insights`,
  household: `${DASHBOARD_BASE}/household`,
  bankSync: `${DASHBOARD_BASE}/bank-sync`,
  admin: `${DASHBOARD_BASE}/admin`,
  settings: `${DASHBOARD_BASE}/settings`,
  sessions: `${DASHBOARD_BASE}/settings/sessions`,
} as const;

export function isDashboardNavActive(pathname: string, href: string) {
  if (href === DASHBOARD_BASE) {
    return pathname === DASHBOARD_BASE;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
