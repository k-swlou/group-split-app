import { NextResponse } from "next/server";
import { jsonError, requireAuth } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth.errorResponse) return auth.errorResponse;

  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  if (!user) {
    return jsonError("User not found", 404);
  }

  return NextResponse.json({ user });
}
