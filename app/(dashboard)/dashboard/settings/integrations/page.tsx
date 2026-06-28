"use client";

import { useState } from "react";
import {
  Stack,
  Paper,
  Title,
  Text,
  TextInput,
  Button,
  Table,
  Group,
  Code,
  Select,
  Anchor,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  useApiKeys,
  useCreateApiKey,
  useDeleteApiKey,
  useShareLinks,
  useCreateShareLink,
} from "@/hooks/use-settings";
import { formatDate } from "@/lib/utils/format";

export default function IntegrationsSettingsPage() {
  const { data: keys = [] } = useApiKeys();
  const createKeyMutation = useCreateApiKey();
  const deleteKeyMutation = useDeleteApiKey();
  const { data: links = [] } = useShareLinks();
  const createLinkMutation = useCreateShareLink();
  const [keyName, setKeyName] = useState("My API Key");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [shareDays, setShareDays] = useState("7");

  return (
    <Stack gap="lg">
      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
        <Title order={4} size="h5" mb="sm">
          API keys
        </Title>
        <Text size="sm" c="dimmed" mb="md">
          Create keys for the REST API at <Code>/api/v1/transactions</Code>.
        </Text>
        <Group mb="md" align="flex-end">
          <TextInput
            label="Key name"
            value={keyName}
            onChange={(e) => setKeyName(e.currentTarget.value)}
            style={{ flex: 1 }}
          />
          <Button
            loading={createKeyMutation.isPending}
            onClick={async () => {
              try {
                const result = await createKeyMutation.mutateAsync(keyName);
                setNewKey(result.key);
                notifications.show({
                  title: "Created",
                  message: "Copy your key now — it won't be shown again",
                  color: "teal",
                });
              } catch (error) {
                notifications.show({
                  title: "Error",
                  message: error instanceof Error ? error.message : "Failed",
                  color: "red",
                });
              }
            }}
          >
            Create key
          </Button>
        </Group>
        {newKey && (
          <Code block mb="md" p="sm">
            {newKey}
          </Code>
        )}
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Prefix</Table.Th>
              <Table.Th>Created</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {keys.map((key) => (
              <Table.Tr key={key.id}>
                <Table.Td>{key.name}</Table.Td>
                <Table.Td>{key.prefix}…</Table.Td>
                <Table.Td>{formatDate(key.createdAt)}</Table.Td>
                <Table.Td>
                  <Button
                    size="xs"
                    color="red"
                    variant="light"
                    loading={deleteKeyMutation.isPending}
                    onClick={() => deleteKeyMutation.mutateAsync(key.id)}
                  >
                    Revoke
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Paper>

      <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
        <Title order={4} size="h5" mb="sm">
          Share links
        </Title>
        <Text size="sm" c="dimmed" mb="md">
          Generate read-only links to share reports.
        </Text>
        <Group mb="md" align="flex-end">
          <Select
            label="Expires in"
            data={[
              { value: "1", label: "1 day" },
              { value: "7", label: "7 days" },
              { value: "30", label: "30 days" },
            ]}
            value={shareDays}
            onChange={(v) => setShareDays(v ?? "7")}
          />
          <Button
            loading={createLinkMutation.isPending}
            onClick={async () => {
              try {
                const link = await createLinkMutation.mutateAsync({
                  type: "REPORT",
                  days: Number(shareDays),
                });
                notifications.show({
                  title: "Created",
                  message: "Share link created",
                  color: "teal",
                });
                await navigator.clipboard.writeText(`${window.location.origin}${link.url}`);
              } catch (error) {
                notifications.show({
                  title: "Error",
                  message: error instanceof Error ? error.message : "Failed",
                  color: "red",
                });
              }
            }}
          >
            Create & copy link
          </Button>
        </Group>
        <Stack gap="xs">
          {links.map((link) => (
            <Group key={link.id} justify="space-between">
              <Anchor href={link.url} target="_blank" size="sm">
                {link.url}
              </Anchor>
              <Text size="xs" c="dimmed">
                Expires {formatDate(link.expiresAt)}
              </Text>
            </Group>
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}
