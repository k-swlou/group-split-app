import { describe, expect, it } from "vitest";
import { generateInviteCode } from "./api-utils";
import {
  createExpenseSchema,
  createGroupSchema,
  createSettlementSchema,
  joinGroupSchema,
  loginSchema,
  registerSchema,
} from "./validation";

const UID_A = "11111111-1111-4111-8111-111111111111";
const UID_B = "22222222-2222-4222-8222-222222222222";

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

describe("expense and settlement schemas", () => {
  it("accepts valid EQUAL and EXACT expense payloads", () => {
    expect(
      createExpenseSchema.safeParse({
        title: "Shabu",
        paidById: UID_A,
        amountSatang: 10000,
        splitType: "EQUAL",
        splits: [{ userId: UID_A }, { userId: UID_B }],
      }).success
    ).toBe(true);

    expect(
      createExpenseSchema.safeParse({
        title: "Coffee",
        paidById: UID_A,
        amountSatang: 15000,
        splitType: "EXACT",
        splits: [
          { userId: UID_A, owedSatang: 5000 },
          { userId: UID_B, owedSatang: 10000 },
        ],
      }).success
    ).toBe(true);
  });

  it("rejects mismatched EXACT sums, duplicate participants, or floating-point amounts", () => {
    expect(
      createExpenseSchema.safeParse({
        title: "Mismatch",
        paidById: UID_A,
        amountSatang: 15000,
        splitType: "EXACT",
        splits: [
          { userId: UID_A, owedSatang: 5000 },
          { userId: UID_B, owedSatang: 9000 },
        ],
      }).success
    ).toBe(false);

    expect(
      createExpenseSchema.safeParse({
        title: "Duplicate",
        paidById: UID_A,
        amountSatang: 10000,
        splitType: "EQUAL",
        splits: [{ userId: UID_A }, { userId: UID_A }],
      }).success
    ).toBe(false);

    expect(
      createExpenseSchema.safeParse({
        title: "Float",
        paidById: UID_A,
        amountSatang: 100.5,
        splitType: "EQUAL",
        splits: [{ userId: UID_A }],
      }).success
    ).toBe(false);
  });

  it("rejects settlements where sender equals receiver", () => {
    expect(
      createSettlementSchema.safeParse({
        fromUserId: UID_A,
        toUserId: UID_A,
        amountSatang: 5000,
      }).success
    ).toBe(false);

    expect(
      createSettlementSchema.safeParse({
        fromUserId: UID_A,
        toUserId: UID_B,
        amountSatang: 5000,
      }).success
    ).toBe(true);
  });
});
