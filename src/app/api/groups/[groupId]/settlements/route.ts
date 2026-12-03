import { NextResponse } from "next/server";
import { jsonError, parseJsonBody, requireGroupAccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { createSettlementSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const settlementSelect = {
  id: true,
  groupId: true,
  fromUserId: true,
  toUserId: true,
  amountSatang: true,
  settledAt: true,
  fromUser: {
    select: { id: true, name: true },
  },
  toUser: {
    select: { id: true, name: true },
  },
} as const;

export async function GET(
  request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await context.params;
  const access = await requireGroupAccess(request, groupId);
  if (access.errorResponse) return access.errorResponse;

  const settlements = await prisma.settlement.findMany({
    where: { groupId },
    orderBy: { settledAt: "desc" },
    select: settlementSelect,
  });

  return NextResponse.json({ settlements });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  const { groupId } = await context.params;
  const access = await requireGroupAccess(request, groupId);
  if (access.errorResponse) return access.errorResponse;

  const parsed = await parseJsonBody(request, createSettlementSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { fromUserId, toUserId, amountSatang } = parsed.data;

  // Only involved parties or the group owner can record a settlement.
  const canRecord =
    access.user.id === fromUserId ||
    access.user.id === toUserId ||
    access.membership.role === "OWNER";
  if (!canRecord) {
    return jsonError(
      "Forbidden: only involved members or the group owner can record this settlement",
      403
    );
  }

  const members = await prisma.groupMember.findMany({
    where: { groupId, userId: { in: [fromUserId, toUserId] } },
    select: { userId: true },
  });
  if (members.length !== 2) {
    return jsonError("Both sender and receiver must be members of this group", 400);
  }

  const settlement = await prisma.settlement.create({
    data: {
      groupId,
      fromUserId,
      toUserId,
      amountSatang,
    },
    select: settlementSelect,
  });

  return NextResponse.json({ settlement }, { status: 201 });
}
