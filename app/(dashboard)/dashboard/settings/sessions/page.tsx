"use client";

import { Stack, Paper, Title, Text, Table, Button, Badge } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useSessions, useRevokeSession } from "@/hooks/use-settings";
import { formatDate } from "@/lib/utils/format";

export default function SessionsPage() {
  const { data: sessions = [], isLoading } = useSessions();
  const revokeMutation = useRevokeSession();

  return (
    <Paper p={{ base: "md", sm: "lg" }} radius="lg" className="chart-card">
      <Title order={4} size="h5" mb="sm">
        Active sessions
      </Title>
      <Text size="sm" c="dimmed" mb="md">
        Revoke sessions you do not recognize. You cannot revoke your only session.
      </Text>

      {isLoading ? (
        <Text c="dimmed">Loading...</Text>
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Created</Table.Th>
              <Table.Th>Expires</Table.Th>
              <Table.Th>Device</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {sessions.map((session) => (
              <Table.Tr key={session.id}>
                <Table.Td>{formatDate(session.createdAt)}</Table.Td>
                <Table.Td>{formatDate(session.expiresAt)}</Table.Td>
                <Table.Td>
                  <Text size="sm" lineClamp={2}>
                    {session.userAgent ?? "Unknown device"}
                  </Text>
                  {session.ipAddress && (
                    <Badge size="xs" variant="light">
                      {session.ipAddress}
                    </Badge>
                  )}
                </Table.Td>
                <Table.Td>
                  <Button
                    size="xs"
                    variant="light"
                    color="red"
                    loading={revokeMutation.isPending}
                    onClick={async () => {
                      try {
                        await revokeMutation.mutateAsync(session.id);
                        notifications.show({
                          title: "Revoked",
                          message: "Session removed",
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
                    Revoke
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Paper>
  );
}
