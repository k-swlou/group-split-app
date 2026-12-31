import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie, signAuthToken } from "@/lib/auth";
import { isPrismaUniqueViolation, jsonError, parseJsonBody } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, registerSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return jsonError("Email is already registered", 409);
  }

  const passwordHash = await hashPassword(password);
  let user;
  try {
    user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      return jsonError("Email is already registered", 409);
    }
    throw error;
  }

  const token = await signAuthToken({
    id: user.id,
    name: user.name,
    email: user.email,
  });

  const response = NextResponse.json({ user }, { status: 201 });
  setSessionCookie(response, token);
  return response;
}
