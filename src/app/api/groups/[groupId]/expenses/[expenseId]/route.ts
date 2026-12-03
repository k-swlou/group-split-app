import { NextResponse } from "next/server";
import { jsonError, requireGroupAccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { uuidSchema } from "@/lib/validation";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ groupId: string; expenseId: string }> }
) {
  const { groupId, expenseId } = await context.params;
  const access = await requireGroupAccess(request, groupId);
  if (access.errorResponse) return access.errorResponse;

  const idCheck = uuidSchema.safeParse(expenseId);
  if (!idCheck.success) {
    return jsonError("Invalid expense ID", 400);
  }

  const expense = await prisma.expense.findFirst({
    where: { id: expenseId, groupId },
    select: { id: true, paidById: true },
  });

  if (!expense) {
    return jsonError("Expense not found", 404);
  }

  const canDelete =
    expense.paidById === access.user.id || access.membership.role === "OWNER";
  if (!canDelete) {
    return jsonError("Forbidden: only the payer or group owner can delete this expense", 403);
  }

  await prisma.expense.delete({
    where: { id: expense.id },
  });

  return NextResponse.json({ ok: true });
}
