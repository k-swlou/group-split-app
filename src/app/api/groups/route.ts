import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  generateInviteCode,
  jsonError,
  parseJsonBody,
  requireAuth,
} from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { createGroupSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_INVITE_RETRIES = 5;

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const memberships = await prisma.groupMember.findMany({
    where: { userId: auth.user.id },
    orderBy: { joinedAt: "desc" },
    select: {
      role: true,
      joinedAt: true,
      group: {
        select: {
          id: true,
          name: true,
          inviteCode: true,
          createdAt: true,
          _count: {
            select: { members: true, expenses: true },
          },
        },
      },
    },
  });

  const groups = memberships.map((m) => ({
    id: m.group.id,
    name: m.group.name,
    inviteCode: m.group.inviteCode,
    role: m.role,
    joinedAt: m.joinedAt,
    createdAt: m.group.createdAt,
    memberCount: m.group._count.members,
    expenseCount: m.group._count.expenses,
  }));

  return NextResponse.json({ groups });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = await parseJsonBody(request, createGroupSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  for (let attempt = 0; attempt < MAX_INVITE_RETRIES; attempt++) {
    const inviteCode = generateInviteCode(8);
    try {
      const group = await prisma.$transaction(async (tx) => {
        const created = await tx.group.create({
          data: {
            name: parsed.data.name,
            inviteCode,
            createdBy: auth.user.id,
          },
          select: {
            id: true,
            name: true,
            inviteCode: true,
            createdBy: true,
            createdAt: true,
          },
        });

        await tx.groupMember.create({
          data: {
            groupId: created.id,
            userId: auth.user.id,
            role: "OWNER",
          },
        });

        return created;
      });

      return NextResponse.json({ group }, { status: 201 });
    } catch (error) {
      const isUniqueConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";
      if (!isUniqueConflict) {
        throw error;
      }
    }
  }

  return jsonError("Could not allocate a unique invite code; please retry", 500);
}
