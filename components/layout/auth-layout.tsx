"use client";

import {
  Box,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  Title,
  ThemeIcon,
  SimpleGrid,
} from "@mantine/core";
import {
  IconWallet,
  IconChartLine,
  IconShieldCheck,
  IconPigMoney,
} from "@tabler/icons-react";
import { ColorSchemeToggle } from "@/components/ui/color-scheme-toggle";

const features = [
  { icon: IconChartLine, label: "Visual reports & trends" },
  { icon: IconPigMoney, label: "Budget tracking & alerts" },
  { icon: IconShieldCheck, label: "Secure account management" },
];

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box className="auth-layout" mih="100dvh">
      <Box className="auth-layout-toggle">
        <ColorSchemeToggle />
      </Box>

      <Container size="lg" py={{ base: "xl", sm: "xl" }} px="md" mih="100dvh">
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" mih="100%">
          <Stack justify="center" gap="xl" visibleFrom="md" py="xl">
            <Group gap="sm">
              <ThemeIcon size={48} radius="xl" variant="gradient" gradient={{ from: "teal.4", to: "teal.8" }}>
                <IconWallet size={26} />
              </ThemeIcon>
              <div>
                <Title order={1} size="h2">
                  Finance Tracker
                </Title>
                <Text c="dimmed" size="sm">
                  Your money, clearly organized
                </Text>
              </div>
            </Group>

            <Text size="lg" c="dimmed" maw={420} lh={1.6}>
              Track income, expenses, accounts, and budgets in one beautiful dashboard.
              Built for clarity on desktop and mobile.
            </Text>

            <Stack gap="md">
              {features.map(({ icon: Icon, label }) => (
                <Group key={label} gap="sm">
                  <ThemeIcon size={36} radius="md" variant="light" color="teal">
                    <Icon size={18} />
                  </ThemeIcon>
                  <Text fw={500}>{label}</Text>
                </Group>
              ))}
            </Stack>
          </Stack>

          <Stack justify="center" py={{ base: "md", md: "xl" }}>
            <Paper
              withBorder
              shadow="md"
              p={{ base: "lg", sm: "xl" }}
              radius="lg"
              className="auth-card"
              w="100%"
              maw={440}
              mx="auto"
            >
              {children}
            </Paper>
          </Stack>
        </SimpleGrid>
      </Container>
    </Box>
  );
}
