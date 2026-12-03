import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const shouldReset = process.argv.includes("--reset");

async function main() {
  const demoPasswordHash = await bcrypt.hash("DemoPass123!", 10);

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@splitapp.dev" },
    update: { name: "Demo User" },
    create: {
      name: "Demo User",
      email: "demo@splitapp.dev",
      passwordHash: demoPasswordHash,
    },
  });

  const alice = await prisma.user.upsert({
    where: { email: "alice@splitapp.dev" },
    update: { name: "Alice" },
    create: {
      name: "Alice",
      email: "alice@splitapp.dev",
      passwordHash: demoPasswordHash,
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@splitapp.dev" },
    update: { name: "Bob" },
    create: {
      name: "Bob",
      email: "bob@splitapp.dev",
      passwordHash: demoPasswordHash,
    },
  });

  let existingGroup = await prisma.group.findUnique({
    where: { inviteCode: "KHAOYAI1" },
  });

  if (existingGroup && shouldReset) {
    await prisma.group.delete({
      where: { id: existingGroup.id },
    });
    existingGroup = null;
  }

  if (!existingGroup) {
    await prisma.$transaction(async (tx) => {
      const group = await tx.group.create({
        data: {
          name: "Khao Yai Weekend Trip",
          inviteCode: "KHAOYAI1",
          createdBy: demoUser.id,
          members: {
            create: [
              { userId: demoUser.id, role: "OWNER" },
              { userId: alice.id, role: "MEMBER" },
              { userId: bob.id, role: "MEMBER" },
            ],
          },
        },
      });

      // 1. Demo User paid 3,600 THB for villa (equal 1,200 each)
      await tx.expense.create({
        data: {
          groupId: group.id,
          paidById: demoUser.id,
          title: "Pool Villa Night Stay",
          amountSatang: 360000,
          splitType: "EQUAL",
          splits: {
            create: [
              { userId: demoUser.id, owedSatang: 120000 },
              { userId: alice.id, owedSatang: 120000 },
              { userId: bob.id, owedSatang: 120000 },
            ],
          },
        },
      });

      // 2. Alice paid 900 THB for BBQ dinner (equal 300 each)
      await tx.expense.create({
        data: {
          groupId: group.id,
          paidById: alice.id,
          title: "BBQ & Drinks",
          amountSatang: 90000,
          splitType: "EQUAL",
          splits: {
            create: [
              { userId: demoUser.id, owedSatang: 30000 },
              { userId: alice.id, owedSatang: 30000 },
              { userId: bob.id, owedSatang: 30000 },
            ],
          },
        },
      });

      // 3. Bob paid 750 THB for gas & cafe (exact split)
      await tx.expense.create({
        data: {
          groupId: group.id,
          paidById: bob.id,
          title: "Fuel & Highway Cafe",
          amountSatang: 75000,
          splitType: "EXACT",
          splits: {
            create: [
              { userId: demoUser.id, owedSatang: 25000 },
              { userId: alice.id, owedSatang: 35000 },
              { userId: bob.id, owedSatang: 15000 },
            ],
          },
        },
      });

      // 4. Bob settled 400 THB partially to Demo User
      await tx.settlement.create({
        data: {
          groupId: group.id,
          fromUserId: bob.id,
          toUserId: demoUser.id,
          amountSatang: 40000,
        },
      });
    });
  }

  console.log("Seeded demo users (demo@splitapp.dev) and Khao Yai Weekend Trip.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
