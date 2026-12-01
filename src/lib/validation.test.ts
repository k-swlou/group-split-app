import { describe, expect, it } from "vitest";
import { generateInviteCode } from "./api-utils";
import {
  createGroupSchema,
  joinGroupSchema,
  loginSchema,
  registerSchema,
} from "./validation";

describe("validation schemas", () => {
  it("normalizes email and validates register payload", () => {
    const result = registerSchema.safeParse({
      name: "  Alice  ",
      email: "  Alice@Example.COM ",
      password: "password123",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Alice");
      expect(result.data.email).toBe("alice@example.com");
    }
  });

  it("rejects short passwords in registerSchema", () => {
    const result = registerSchema.safeParse({
      name: "Alice",
      email: "alice@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("normalizes inviteCode to uppercase in joinGroupSchema", () => {
    const result = joinGroupSchema.safeParse({ inviteCode: " ab12cd34 " });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.inviteCode).toBe("AB12CD34");
    }
  });

  it("validates login and group creation payloads", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "1" }).success).toBe(true);
    expect(createGroupSchema.safeParse({ name: "Trip" }).success).toBe(true);
    expect(createGroupSchema.safeParse({ name: "A" }).success).toBe(false);
  });
});

describe("generateInviteCode", () => {
  it("creates uppercase alphanumeric codes without ambiguous characters", () => {
    const code = generateInviteCode(8);
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
  });
});
