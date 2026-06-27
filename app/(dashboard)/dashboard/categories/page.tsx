"use client";

import { useState } from "react";
import {
  Title,
  Text,
  Group,
  Button,
  Stack,
  Paper,
  Badge,
  ActionIcon,
  Menu,
  SimpleGrid,
  Tabs,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconDots, IconPencil, IconTrash } from "@tabler/icons-react";
import { useCategories, useDeleteCategory } from "@/hooks/use-finance";
import { CategoryFormModal } from "@/components/categories/category-form-modal";
import { PageHeader } from "@/components/ui/page-header";
import type { Category } from "@/types";

function CategoryGrid({
  categories,
  onEdit,
  onDelete,
}: {
  categories: Category[];
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
}) {
  if (categories.length === 0) {
    return (
      <Paper withBorder p="xl" radius="md">
        <Text c="dimmed" ta="center">
          No categories in this group
        </Text>
      </Paper>
    );
  }

  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
      {categories.map((category) => (
        <Paper key={category.id} withBorder p="md" radius="md">
          <Group justify="space-between">
            <Group gap="sm">
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  backgroundColor: category.color,
                }}
              />
              <div>
                <Text fw={500}>{category.name}</Text>
                {category.isDefault && (
                  <Badge size="xs" variant="light" mt={2}>
                    Default
                  </Badge>
                )}
              </div>
            </Group>
            <Menu shadow="md" width={140}>
              <Menu.Target>
                <ActionIcon variant="subtle" color="gray">
                  <IconDots size={16} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={<IconPencil size={14} />}
                  onClick={() => onEdit(category)}
                >
                  Edit
                </Menu.Item>
                {!category.isDefault && (
                  <Menu.Item
                    color="red"
                    leftSection={<IconTrash size={14} />}
                    onClick={() => onDelete(category)}
                  >
                    Delete
                  </Menu.Item>
                )}
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Paper>
      ))}
    </SimpleGrid>
  );
}

export default function CategoriesPage() {
  const { data: categories = [], isLoading } = useCategories();
  const deleteMutation = useDeleteCategory();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  const handleEdit = (category: Category) => {
    setEditing(category);
    open();
  };

  const handleDelete = (category: Category) => {
    modals.openConfirmModal({
      title: "Delete Category",
      children: (
        <Text size="sm">
          Delete &quot;{category.name}&quot;? Existing transactions will keep their data
          but lose the category link.
        </Text>
      ),
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(category.id);
          notifications.show({ title: "Deleted", message: "Category removed", color: "teal" });
        } catch (error) {
          notifications.show({
            title: "Error",
            message: error instanceof Error ? error.message : "Failed",
            color: "red",
          });
        }
      },
    });
  };

  return (
    <Stack gap="lg">
      <PageHeader
        title="Categories"
        description="Organize income and expense categories"
        actions={
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => {
              setEditing(null);
              open();
            }}
            fullWidth
            size="md"
          >
            Add Category
          </Button>
        }
      />

      {isLoading ? (
        <Text c="dimmed">Loading categories...</Text>
      ) : (
        <Tabs defaultValue="expense">
          <Tabs.List>
            <Tabs.Tab value="expense">
              Expense ({expenseCategories.length})
            </Tabs.Tab>
            <Tabs.Tab value="income">
              Income ({incomeCategories.length})
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="expense" pt="md">
            <CategoryGrid
              categories={expenseCategories}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </Tabs.Panel>

          <Tabs.Panel value="income" pt="md">
            <CategoryGrid
              categories={incomeCategories}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </Tabs.Panel>
        </Tabs>
      )}

      <CategoryFormModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(null);
        }}
        category={editing}
      />
    </Stack>
  );
}
