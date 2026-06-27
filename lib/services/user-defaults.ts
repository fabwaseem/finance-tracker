import { prisma } from "@/lib/db/prisma";
import type { TransactionType } from "@/app/generated/prisma/client";
import { FALLBACK_CURRENCY } from "@/lib/utils/currency";

const DEFAULT_INCOME_CATEGORIES = [
  { name: "Salary", color: "#40c057", icon: "briefcase" },
  { name: "Freelance", color: "#12b886", icon: "coin" },
  { name: "Investments", color: "#228be6", icon: "chart-line" },
  { name: "Gifts", color: "#be4bdb", icon: "gift" },
  { name: "Other Income", color: "#868e96", icon: "plus" },
];

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Food & Dining", color: "#fa5252", icon: "tools-kitchen-2" },
  { name: "Transport", color: "#fd7e14", icon: "car" },
  { name: "Housing", color: "#7950f2", icon: "home" },
  { name: "Utilities", color: "#15aabf", icon: "bolt" },
  { name: "Entertainment", color: "#e64980", icon: "movie" },
  { name: "Shopping", color: "#fab005", icon: "shopping-bag" },
  { name: "Health", color: "#20c997", icon: "heart" },
  { name: "Education", color: "#4dabf7", icon: "school" },
  { name: "Travel", color: "#82c91e", icon: "plane" },
  { name: "Groceries", color: "#40c057", icon: "shopping-cart" },
  { name: "Clothing", color: "#be4bdb", icon: "t-shirt" },
  { name: "Other Expense", color: "#868e96", icon: "minus" },
];

export async function seedUserDefaults(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  });
  const currency = user?.currency ?? FALLBACK_CURRENCY;

  await prisma.$transaction([
    prisma.financialAccount.create({
      data: {
        userId,
        name: "Main Wallet",
        type: "CHECKING",
        balance: 0,
        currency,
        color: "#228be6",
        icon: "wallet",
        description: "Default checking account",
      },
    }),
    ...DEFAULT_INCOME_CATEGORIES.map((category) =>
      prisma.category.create({
        data: {
          userId,
          name: category.name,
          type: "INCOME",
          color: category.color,
          icon: category.icon,
          isDefault: true,
        },
      }),
    ),
    ...DEFAULT_EXPENSE_CATEGORIES.map((category) =>
      prisma.category.create({
        data: {
          userId,
          name: category.name,
          type: "EXPENSE",
          color: category.color,
          icon: category.icon,
          isDefault: true,
        },
      }),
    ),
  ]);
}
