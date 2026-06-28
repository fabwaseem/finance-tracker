import type { Category } from "@/types";

export function getParentCategories(categories: Category[]) {
  return categories.filter((category) => !category.parentId);
}

export function getSubCategories(categories: Category[], parentId: string) {
  return categories.filter((category) => category.parentId === parentId);
}

export function splitCategorySelection(
  categoryId: string | null | undefined,
  categories: Category[],
) {
  if (!categoryId) {
    return { parentCategoryId: null as string | null, subCategoryId: null as string | null };
  }

  const category = categories.find((item) => item.id === categoryId);
  if (!category) {
    return { parentCategoryId: null as string | null, subCategoryId: null as string | null };
  }

  if (category.parentId) {
    return { parentCategoryId: category.parentId, subCategoryId: category.id };
  }

  return { parentCategoryId: category.id, subCategoryId: null as string | null };
}

export function resolveCategoryId(
  parentCategoryId: string | null,
  subCategoryId: string | null,
  categories: Category[],
) {
  if (subCategoryId) return subCategoryId;
  if (!parentCategoryId) return null;

  const subCategories = getSubCategories(categories, parentCategoryId);
  if (subCategories.length > 0) return null;

  return parentCategoryId;
}

export function getLeafCategoryOptions(categories: Category[]) {
  const parentsWithChildren = new Set(
    categories.filter((category) => category.parentId).map((category) => category.parentId!),
  );

  return categories
    .filter((category) => category.parentId || !parentsWithChildren.has(category.id))
    .map((category) => {
      if (!category.parentId) {
        return { value: category.id, label: category.name };
      }

      const parent = categories.find((item) => item.id === category.parentId);
      return {
        value: category.id,
        label: parent ? `${parent.name} · ${category.name}` : category.name,
      };
    });
}
