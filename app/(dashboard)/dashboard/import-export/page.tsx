"use client";

import { useRef, useState } from "react";
import {
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Select,
  NumberInput,
  FileButton,
  List,
  Divider,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconDownload, IconUpload, IconFileTypePdf } from "@tabler/icons-react";
import { PageHeader } from "@/components/ui/page-header";
import { useImportOfx, useImportTransactions } from "@/hooks/use-finance";

const exportTypes = [
  { value: "transactions", label: "Transactions" },
  { value: "accounts", label: "Accounts" },
  { value: "budgets", label: "Budgets" },
];

export default function ImportExportPage() {
  const now = new Date();
  const [exportType, setExportType] = useState("transactions");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [importResult, setImportResult] = useState<{
    created: number;
    skipped: number;
    skippedDetails: string[];
  } | null>(null);
  const importMutation = useImportTransactions();
  const ofxMutation = useImportOfx();
  const resetRef = useRef<() => void>(null);

  const downloadExport = (format: "csv" | "pdf") => {
    const params = new URLSearchParams({
      type: exportType,
      format,
    });
    if (exportType === "transactions" || format === "pdf") {
      params.set("month", String(month));
      params.set("year", String(year));
    }
    window.open(`/api/export?${params.toString()}`, "_blank");
  };

  const handleCsvImport = async (file: File | null) => {
    if (!file) return;
    try {
      const csv = await file.text();
      const result = await importMutation.mutateAsync(csv);
      setImportResult(result);
      notifications.show({
        title: "Import complete",
        message: `Created ${result.created}, skipped ${result.skipped}`,
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "Import failed",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    } finally {
      resetRef.current?.();
    }
  };

  const handleOfxImport = async (file: File | null) => {
    if (!file) return;
    try {
      const ofx = await file.text();
      const result = await ofxMutation.mutateAsync(ofx);
      setImportResult(result);
      notifications.show({
        title: "OFX import complete",
        message: `Created ${result.created}, skipped ${result.skipped}`,
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "OFX import failed",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    } finally {
      resetRef.current?.();
    }
  };

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
  }));

  return (
    <>
      <PageHeader
        title="Import / Export"
        description="Back up your data or import transactions from CSV and OFX files"
      />

      <Stack gap="lg">
        <Paper p="lg" withBorder radius="md">
          <Text fw={600} mb="md">Export Data</Text>
          <Stack gap="md">
            <Select
              label="Data type"
              data={exportTypes}
              value={exportType}
              onChange={(v) => setExportType(v ?? "transactions")}
            />

            {exportType === "transactions" && (
              <Group grow>
                <Select
                  label="Month"
                  data={months}
                  value={String(month)}
                  onChange={(v) => setMonth(Number(v))}
                />
                <NumberInput
                  label="Year"
                  min={2000}
                  max={2100}
                  value={year}
                  onChange={(v) => setYear(Number(v))}
                />
              </Group>
            )}

            <Group>
              <Button
                leftSection={<IconDownload size={16} />}
                onClick={() => downloadExport("csv")}
              >
                Export CSV
              </Button>
              <Button
                variant="light"
                leftSection={<IconFileTypePdf size={16} />}
                onClick={() => downloadExport("pdf")}
              >
                Monthly PDF Report
              </Button>
            </Group>
          </Stack>
        </Paper>

        <Paper p="lg" withBorder radius="md">
          <Text fw={600} mb="md">Import Transactions</Text>
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              CSV columns: date, type, amount, description, account, category, merchant, notes.
              Duplicates are detected automatically.
            </Text>

            <Group>
              <FileButton resetRef={resetRef} onChange={handleCsvImport} accept=".csv,text/csv">
                {(props) => (
                  <Button
                    {...props}
                    leftSection={<IconUpload size={16} />}
                    loading={importMutation.isPending}
                  >
                    Import CSV
                  </Button>
                )}
              </FileButton>

              <FileButton resetRef={resetRef} onChange={handleOfxImport} accept=".ofx,.qfx,text/xml">
                {(props) => (
                  <Button
                    {...props}
                    variant="light"
                    leftSection={<IconUpload size={16} />}
                    loading={ofxMutation.isPending}
                  >
                    Import OFX
                  </Button>
                )}
              </FileButton>
            </Group>

            {importResult && (
              <>
                <Divider />
                <Text size="sm">
                  Created <strong>{importResult.created}</strong> transactions, skipped{" "}
                  <strong>{importResult.skipped}</strong>.
                </Text>
                {importResult.skippedDetails.length > 0 && (
                  <List size="sm" c="dimmed">
                    {importResult.skippedDetails.map((detail) => (
                      <List.Item key={detail}>{detail}</List.Item>
                    ))}
                  </List>
                )}
              </>
            )}
          </Stack>
        </Paper>
      </Stack>
    </>
  );
}
