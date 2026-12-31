import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getSessionUser, type SessionUser } from "./auth";
import { prisma } from "./prisma";
import { uuidSchema } from "./validation";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Returns true when an error is a Prisma unique constraint violation (P2002). */
export function isPrismaUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

/** Creates a consistent JSON error response. */
export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Parses JSON request body and validates it against a Zod schema. */
export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>
): Promise<{ data: T; errorResponse?: never } | { data?: never; errorResponse: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { errorResponse: jsonError("Invalid JSON request body", 400) };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      errorResponse: NextResponse.json(
        {
          error: firstIssue?.message ?? "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      ),
    };
  }

  return { data: parsed.data };
}

/**
 * Verifies the JWT session AND confirms the user still exists in PostgreSQL.
 * Prevents stale cookies from causing downstream foreign-key errors if a user was removed.
 */
export async function getVerifiedSessionUser(
  request?: Request
): Promise<SessionUser | null> {
  const sessionUser = await getSessionUser(request);
  if (!sessionUser) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { id: true, email: true, name: true },
  });
  return dbUser;
}

/** Requires an authenticated, existing database user, returning 401 otherwise. */
export async function requireAuth(
  request?: Request
): Promise<
  { user: SessionUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }
> {
  const user = await getVerifiedSessionUser(request);
  if (!user) {
    return { errorResponse: jsonError("Unauthorized", 401) };
  }
  return { user };
}

/**
 * Validates groupId format and verifies the current user belongs to the group.
 * Returns 400 for malformed UUID, 404 if the group does not exist, or 403 if not a member.
 */
export async function requireGroupMember(groupId: string, userId: string) {
  const idCheck = uuidSchema.safeParse(groupId);
  if (!idCheck.success) {
    return { errorResponse: jsonError("Invalid group ID", 400) };
  }

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { id: true, name: true, inviteCode: true, createdBy: true, createdAt: true },
  });

  if (!group) {
    return { errorResponse: jsonError("Group not found", 404) };
  }

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId, userId },
    },
    select: { role: true, joinedAt: true },
  });

  if (!membership) {
    return { errorResponse: jsonError("Forbidden: you are not a member of this group", 403) };
  }

  return { group, membership };
}

/** Authenticates the request and verifies membership in the target group. */
export async function requireGroupAccess(request: Request, groupId: string) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) return { errorResponse: auth.errorResponse };

  const memberCheck = await requireGroupMember(groupId, auth.user.id);
  if (memberCheck.errorResponse) return { errorResponse: memberCheck.errorResponse };

  return {
    user: auth.user,
    group: memberCheck.group,
    membership: memberCheck.membership,
  };
}

/** Generates a human-friendly uppercase alphanumeric invite code (default 8 chars). */
export function generateInviteCode(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return code;
}
