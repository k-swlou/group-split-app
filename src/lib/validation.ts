import { z } from "zod";
import { MAX_AMOUNT_SATANG } from "./settlement";

export const uuidSchema = z.string().uuid("Invalid ID format");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Invalid email address").max(255).toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address").toLowerCase(),
  password: z.string().min(1, "Password is required").max(72),
});

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Group name must be at least 2 characters")
    .max(120),
});

export const joinGroupSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(4, "Invite code is required")
    .max(16)
    .toUpperCase(),
});

export const expenseSplitItemSchema = z.object({
  userId: uuidSchema,
  owedSatang: z.number().int("Split amount must be an integer (satang)").nonnegative().optional(),
});

export const createExpenseSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    paidById: uuidSchema,
    amountSatang: z
      .number()
      .int("Amount must be an integer (satang)")
      .positive("Amount must be greater than 0")
      .max(MAX_AMOUNT_SATANG, "Amount exceeds maximum allowed"),
    splitType: z.enum(["EQUAL", "EXACT"]),
    splits: z.array(expenseSplitItemSchema).min(1, "At least one participant is required"),
  })
  .superRefine((data, ctx) => {
    const userIds = data.splits.map((s) => s.userId);
    if (new Set(userIds).size !== userIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["splits"],
        message: "Duplicate participant in splits",
      });
    }

    if (data.splitType === "EXACT") {
      let sum = 0;
      for (let i = 0; i < data.splits.length; i++) {
        const owed = data.splits[i].owedSatang;
        if (owed === undefined) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["splits", i, "owedSatang"],
            message: "owedSatang is required for EXACT split",
          });
          return;
        }
        sum += owed;
      }
      if (sum !== data.amountSatang) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["splits"],
          message: `Exact split sum (${sum}) must equal amountSatang (${data.amountSatang})`,
        });
      }
    }
  });

export const createSettlementSchema = z
  .object({
    fromUserId: uuidSchema,
    toUserId: uuidSchema,
    amountSatang: z
      .number()
      .int("Amount must be an integer (satang)")
      .positive("Amount must be greater than 0")
      .max(MAX_AMOUNT_SATANG, "Amount exceeds maximum allowed"),
  })
  .refine((data) => data.fromUserId !== data.toUserId, {
    message: "Sender and receiver must be different users",
    path: ["toUserId"],
  });
