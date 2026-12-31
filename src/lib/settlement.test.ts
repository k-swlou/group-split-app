import { describe, expect, it } from "vitest";
import {
  calculateNetBalances,
  formatDateBangkok,
  formatSatangToBaht,
  formatThbFromSatang,
  parseBahtToSatang,
  simplifyDebts,
  splitEqual,
  splitExact,
  validateSettlementAgainstBalances,
} from "./settlement";

describe("splitEqual", () => {
  it("splits evenly when divisible", () => {
    expect(splitEqual(30000, ["A", "B", "C"])).toEqual([
      { userId: "A", owedSatang: 10000 },
      { userId: "B", owedSatang: 10000 },
      { userId: "C", owedSatang: 10000 },
    ]);
  });

  it("distributes remainder satang so the sum always equals totalSatang", () => {
    const result = splitEqual(10000, ["A", "B", "C"]);
    expect(result).toEqual([
      { userId: "A", owedSatang: 3334 },
      { userId: "B", owedSatang: 3333 },
      { userId: "C", owedSatang: 3333 },
    ]);
    const sum = result.reduce((acc, s) => acc + s.owedSatang, 0);
    expect(sum).toBe(10000);
  });

  it("rejects non-positive totals or duplicate users", () => {
    expect(() => splitEqual(0, ["A"])).toThrow();
    expect(() => splitEqual(1000, ["A", "A"])).toThrow();
  });
});

describe("splitExact", () => {
  it("accepts exact splits whose sum matches totalSatang", () => {
    const result = splitExact(50000, [
      { userId: "A", owedSatang: 30000 },
      { userId: "B", owedSatang: 20000 },
    ]);
    expect(result).toHaveLength(2);
  });

  it("rejects mismatched sums or negative shares", () => {
    expect(() =>
      splitExact(50000, [
        { userId: "A", owedSatang: 30000 },
        { userId: "B", owedSatang: 10000 },
      ])
    ).toThrow();

    expect(() =>
      splitExact(50000, [
        { userId: "A", owedSatang: 60000 },
        { userId: "B", owedSatang: -10000 },
      ])
    ).toThrow();
  });
});

describe("calculateNetBalances & simplifyDebts", () => {
  it("cancels circular debt (A -> B -> C -> A) down to zero transfers", () => {
    const expenses = [
      { paidById: "A", amountSatang: 10000, splits: [{ userId: "B", owedSatang: 10000 }] },
      { paidById: "B", amountSatang: 10000, splits: [{ userId: "C", owedSatang: 10000 }] },
      { paidById: "C", amountSatang: 10000, splits: [{ userId: "A", owedSatang: 10000 }] },
    ];

    const balances = calculateNetBalances(expenses);
    expect(balances).toEqual({ A: 0, B: 0, C: 0 });
    expect(simplifyDebts(balances)).toEqual([]);
  });

  it("reduces multi-expense group debt and accounts for partial settlements", () => {
    const expenses = [
      // Alice paid 900 THB for A, B, C equally (300 each)
      {
        paidById: "A",
        amountSatang: 90000,
        splits: splitEqual(90000, ["A", "B", "C"]),
      },
      // Bob paid 300 THB for B and C equally (150 each)
      {
        paidById: "B",
        amountSatang: 30000,
        splits: splitEqual(30000, ["B", "C"]),
      },
    ];

    // Before settlement: A: +60000, B: -15000, C: -45000
    const before = calculateNetBalances(expenses);
    expect(before).toEqual({ A: 60000, B: -15000, C: -45000 });
    expect(simplifyDebts(before)).toEqual([
      { fromUserId: "C", toUserId: "A", amountSatang: 45000 },
      { fromUserId: "B", toUserId: "A", amountSatang: 15000 },
    ]);

    // Charlie settles 200 THB to Alice
    const after = calculateNetBalances(expenses, [
      { fromUserId: "C", toUserId: "A", amountSatang: 20000 },
    ]);
    expect(after).toEqual({ A: 40000, B: -15000, C: -25000 });
    expect(simplifyDebts(after)).toEqual([
      { fromUserId: "C", toUserId: "A", amountSatang: 25000 },
      { fromUserId: "B", toUserId: "A", amountSatang: 15000 },
    ]);
  });
});

describe("formatSatangToBaht", () => {
  it("formats positive, zero, and negative satang values", () => {
    expect(formatSatangToBaht(125050)).toBe("1,250.50");
    expect(formatSatangToBaht(5)).toBe("0.05");
    expect(formatSatangToBaht(-3334)).toBe("-33.34");
  });
});

describe("parseBahtToSatang", () => {
  it("parses valid THB strings without floating-point error", () => {
    expect(parseBahtToSatang("19.99")).toBe(1999);
    expect(parseBahtToSatang("1,250.5")).toBe(125050);
    expect(parseBahtToSatang("100")).toBe(10000);
    expect(parseBahtToSatang("0")).toBe(0);
  });

  it("rejects invalid decimals or negative values", () => {
    expect(parseBahtToSatang("-50")).toBeNull();
    expect(parseBahtToSatang("12.345")).toBeNull();
    expect(parseBahtToSatang("abc")).toBeNull();
    expect(parseBahtToSatang("")).toBeNull();
  });
});

describe("formatThbFromSatang & formatDateBangkok", () => {
  it("places sign before currency symbol", () => {
    expect(formatThbFromSatang(-95000)).toBe("-฿950.00");
    expect(formatThbFromSatang(145000, { showPlus: true })).toBe("+฿1,450.00");
    expect(formatThbFromSatang(145000)).toBe("฿1,450.00");
    expect(formatThbFromSatang(0, { showPlus: true })).toBe("฿0.00");
  });

  it("formats UTC timestamps consistently in Asia/Bangkok timezone", () => {
    // 18:30 UTC on Dec 1 = 01:30 ICT (UTC+7) on Dec 2
    expect(formatDateBangkok("2026-12-01T18:30:00.000Z")).toBe("02/12/2026");
  });
});

describe("validateSettlementAgainstBalances", () => {
  it("accepts valid full or partial settlements and rejects overpayment or flipped roles", () => {
    const balances = { A: 50000, B: -30000, C: -20000 };

    expect(validateSettlementAgainstBalances(balances, "B", "A", 30000)).toBeNull();
    expect(validateSettlementAgainstBalances(balances, "B", "A", 10000)).toBeNull();

    // Overpayment beyond B's debt
    expect(validateSettlementAgainstBalances(balances, "B", "A", 30001)).toContain(
      "exceeds outstanding balance"
    );

    // Creditor trying to pay debtor
    expect(validateSettlementAgainstBalances(balances, "A", "B", 1000)).toContain(
      "No outstanding debt"
    );

    // Debtor trying to pay another debtor
    expect(validateSettlementAgainstBalances(balances, "B", "C", 1000)).toContain(
      "No outstanding debt"
    );
  });
});
