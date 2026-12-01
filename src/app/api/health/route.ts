import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [users, groups, expenses, settlements] = await Promise.all([
      prisma.user.count(),
      prisma.group.count(),
      prisma.expense.count(),
      prisma.settlement.count(),
    ]);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      branch: process.env.NEON_BRANCH ?? null,
      counts: { users, groups, expenses, settlements },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database error";
    return NextResponse.json(
      { status: "error", database: "disconnected", message },
      { status: 500 }
    );
  }
}
