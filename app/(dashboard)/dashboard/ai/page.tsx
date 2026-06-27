"use client";

import { useState } from "react";
import {
  Text,
  SimpleGrid,
  Paper,
  Stack,
  Button,
  Group,
  Tabs,
  Textarea,
  Alert,
  Badge,
  Loader,
} from "@mantine/core";
import {
  IconSparkles,
  IconMessage,
  IconCamera,
  IconChartBar,
  IconReceiptTax,
  IconBulb,
  IconAlertTriangle,
  IconTrendingUp,
  IconTarget,
  IconCalculator,
} from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { PageHeader } from "@/components/ui/page-header";
import { NaturalLanguageInput } from "@/components/ai/natural-language-input";
import { SmsParser } from "@/components/ai/sms-parser";
import { ReceiptUpload } from "@/components/ai/receipt-upload";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import {
  useAiEnabled,
  useNarrativeReport,
  useTaxPrep,
  useWhatIf,
  useDetectBills,
  useAnomalies,
  useSavingsTips,
  useCashFlowForecast,
  useGoalPlan,
} from "@/hooks/use-ai";
import { useUserCurrency } from "@/hooks/use-finance";
import { getCurrentMonthYear } from "@/lib/utils/format";
import type { TransactionDraft } from "@/lib/types/ai";

export default function AiPage() {
  const { aiEnabled } = useAiEnabled();
  const { currency } = useUserCurrency();
  const { month, year } = getCurrentMonthYear();
  const [opened, { open, close }] = useDisclosure(false);
  const [draft, setDraft] = useState<TransactionDraft | null>(null);

  const narrativeMutation = useNarrativeReport();
  const taxMutation = useTaxPrep();
  const whatIfMutation = useWhatIf();
  const billsMutation = useDetectBills();
  const anomaliesMutation = useAnomalies();
  const savingsMutation = useSavingsTips();
  const forecastMutation = useCashFlowForecast();
  const goalMutation = useGoalPlan();

  const [whatIfText, setWhatIfText] = useState("");
  const [goalName, setGoalName] = useState("");
  const [goalAmount, setGoalAmount] = useState("");

  const handleDraft = (d: TransactionDraft) => {
    setDraft(d);
    open();
  };

  const run = async (
    fn: () => Promise<unknown>,
    success: string,
  ) => {
    try {
      await fn();
      notifications.show({ title: "Done", message: success, color: "teal" });
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Request failed",
        color: "red",
      });
    }
  };

  if (!aiEnabled) {
    return (
      <Stack gap="lg">
        <PageHeader
          title="AI Assistant"
          description="Smart tools powered by OpenAI"
        />
        <Alert color="gray" title="AI features disabled">
          Enable AI in Settings to use these tools.
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="AI Assistant"
        description="Parse transactions, get insights, and plan your finances"
      />

      <Tabs defaultValue="parse">
        <Tabs.List>
          <Tabs.Tab value="parse" leftSection={<IconSparkles size={14} />}>
            Parse
          </Tabs.Tab>
          <Tabs.Tab value="insights" leftSection={<IconChartBar size={14} />}>
            Insights
          </Tabs.Tab>
          <Tabs.Tab value="planning" leftSection={<IconTarget size={14} />}>
            Planning
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="parse" pt="md">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Paper p="lg" radius="lg" className="chart-card">
              <Stack gap="md">
                <Group gap="xs">
                  <IconSparkles size={18} />
                  <Text fw={600}>Natural Language</Text>
                </Group>
                <NaturalLanguageInput onDraft={handleDraft} />
              </Stack>
            </Paper>
            <SmsParser onDraft={handleDraft} />
            <ReceiptUpload onDraft={handleDraft} currency={currency} />
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="insights" pt="md">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <InsightCard
              title="Monthly Narrative Report"
              icon={<IconChartBar size={18} />}
              loading={narrativeMutation.isPending}
              onRun={() =>
                run(() => narrativeMutation.mutateAsync({ month, year }), "Report generated")
              }
              content={narrativeMutation.data?.report}
            />
            <InsightCard
              title="Tax Prep Summary"
              icon={<IconReceiptTax size={18} />}
              loading={taxMutation.isPending}
              onRun={() => run(() => taxMutation.mutateAsync(year), "Summary generated")}
              content={taxMutation.data?.summary}
            />
            <InsightCard
              title="Detect Recurring Bills"
              icon={<IconMessage size={18} />}
              loading={billsMutation.isPending}
              onRun={() => run(() => billsMutation.mutateAsync(), "Bills analyzed")}
              content={
                billsMutation.data?.bills
                  ?.map((b) => `${b.description}: ${b.amount} (${b.frequency})`)
                  .join("\n") || undefined
              }
            />
            <InsightCard
              title="Spending Anomalies"
              icon={<IconAlertTriangle size={18} />}
              loading={anomaliesMutation.isPending}
              onRun={() => run(() => anomaliesMutation.mutateAsync(), "Anomalies checked")}
              content={
                anomaliesMutation.data?.alerts
                  ?.map((a) => `[${a.severity}] ${a.title}: ${a.message}`)
                  .join("\n\n") || undefined
              }
            />
            <InsightCard
              title="Savings Opportunities"
              icon={<IconBulb size={18} />}
              loading={savingsMutation.isPending}
              onRun={() => run(() => savingsMutation.mutateAsync(), "Tips generated")}
              content={
                savingsMutation.data?.tips
                  ?.map((t) => `${t.title}: ${t.message}`)
                  .join("\n\n") || undefined
              }
            />
            <InsightCard
              title="Cash Flow Forecast"
              icon={<IconTrendingUp size={18} />}
              loading={forecastMutation.isPending}
              onRun={() => run(() => forecastMutation.mutateAsync(), "Forecast generated")}
              content={forecastMutation.data?.forecast}
            />
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="planning" pt="md">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Paper p="lg" radius="lg" className="chart-card">
              <Stack gap="md">
                <Group gap="xs">
                  <IconCalculator size={18} />
                  <Text fw={600}>What-If Simulator</Text>
                </Group>
                <Textarea
                  placeholder="What if I cut dining out by 50% for 3 months?"
                  value={whatIfText}
                  onChange={(e) => setWhatIfText(e.currentTarget.value)}
                  minRows={2}
                />
                <Button
                  onClick={() =>
                    run(
                      () => whatIfMutation.mutateAsync(whatIfText),
                      "Scenario analyzed",
                    )
                  }
                  loading={whatIfMutation.isPending}
                  disabled={!whatIfText.trim()}
                >
                  Simulate
                </Button>
                {whatIfMutation.data?.answer && (
                  <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                    {whatIfMutation.data.answer}
                  </Text>
                )}
              </Stack>
            </Paper>

            <Paper p="lg" radius="lg" className="chart-card">
              <Stack gap="md">
                <Group gap="xs">
                  <IconTarget size={18} />
                  <Text fw={600}>Goal Planning</Text>
                </Group>
                <Textarea
                  placeholder="Emergency fund"
                  label="Goal name"
                  value={goalName}
                  onChange={(e) => setGoalName(e.currentTarget.value)}
                />
                <Textarea
                  placeholder="10000"
                  label="Target amount"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(e.currentTarget.value)}
                />
                <Button
                  onClick={() =>
                    run(
                      () =>
                        goalMutation.mutateAsync({
                          name: goalName,
                          targetAmount: Number(goalAmount) || 0,
                        }),
                      "Plan generated",
                    )
                  }
                  loading={goalMutation.isPending}
                  disabled={!goalName.trim() || !goalAmount}
                >
                  Create Plan
                </Button>
                {goalMutation.data?.plan && (
                  <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                    {goalMutation.data.plan}
                  </Text>
                )}
              </Stack>
            </Paper>
          </SimpleGrid>
        </Tabs.Panel>
      </Tabs>

      <TransactionFormModal
        opened={opened}
        onClose={() => {
          close();
          setDraft(null);
        }}
        initialDraft={draft}
      />
    </Stack>
  );
}

function InsightCard({
  title,
  icon,
  loading,
  onRun,
  content,
}: {
  title: string;
  icon: React.ReactNode;
  loading: boolean;
  onRun: () => void;
  content?: string;
}) {
  return (
    <Paper p="lg" radius="lg" className="chart-card">
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap="xs">
            {icon}
            <Text fw={600}>{title}</Text>
          </Group>
          {loading && <Loader size="xs" />}
        </Group>
        <Button variant="light" onClick={onRun} loading={loading}>
          Run Analysis
        </Button>
        {content && (
          <Text size="sm" style={{ whiteSpace: "pre-wrap" }} lineClamp={12}>
            {content}
          </Text>
        )}
      </Stack>
    </Paper>
  );
}
