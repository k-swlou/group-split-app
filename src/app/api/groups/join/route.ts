import { NextResponse } from "next/server";
import { jsonError, parseJsonBody, requireAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { joinGroupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, joinGroupSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const group = await prisma.group.findUnique({
    where: { inviteCode: parsed.data.inviteCode },
    select: { id: true, name: true, inviteCode: true, createdAt: true },
  });

  if (!group) {
    return jsonError("Invalid invite code", 404);
  }

  const existing = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: group.id,
        userId: auth.user.id,
      },
    },
    select: { role: true },
  });

  if (existing) {
    return jsonError("You are already a member of this group", 409);
  }

  await prisma.groupMember.create({
    data: {
      groupId: group.id,
      userId: auth.user.id,
      role: "MEMBER",
    },
  });

  return NextResponse.json({ group });
}
