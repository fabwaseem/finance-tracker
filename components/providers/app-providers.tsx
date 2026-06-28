"use client";

import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { QueryProvider } from "./query-provider";
import { PwaRegister } from "./pwa-register";
import { appTheme } from "@/lib/theme";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <MantineProvider theme={appTheme} defaultColorScheme="auto">
        <ModalsProvider>
          <Notifications position="top-right" containerWidth={380} />
          <PwaRegister />
          {children}
        </ModalsProvider>
      </MantineProvider>
    </QueryProvider>
  );
}
