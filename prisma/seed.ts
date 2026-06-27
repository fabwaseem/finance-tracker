import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seed requires an existing user. Create a user via signup first.");
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log("No users found — skipping seed.");
    return;
  }

  const account = await prisma.financialAccount.findFirst({ where: { userId: user.id } });
  if (!account) return;

  const category = await prisma.category.findFirst({ where: { userId: user.id, type: "EXPENSE" } });
  if (!category) return;

  await prisma.transaction.createMany({
    data: [
      {
        userId: user.id,
        accountId: account.id,
        categoryId: category.id,
        type: "EXPENSE",
        amount: 45.5,
        description: "Demo groceries",
        date: new Date(),
        tags: ["demo"],
      },
      {
        userId: user.id,
        accountId: account.id,
        categoryId: category.id,
        type: "EXPENSE",
        amount: 12,
        description: "Demo coffee",
        date: new Date(Date.now() - 86400000),
        tags: ["demo"],
      },
    ],
    skipDuplicates: true,
  });

  console.log("Demo transactions seeded for", user.email);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
