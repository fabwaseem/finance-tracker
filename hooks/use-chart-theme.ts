"use client";

import { useComputedColorScheme } from "@mantine/core";

export function useChartTheme() {
  const colorScheme = useComputedColorScheme("light");
  const isDark = colorScheme === "dark";

  return {
    isDark,
    grid: isDark ? "#373A40" : "#E9ECEF",
    axis: isDark ? "#909296" : "#868E96",
    tooltipBg: isDark ? "#25262B" : "#FFFFFF",
    tooltipBorder: isDark ? "#373A40" : "#E9ECEF",
    income: "#12b886",
    expense: "#fa5252",
  };
}
