"use client";

import { useEffect, useRef, useState } from "react";
import { Modal, Stack, Text, Button, Stepper, Group } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useRouter } from "next/navigation";
import { usePreferences, useUpdatePreferences } from "@/hooks/use-ai";
import { dashboardRoutes } from "@/lib/routes";

export function OnboardingWizard() {
  const [opened, { open, close }] = useDisclosure(false);
  const [step, setStep] = useState(0);
  const { data: preferences, isLoading } = usePreferences();
  const updatePrefs = useUpdatePreferences();
  const router = useRouter();

  const hasPrompted = useRef(false);

  useEffect(() => {
    if (isLoading || hasPrompted.current || !preferences) return;
    if (!preferences.onboardingCompleted) {
      hasPrompted.current = true;
      open();
    }
  }, [isLoading, preferences?.onboardingCompleted, open]);

  const finish = async () => {
    await updatePrefs.mutateAsync({ onboardingCompleted: true });
    close();
  };

  return (
    <Modal opened={opened} onClose={close} title="Welcome to Finance Tracker" size="lg" centered>
      <Stepper active={step} onStepClick={setStep} allowNextStepsSelect={false}>
        <Stepper.Step label="Start" description="Overview">
          <Stack gap="sm" py="md">
            <Text size="sm">
              Track accounts, transactions, budgets, and goals in one place. Complete this quick tour
              to get started.
            </Text>
          </Stack>
        </Stepper.Step>
        <Stepper.Step label="Accounts" description="Add money">
          <Stack gap="sm" py="md">
            <Text size="sm">Create your first account under Accounts — checking, savings, or cash.</Text>
            <Button variant="light" onClick={() => router.push(dashboardRoutes.accounts)}>
              Go to Accounts
            </Button>
          </Stack>
        </Stepper.Step>
        <Stepper.Step label="Transactions" description="Track spending">
          <Stack gap="sm" py="md">
            <Text size="sm">Log income and expenses, or use AI to parse natural language entries.</Text>
            <Button variant="light" onClick={() => router.push(dashboardRoutes.transactions)}>
              Go to Transactions
            </Button>
          </Stack>
        </Stepper.Step>
        <Stepper.Step label="Budgets" description="Stay on track">
          <Stack gap="sm" py="md">
            <Text size="sm">Set monthly or recurring budgets and get alerts when you approach limits.</Text>
            <Button variant="light" onClick={() => router.push(dashboardRoutes.budgets)}>
              Go to Budgets
            </Button>
          </Stack>
        </Stepper.Step>
      </Stepper>
      <Group justify="space-between" mt="lg">
        <Button variant="default" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
          Back
        </Button>
        {step < 3 ? (
          <Button onClick={() => setStep(step + 1)}>Next</Button>
        ) : (
          <Button onClick={finish} loading={updatePrefs.isPending}>
            Finish
          </Button>
        )}
      </Group>
    </Modal>
  );
}
