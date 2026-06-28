"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { dashboardRoutes } from "@/lib/routes";

export function KeyboardShortcuts() {
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "?" && event.shiftKey) {
        event.preventDefault();
        router.push(dashboardRoutes.settings);
        return;
      }

      if (event.key === "g") {
        const next = (e: KeyboardEvent) => {
          window.removeEventListener("keydown", next);
          if (e.key === "d") router.push(dashboardRoutes.home);
          if (e.key === "t") router.push(dashboardRoutes.transactions);
          if (e.key === "a") router.push(dashboardRoutes.accounts);
          if (e.key === "b") router.push(dashboardRoutes.budgets);
        };
        window.addEventListener("keydown", next, { once: true });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
