"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useForm, Controller, useFieldArray, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  TextInput,
  Select,
  Textarea,
  Button,
  Group,
  Stack,
  TagsInput,
  Badge,
  Collapse,
  UnstyledButton,
  Text,
  Switch,
  Divider,
  ActionIcon,
} from "@mantine/core";
import { useDisclosure, useDebouncedValue } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { IconSparkles, IconChevronDown, IconPlus, IconTrash } from "@tabler/icons-react";
import { CurrencyAmountInput } from "@/components/ui/currency-amount-input";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import {
  createTransactionFormSchema,
  type CreateTransactionInput,
} from "@/lib/validations/transaction";
import {
  useAccounts,
  useCategories,
  useCreateTransaction,
  useUpdateTransaction,
  useUserCurrency,
  usePopularTags,
} from "@/hooks/use-finance";
import {
  useSuggestCategory,
  useDetectDuplicates,
  useAiEnabled,
} from "@/hooks/use-ai";
import { NaturalLanguageInput } from "@/components/ai/natural-language-input";
import { TransactionAttachments } from "@/components/transactions/transaction-attachments";
import type { Transaction } from "@/types";
import type { TransactionDraft } from "@/lib/types/ai";
import { getCurrencySymbol } from "@/lib/utils/currency";
import {
  getLeafCategoryOptions,
  getParentCategories,
  getSubCategories,
  resolveCategoryId,
  splitCategorySelection,
} from "@/lib/utils/categories";

type TransactionFormModalProps = {
  opened: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
  initialDraft?: TransactionDraft | null;
};

export function TransactionFormModal({
  opened,
  onClose,
  transaction,
  initialDraft,
}: TransactionFormModalProps) {
  const { currency } = useUserCurrency();
  const { aiEnabled } = useAiEnabled();
  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const suggestMutation = useSuggestCategory();
  const duplicateMutation = useDetectDuplicates();
  const { data: accounts = [] } = useAccounts();
  const [aiOpen, { toggle: toggleAi }] = useDisclosure(false);
  const [categorySuggestion, setCategorySuggestion] = useState<{
    categoryId: string | null;
    confidence: number;
    reason?: string;
  } | null>(null);
  const [parentCategoryId, setParentCategoryId] = useState<string | null>(null);
  const [subCategoryId, setSubCategoryId] = useState<string | null>(null);

  const { reset, control, handleSubmit, watch, setValue, formState } =
    useForm<CreateTransactionInput>({
      resolver: zodResolver(createTransactionFormSchema) as Resolver<CreateTransactionInput>,
      defaultValues: {
        type: "EXPENSE",
        amount: 0,
        description: "",
        notes: "",
        date: new Date(),
        accountId: "",
        categoryId: null,
        toAccountId: null,
        tags: [],
        splits: [],
      },
    });

  const { fields: splitFields, append: appendSplit, remove: removeSplit, replace: replaceSplits } =
    useFieldArray({ control, name: "splits" });
  const [useSplits, setUseSplits] = useState(false);

  const watchType = watch("type");
  const watchAccountId = watch("accountId");
  const watchDescription = watch("description");
  const [debouncedDescription] = useDebouncedValue(watchDescription, 600);
  const { data: categories = [] } = useCategories(
    watchType === "TRANSFER" ? undefined : watchType,
  );
  const parentCategories = getParentCategories(categories);
  const subCategories = parentCategoryId
    ? getSubCategories(categories, parentCategoryId)
    : [];
  const leafCategoryOptions = getLeafCategoryOptions(categories);
  const subCategoryRequired = subCategories.length > 0 && !subCategoryId;
  const { data: popularTags = [] } = usePopularTags();
  const tagSuggestions = popularTags.map((t) => t.tag);

  const amountCurrency =
    accounts.find((a) => a.id === watchAccountId)?.currency ?? currency;
  const amountPrefix = `${getCurrencySymbol(amountCurrency)} `;

  const defaultAccountId =
    accounts.find((a) => a.isActive)?.id ?? accounts[0]?.id ?? "";
  const previousTypeRef = useRef(watchType);

  const applyCategorySelection = useCallback(
    (parentId: string | null, subId: string | null) => {
      setParentCategoryId(parentId);
      setSubCategoryId(subId);
      setValue("categoryId", resolveCategoryId(parentId, subId, categories));
    },
    [categories, setValue],
  );

  const applyDraft = useCallback(
    (draft: TransactionDraft) => {
      if (draft.type) setValue("type", draft.type);
      if (draft.amount) setValue("amount", draft.amount);
      if (draft.description) setValue("description", draft.description);
      if (draft.notes) setValue("notes", draft.notes);
      if (draft.date) setValue("date", new Date(draft.date));
      if (draft.accountId) setValue("accountId", draft.accountId);
      if (draft.categoryId) {
        const selection = splitCategorySelection(draft.categoryId, categories);
        applyCategorySelection(selection.parentCategoryId, selection.subCategoryId);
      }
      if (draft.toAccountId) setValue("toAccountId", draft.toAccountId);
      if (draft.tags?.length) setValue("tags", draft.tags);
    },
    [setValue, categories, applyCategorySelection],
  );

  useEffect(() => {
    if (!opened) return;

    if (transaction) {
      const hasSplits = (transaction.splits?.length ?? 0) > 0;
      setUseSplits(hasSplits);
      reset({
        type: transaction.type,
        amount: Number(transaction.amount),
        description: transaction.description ?? "",
        notes: transaction.notes ?? "",
        date: new Date(transaction.date),
        accountId: transaction.accountId,
        categoryId: transaction.categoryId ?? null,
        toAccountId: transaction.toAccountId ?? null,
        tags: transaction.tags ?? [],
        splits: transaction.splits?.map((s) => ({
          categoryId: s.categoryId,
          amount: Number(s.amount),
        })) ?? [],
      });
      return;
    }

    setUseSplits(false);
    if (initialDraft) {
      reset({
        type: initialDraft.type ?? "EXPENSE",
        amount: initialDraft.amount ?? 0,
        description: initialDraft.description ?? "",
        notes: initialDraft.notes ?? "",
        date: initialDraft.date ? new Date(initialDraft.date) : new Date(),
        accountId: initialDraft.accountId ?? defaultAccountId,
        categoryId: initialDraft.categoryId ?? null,
        toAccountId: initialDraft.toAccountId ?? null,
        tags: initialDraft.tags ?? [],
        splits: [],
      });
      return;
    }

    reset({
      type: "EXPENSE",
      amount: 0,
      description: "",
      notes: "",
      date: new Date(),
      accountId: defaultAccountId,
      categoryId: null,
      toAccountId: null,
      tags: [],
      splits: [],
    });
  }, [opened, transaction?.id, initialDraft, defaultAccountId, reset]);

  useEffect(() => {
    if (!opened || transaction) return;
    if (previousTypeRef.current === watchType) return;
    previousTypeRef.current = watchType;
    applyCategorySelection(null, null);
  }, [watchType, opened, transaction, applyCategorySelection]);

  useEffect(() => {
    if (!opened) {
      previousTypeRef.current = watchType;
    }
  }, [opened, watchType]);

  useEffect(() => {
    if (!opened || watchType === "TRANSFER" || useSplits) return;

    const categoryId =
      transaction?.categoryId ??
      initialDraft?.categoryId ??
      null;

    if (transaction || initialDraft) {
      const selection = splitCategorySelection(categoryId, categories);
      setParentCategoryId(selection.parentCategoryId);
      setSubCategoryId(selection.subCategoryId);
      return;
    }

    setParentCategoryId(null);
    setSubCategoryId(null);
  }, [
    opened,
    transaction?.categoryId,
    initialDraft?.categoryId,
    categories,
    watchType,
    useSplits,
  ]);

  useEffect(() => {
    if (!aiEnabled || !debouncedDescription?.trim() || watchType === "TRANSFER" || transaction) {
      setCategorySuggestion(null);
      return;
    }

    suggestMutation
      .mutateAsync({ description: debouncedDescription, type: watchType })
      .then((result) => {
        if (result.categoryId && result.confidence >= 0.5) {
          setCategorySuggestion({
            categoryId: result.categoryId,
            confidence: result.confidence,
            reason: result.reason,
          });
        } else {
          setCategorySuggestion(null);
        }
      })
      .catch(() => setCategorySuggestion(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedDescription, watchType, aiEnabled, transaction]);

  const saveTransaction = async (values: CreateTransactionInput) => {
    const payload = {
      ...values,
      splits: useSplits && values.splits?.length ? values.splits : undefined,
      categoryId: useSplits ? null : values.categoryId,
    };

    if (transaction) {
      await updateMutation.mutateAsync({ id: transaction.id, ...payload });
      notifications.show({
        title: "Updated",
        message: "Transaction updated",
        color: "teal",
      });
    } else {
      await createMutation.mutateAsync(payload);
      notifications.show({
        title: "Created",
        message: "Transaction added",
        color: "teal",
      });
    }
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (
        !useSplits &&
        values.type !== "TRANSFER" &&
        subCategoryRequired
      ) {
        notifications.show({
          title: "Sub-category required",
          message: "Choose a sub-category for the selected category",
          color: "red",
        });
        return;
      }

      if (!transaction && aiEnabled) {
        const dupCheck = await duplicateMutation.mutateAsync({
          type: values.type,
          amount: values.amount,
          description: values.description,
          date: (values.date instanceof Date ? values.date : new Date(values.date)).toISOString(),
          accountId: values.accountId,
          categoryId: values.categoryId,
        });

        if (dupCheck.isDuplicate) {
          modals.openConfirmModal({
            title: "Possible duplicate",
            children: (
              <Text size="sm">
                {dupCheck.reason ?? "This looks similar to a recent transaction."} Save anyway?
              </Text>
            ),
            labels: { confirm: "Save anyway", cancel: "Review" },
            confirmProps: { color: "orange" },
            onConfirm: async () => {
              try {
                await saveTransaction(values);
              } catch (error) {
                notifications.show({
                  title: "Error",
                  message: error instanceof Error ? error.message : "Something went wrong",
                  color: "red",
                });
              }
            },
          });
          return;
        }
      }

      await saveTransaction(values);
    } catch (error) {
      notifications.show({
        title: "Error",
        message: error instanceof Error ? error.message : "Something went wrong",
        color: "red",
      });
    }
  });

  const activeAccounts = accounts.filter((a) => a.isActive);
  const suggestedCategory = categories.find((c) => c.id === categorySuggestion?.categoryId);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={transaction ? "Edit Transaction" : "Add Transaction"}
      size="lg"
    >
      <form onSubmit={onSubmit}>
        <Stack gap="md">
          {!transaction && aiEnabled && (
            <div>
              <UnstyledButton onClick={toggleAi} w="100%">
                <Group gap="xs" mb={aiOpen ? "sm" : 0}>
                  <IconSparkles size={16} color="var(--mantine-color-teal-6)" />
                  <Text size="sm" fw={600}>
                    AI Quick Entry
                  </Text>
                  <IconChevronDown
                    size={14}
                    style={{ transform: aiOpen ? "rotate(180deg)" : undefined }}
                  />
                </Group>
              </UnstyledButton>
              <Collapse expanded={aiOpen}>
                <NaturalLanguageInput onDraft={applyDraft} />
              </Collapse>
            </div>
          )}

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
                    { value: "TRANSFER", label: "Transfer" },
                  ]}
                  {...field}
                />
              )}
            />
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <CurrencyAmountInput
                  label="Amount"
                  min={0.01}
                  currency={amountCurrency}
                  prefix={amountPrefix}
                  value={field.value}
                  onChange={field.onChange}
                  error={formState.errors.amount?.message}
                />
              )}
            />
          </Group>

          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <TextInput
                label="Description"
                placeholder="What was this for?"
                {...field}
              />
            )}
          />

          {categorySuggestion && suggestedCategory && watchType !== "TRANSFER" && (
            <Group gap="xs">
              <Badge
                leftSection={<IconSparkles size={12} />}
                variant="light"
                color="teal"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  if (!categorySuggestion.categoryId) return;
                  const selection = splitCategorySelection(
                    categorySuggestion.categoryId,
                    categories,
                  );
                  applyCategorySelection(selection.parentCategoryId, selection.subCategoryId);
                }}
              >
                Suggest: {suggestedCategory.name} ({Math.round(categorySuggestion.confidence * 100)}%)
              </Badge>
              {categorySuggestion.reason && (
                <Text size="xs" c="dimmed">
                  {categorySuggestion.reason}
                </Text>
              )}
            </Group>
          )}

          <Group grow>
            <Controller
              name="accountId"
              control={control}
              render={({ field }) => (
                <Select
                  label="Account"
                  data={activeAccounts.map((a) => ({
                    value: a.id,
                    label: a.name,
                  }))}
                  {...field}
                  error={formState.errors.accountId?.message}
                />
              )}
            />
            {watchType === "TRANSFER" ? (
              <Controller
                name="toAccountId"
                control={control}
                render={({ field }) => (
                  <Select
                    label="To Account"
                    data={activeAccounts
                      .filter((a) => a.id !== watchAccountId)
                      .map((a) => ({ value: a.id, label: a.name }))}
                    value={field.value ?? null}
                    onChange={field.onChange}
                    error={formState.errors.toAccountId?.message}
                  />
                )}
              />
            ) : (
              <Select
                label="Category"
                clearable
                disabled={useSplits}
                data={parentCategories.map((category) => ({
                  value: category.id,
                  label: category.name,
                }))}
                value={parentCategoryId}
                onChange={(value) => {
                  applyCategorySelection(value, null);
                }}
              />
            )}
          </Group>

          {watchType !== "TRANSFER" && !useSplits && subCategories.length > 0 && (
            <Select
              label="Sub-category"
              required
              clearable
              data={subCategories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
              value={subCategoryId}
              onChange={(value) => {
                applyCategorySelection(parentCategoryId, value);
              }}
              error={subCategoryRequired ? "Sub-category is required" : undefined}
            />
          )}

          {watchType !== "TRANSFER" && (
            <>
              <Switch
                label="Split across categories"
                checked={useSplits}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setUseSplits(checked);
                  if (checked && splitFields.length === 0) {
                    replaceSplits([
                      { categoryId: categories[0]?.id ?? "", amount: watch("amount") || 0 },
                    ]);
                  }
                  if (!checked) {
                    replaceSplits([]);
                  }
                }}
              />

              {useSplits && (
                <Stack gap="sm">
                  <Divider label="Splits" labelPosition="left" />
                  {splitFields.map((field, index) => (
                    <Group key={field.id} align="flex-end" grow>
                      <Controller
                        name={`splits.${index}.categoryId`}
                        control={control}
                        render={({ field: splitField }) => (
                          <Select
                            label={index === 0 ? "Category" : undefined}
                            data={leafCategoryOptions}
                            {...splitField}
                          />
                        )}
                      />
                      <Controller
                        name={`splits.${index}.amount`}
                        control={control}
                        render={({ field: splitField }) => (
                          <CurrencyAmountInput
                            label={index === 0 ? "Amount" : undefined}
                            min={0.01}
                            currency={amountCurrency}
                            prefix={amountPrefix}
                            value={splitField.value}
                            onChange={splitField.onChange}
                          />
                        )}
                      />
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        onClick={() => removeSplit(index)}
                        disabled={splitFields.length <= 1}
                        mb={4}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Group>
                  ))}
                  <Button
                    variant="light"
                    size="xs"
                    leftSection={<IconPlus size={14} />}
                    onClick={() => appendSplit({ categoryId: categories[0]?.id ?? "", amount: 0 })}
                    w="fit-content"
                  >
                    Add split
                  </Button>
                  {formState.errors.splits?.message && (
                    <Text size="sm" c="red">{String(formState.errors.splits.message)}</Text>
                  )}
                </Stack>
              )}
            </>
          )}

          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DateInput
                label="Date"
                value={
                  field.value instanceof Date
                    ? field.value
                    : field.value
                      ? new Date(field.value)
                      : null
                }
                onChange={(value) => {
                  if (value === null) return;
                  field.onChange(value);
                }}
                error={formState.errors.date?.message}
              />
            )}
          />

          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <Textarea label="Notes" placeholder="Optional notes" {...field} />
            )}
          />

          <Controller
            name="tags"
            control={control}
            render={({ field }) => (
              <TagsInput
                label="Tags"
                placeholder="Add tags"
                data={tagSuggestions}
                value={field.value ?? []}
                onChange={field.onChange}
                maxTags={10}
                clearable
              />
            )}
          />

          {transaction?.id && <TransactionAttachments transactionId={transaction.id} />}

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {transaction ? "Save Changes" : "Add Transaction"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
