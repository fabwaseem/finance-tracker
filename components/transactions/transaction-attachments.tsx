"use client";

import { useRef } from "react";
import { Stack, Group, Button, Text, ActionIcon, Paper, Anchor } from "@mantine/core";
import { IconPaperclip, IconTrash, IconDownload } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import {
  useAttachments,
  useCreateAttachment,
  useDeleteAttachment,
} from "@/hooks/use-settings";

type TransactionAttachmentsProps = {
  transactionId: string;
  readOnly?: boolean;
};

export function TransactionAttachments({ transactionId, readOnly }: TransactionAttachmentsProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: attachments = [], isLoading } = useAttachments(transactionId);
  const createMutation = useCreateAttachment();
  const deleteMutation = useDeleteAttachment();

  const handleFile = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      notifications.show({
        title: "File too large",
        message: "Maximum attachment size is 2MB",
        color: "red",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await createMutation.mutateAsync({
          transactionId,
          filename: file.name,
          mimeType: file.type || "application/octet-stream",
          dataUrl: reader.result as string,
        });
        notifications.show({ title: "Uploaded", message: file.name, color: "teal" });
      } catch (error) {
        notifications.show({
          title: "Upload failed",
          message: error instanceof Error ? error.message : "Failed",
          color: "red",
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Text size="sm" fw={600}>
          Attachments
        </Text>
        {!readOnly && (
          <>
            <input
              ref={inputRef}
              type="file"
              hidden
              accept="image/*,.pdf,.csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
            />
            <Button
              size="xs"
              variant="light"
              leftSection={<IconPaperclip size={14} />}
              loading={createMutation.isPending}
              onClick={() => inputRef.current?.click()}
            >
              Add file
            </Button>
          </>
        )}
      </Group>

      {isLoading ? (
        <Text size="sm" c="dimmed">
          Loading...
        </Text>
      ) : attachments.length === 0 ? (
        <Text size="sm" c="dimmed">
          No attachments
        </Text>
      ) : (
        attachments.map((a) => (
          <Paper key={a.id} p="xs" radius="md" withBorder>
            <Group justify="space-between" wrap="nowrap">
              <div style={{ minWidth: 0 }}>
                <Text size="sm" truncate>
                  {a.filename}
                </Text>
                <Text size="xs" c="dimmed">
                  {a.mimeType}
                </Text>
              </div>
              <Group gap={4} wrap="nowrap">
                {a.path && (
                  <Anchor href={a.path} download={a.filename} size="sm">
                    <IconDownload size={16} />
                  </Anchor>
                )}
                {!readOnly && (
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    loading={deleteMutation.isPending}
                    onClick={async () => {
                      try {
                        await deleteMutation.mutateAsync({ id: a.id, transactionId });
                      } catch (error) {
                        notifications.show({
                          title: "Error",
                          message: error instanceof Error ? error.message : "Failed",
                          color: "red",
                        });
                      }
                    }}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                )}
              </Group>
            </Group>
          </Paper>
        ))
      )}
    </Stack>
  );
}
