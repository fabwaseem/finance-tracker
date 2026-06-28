"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal, Textarea, Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  updatePortfolioHoldingNotesSchema,
  type UpdatePortfolioHoldingNotesInput,
} from "@/lib/validations/portfolio";
import { useUpdatePortfolioHoldingNotes } from "@/hooks/use-portfolio";
import type { PortfolioHolding } from "@/types";

type HoldingNotesModalProps = {
  opened: boolean;
  onClose: () => void;
  holding: PortfolioHolding | null;
};

export function HoldingNotesModal({ opened, onClose, holding }: HoldingNotesModalProps) {
  const updateMutation = useUpdatePortfolioHoldingNotes();
  const { reset, control, handleSubmit } = useForm<UpdatePortfolioHoldingNotesInput>({
    resolver: zodResolver(updatePortfolioHoldingNotesSchema),
    defaultValues: { id: "", notes: null },
  });

  useEffect(() => {
    if (!opened || !holding) return;
    reset({ id: holding.id, notes: holding.notes });
  }, [opened, holding?.id, holding?.notes, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateMutation.mutateAsync(values);
      notifications.show({ title: "Saved", message: "Notes updated", color: "teal" });
      onClose();
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Failed",
        color: "red",
      });
    }
  });

  if (!holding) return null;

  return (
    <Modal opened={opened} onClose={onClose} title={`Notes · ${holding.symbol}`} size="sm">
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            Shares and cost are updated only through stock transactions.
          </Text>
          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <Textarea
                label="Notes"
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.currentTarget.value || null)}
                minRows={3}
              />
            )}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={updateMutation.isPending}>
              Save
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
