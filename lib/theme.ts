import { createTheme, type MantineColorsTuple } from "@mantine/core";

const teal: MantineColorsTuple = [
  "#e6fcf5",
  "#c3fae8",
  "#96f2d7",
  "#63e6be",
  "#38d9a9",
  "#20c997",
  "#12b886",
  "#0ca678",
  "#099268",
  "#087f5b",
];

export const appTheme = createTheme({
  primaryColor: "teal",
  colors: { teal },
  fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
  headings: {
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
    fontWeight: "700",
  },
  defaultRadius: "lg",
  shadows: {
    sm: "0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)",
    md: "0 4px 12px rgba(0, 0, 0, 0.06), 0 2px 4px rgba(0, 0, 0, 0.04)",
    lg: "0 8px 24px rgba(0, 0, 0, 0.08), 0 4px 8px rgba(0, 0, 0, 0.04)",
  },
  components: {
    Paper: {
      defaultProps: {
        shadow: "sm",
      },
    },
    Button: {
      defaultProps: {
        radius: "md",
      },
    },
    NavLink: {
      styles: {
        root: {
          borderRadius: "var(--mantine-radius-md)",
          fontWeight: 500,
        },
      },
    },
    AppShell: {
      styles: {
        main: {
          background: "var(--app-shell-bg)",
          minHeight: "100dvh",
        },
        navbar: {
          background: "var(--app-navbar-bg)",
          borderRight: "1px solid var(--app-border-color)",
        },
        header: {
          background: "var(--app-header-bg)",
          borderBottom: "1px solid var(--app-border-color)",
          backdropFilter: "blur(12px)",
        },
      },
    },
  },
});
