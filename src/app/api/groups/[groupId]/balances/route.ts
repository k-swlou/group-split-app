import { NextResponse } from "next/server";
import { requireGroupAccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { calculateNetBalances, simplifyDebts } from "@/lib/settlement";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await context.params;
  const access = await requireGroupAccess(request, groupId);
  if (access.errorResponse) return access.errorResponse;

  const [members, expenses, settlements] = await Promise.all([
    prisma.groupMember.findMany({
      where: { groupId },
      orderBy: { joinedAt: "asc" },
      select: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
    prisma.expense.findMany({
      where: { groupId },
      select: {
        paidById: true,
        amountSatang: true,
        splits: {
          select: { userId: true, owedSatang: true },
        },
      },
    }),
    prisma.settlement.findMany({
      where: { groupId },
      select: {
        fromUserId: true,
        toUserId: true,
        amountSatang: true,
      },
    }),
  ]);

  const rawBalances = calculateNetBalances(expenses, settlements);
  const transfers = simplifyDebts(rawBalances);

  const userMap = new Map(members.map((m) => [m.user.id, m.user]));

  const netBalances = members.map((m) => ({
    userId: m.user.id,
    name: m.user.name,
    email: m.user.email,
    netSatang: rawBalances[m.user.id] ?? 0,
  }));

  const simplifiedTransfers = transfers.map((t) => ({
    fromUser: userMap.get(t.fromUserId) ?? { id: t.fromUserId, name: "Unknown", email: "" },
    toUser: userMap.get(t.toUserId) ?? { id: t.toUserId, name: "Unknown", email: "" },
    amountSatang: t.amountSatang,
  }));

  return NextResponse.json({
    netBalances,
    simplifiedTransfers,
  });
}
