import { NextResponse } from "next/server";
import { requireAuth, requireGroupMember } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ groupId: string }> }
) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { groupId } = await context.params;
  const memberCheck = await requireGroupMember(groupId, auth.user.id);
  if (memberCheck.errorResponse) return memberCheck.errorResponse;

  const members = await prisma.groupMember.findMany({
    where: { groupId },
    orderBy: { joinedAt: "asc" },
    select: {
      role: true,
      joinedAt: true,
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return NextResponse.json({
    group: {
      ...memberCheck.group,
      currentUserRole: memberCheck.membership.role,
      members: members.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
    },
  });
}
