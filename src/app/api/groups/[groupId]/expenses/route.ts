import { NextResponse } from "next/server";
import { jsonError, parseJsonBody, requireGroupAccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { splitEqual, splitExact } from "@/lib/settlement";
import { createExpenseSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const expenseSelect = {
  id: true,
  groupId: true,
  paidById: true,
  title: true,
  amountSatang: true,
  splitType: true,
  createdAt: true,
  paidBy: {
    select: { id: true, name: true },
  },
  splits: {
    select: {
      id: true,
      userId: true,
      owedSatang: true,
      user: {
        select: { id: true, name: true },
      },
    },
  },
} as const;

export async function GET(
  request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await context.params;
  const access = await requireGroupAccess(request, groupId);
  if (access.errorResponse) return access.errorResponse;

  const expenses = await prisma.expense.findMany({
    where: { groupId },
    orderBy: { createdAt: "desc" },
    select: expenseSelect,
  });

  return NextResponse.json({ expenses });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await context.params;
  const access = await requireGroupAccess(request, groupId);
  if (access.errorResponse) return access.errorResponse;

  const parsed = await parseJsonBody(request, createExpenseSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { title, paidById, amountSatang, splitType, splits } = parsed.data;

  // Verify payer and every split participant belong to this group.
  const requiredUserIds = Array.from(
    new Set([paidById, ...splits.map((s) => s.userId)])
  );
  const members = await prisma.groupMember.findMany({
    where: { groupId, userId: { in: requiredUserIds } },
    select: { userId: true },
  });
  if (members.length !== requiredUserIds.length) {
    return jsonError("Payer and all split participants must be members of the group", 400);
  }

  let computedSplits;
  try {
    computedSplits =
      splitType === "EQUAL"
        ? splitEqual(
            amountSatang,
            splits.map((s) => s.userId)
          )
        : splitExact(
            amountSatang,
            splits.map((s) => ({
              userId: s.userId,
              owedSatang: s.owedSatang ?? 0,
            }))
          );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid split calculation";
    return jsonError(message, 400);
  }

  const expense = await prisma.$transaction(async (tx) => {
    const created = await tx.expense.create({
      data: {
        groupId,
        paidById,
        title,
        amountSatang,
        splitType,
        splits: {
          create: computedSplits.map((s) => ({
            userId: s.userId,
            owedSatang: s.owedSatang,
          })),
        },
      },
      select: expenseSelect,
    });

    return created;
  });

  return NextResponse.json({ expense }, { status: 201 });
}
