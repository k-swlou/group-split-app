import { NextResponse } from "next/server";
import { setSessionCookie, signAuthToken, verifyPassword } from "@/lib/auth";
import { jsonError, parseJsonBody } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, loginSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, passwordHash: true, createdAt: true },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return jsonError("Invalid email or password", 401);
  }

  const token = await signAuthToken({
    id: user.id,
    name: user.name,
    email: user.email,
  });

  const response = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  });
  setSessionCookie(response, token);
  return response;
}
