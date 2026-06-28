"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  TextInput,
  Select,
  Button,
  Group,
  Stack,
  Switch,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  createCategorySchema,
  type CreateCategoryInput,
} from "@/lib/validations/category";
import { useCreateCategory, useUpdateCategory, useCategories } from "@/hooks/use-finance";
import { IconPicker } from "@/components/ui/icon-picker";
import { RandomColorInput } from "@/components/ui/random-color-input";
import type { Category } from "@/types";

type CategoryFormModalProps = {
  opened: boolean;
  onClose: () => void;
  category?: Category | null;
};

export function CategoryFormModal({
  opened,
  onClose,
  category,
}: CategoryFormModalProps) {
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();

  const { reset, control, handleSubmit, watch, formState } = useForm<CreateCategoryInput>({
    resolver: zodResolver(createCategorySchema),
    defaultValues: {
      name: "",
      type: "EXPENSE",
      color: "#868e96",
      icon: "tag",
      parentId: null,
      isTaxDeductible: false,
    },
  });

  const formType = watch("type");
  const { data: typeCategories = [] } = useCategories(formType);
  const parentOptions = typeCategories
    .filter((c) => c.id !== category?.id && !c.parentId)
    .map((c) => ({ value: c.id, label: c.name }));

  useEffect(() => {
    if (!opened) return;

    if (category) {
      reset({
        name: category.name,
        type: category.type as "INCOME" | "EXPENSE",
        color: category.color,
        icon: category.icon,
        parentId: category.parentId ?? null,
        isTaxDeductible: category.isTaxDeductible ?? false,
      });
      return;
    }

    reset({
      name: "",
      type: "EXPENSE",
      color: "#868e96",
      icon: "tag",
      parentId: null,
      isTaxDeductible: false,
    });
  }, [opened, category?.id, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (category) {
        await updateMutation.mutateAsync({ id: category.id, ...values });
        notifications.show({ title: "Updated", message: "Category updated", color: "teal" });
      } else {
        await createMutation.mutateAsync(values);
        notifications.show({ title: "Created", message: "Category created", color: "teal" });
      }
      onClose();
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Something went wrong",
        color: "red",
      });
    }
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={category ? "Edit Category" : "Add Category"}
    >
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextInput
                label="Name"
                {...field}
                error={formState.errors.name?.message}
              />
            )}
          />

          <Group grow>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select
                  label="Type"
                  data={[
                    { value: "INCOME", label: "Income" },
                    { value: "EXPENSE", label: "Expense" },
                  ]}
                  {...field}
                />
              )}
            />
            <Controller
              name="color"
              control={control}
              render={({ field }) => <RandomColorInput label="Color" {...field} />}
            />
          </Group>

          <Controller
            name="icon"
            control={control}
            render={({ field }) => (
              <IconPicker value={field.value} onChange={field.onChange} />
            )}
          />

          <Controller
            name="parentId"
            control={control}
            render={({ field }) => (
              <Select
                label="Parent Category"
                clearable
                data={parentOptions}
                value={field.value ?? null}
                onChange={field.onChange}
              />
            )}
          />

          <Controller
            name="isTaxDeductible"
            control={control}
            render={({ field: { value, onChange, ...field } }) => (
              <Switch
                {...field}
                checked={value ?? false}
                onChange={(event) => onChange(event.currentTarget.checked)}
                label="Tax deductible"
              />
            )}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {category ? "Save Changes" : "Create Category"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
