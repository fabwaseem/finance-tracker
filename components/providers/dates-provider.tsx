"use client";

import { DatesProvider } from "@mantine/dates";

export function DatesProviderWrapper({ children }: { children: React.ReactNode }) {
  return <DatesProvider settings={{ locale: "en", firstDayOfWeek: 0 }}>{children}</DatesProvider>;
}
