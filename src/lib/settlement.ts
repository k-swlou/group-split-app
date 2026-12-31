export const MAX_AMOUNT_SATANG = 1_000_000_000;

export interface SplitShare {
  userId: string;
  owedSatang: number;
}

export interface ExpenseRecord {
  paidById: string;
  amountSatang: number;
  splits: SplitShare[];
}

export interface SettlementRecord {
  fromUserId: string;
  toUserId: string;
  amountSatang: number;
}

export interface TransferInstruction {
  fromUserId: string;
  toUserId: string;
  amountSatang: number;
}

function assertPositiveInt(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer (satang)`);
  }
}

function assertUniqueUsers(userIds: string[]): void {
  if (new Set(userIds).size !== userIds.length) {
    throw new Error("Duplicate userId in splits");
  }
}

/**
 * Splits a total amount (in satang) equally among participants.
 * Distributes any remainder 1 satang at a time to the first participants
 * so the sum of splits always equals totalSatang.
 */
export function splitEqual(totalSatang: number, userIds: string[]): SplitShare[] {
  assertPositiveInt(totalSatang, "totalSatang");
  if (userIds.length === 0) {
    throw new Error("At least one participant is required");
  }
  assertUniqueUsers(userIds);

  const count = userIds.length;
  const base = Math.floor(totalSatang / count);
  const remainder = totalSatang % count;

  return userIds.map((userId, index) => ({
    userId,
    owedSatang: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Validates and normalizes exact per-user split amounts (in satang).
 * Ensures every share is a non-negative integer and the total matches totalSatang.
 */
export function splitExact(totalSatang: number, items: SplitShare[]): SplitShare[] {
  assertPositiveInt(totalSatang, "totalSatang");
  if (items.length === 0) {
    throw new Error("At least one split item is required");
  }
  assertUniqueUsers(items.map((item) => item.userId));

  let sum = 0;
  for (const item of items) {
    if (!Number.isInteger(item.owedSatang) || item.owedSatang < 0) {
      throw new Error(`owedSatang for ${item.userId} must be a non-negative integer`);
    }
    sum += item.owedSatang;
  }

  if (sum !== totalSatang) {
    throw new Error(`Split sum (${sum}) does not match totalSatang (${totalSatang})`);
  }

  return items.map((item) => ({ ...item }));
}

/**
 * Computes net balance (in satang) per user across all expenses and settlements.
 * Positive = creditor (owed money); negative = debtor (owes money).
 */
export function calculateNetBalances(
  expenses: ExpenseRecord[],
  settlements: SettlementRecord[] = []
): Record<string, number> {
  const balances: Record<string, number> = {};

  const add = (userId: string, delta: number) => {
    balances[userId] = (balances[userId] ?? 0) + delta;
  };

  for (const expense of expenses) {
    assertPositiveInt(expense.amountSatang, "expense.amountSatang");
    add(expense.paidById, expense.amountSatang);
    for (const split of expense.splits) {
      add(split.userId, -split.owedSatang);
    }
  }

  for (const settlement of settlements) {
    assertPositiveInt(settlement.amountSatang, "settlement.amountSatang");
    if (settlement.fromUserId === settlement.toUserId) {
      throw new Error("Settlement fromUserId and toUserId cannot be the same");
    }
    // Paying a settlement reduces debtor's debt (balance rises) and creditor's credit (balance falls).
    add(settlement.fromUserId, settlement.amountSatang);
    add(settlement.toUserId, -settlement.amountSatang);
  }

  return balances;
}

/**
 * Minimizes the number of transfers required to settle all net balances
 * using a greedy largest-creditor / largest-debtor matching strategy.
 */
export function simplifyDebts(netBalances: Record<string, number>): TransferInstruction[] {
  const creditors: { userId: string; amount: number }[] = [];
  const debtors: { userId: string; amount: number }[] = [];

  let totalNet = 0;
  for (const [userId, balance] of Object.entries(netBalances)) {
    totalNet += balance;
    if (balance > 0) {
      creditors.push({ userId, amount: balance });
    } else if (balance < 0) {
      debtors.push({ userId, amount: -balance });
    }
  }

  if (totalNet !== 0) {
    throw new Error(`Net balances must sum to 0, got ${totalNet}`);
  }

  creditors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));
  debtors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));

  const transfers: TransferInstruction[] = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx];
    const debtor = debtors[dIdx];
    const transferAmount = Math.min(creditor.amount, debtor.amount);

    transfers.push({
      fromUserId: debtor.userId,
      toUserId: creditor.userId,
      amountSatang: transferAmount,
    });

    creditor.amount -= transferAmount;
    debtor.amount -= transferAmount;

    if (creditor.amount === 0) cIdx++;
    if (debtor.amount === 0) dIdx++;
  }

  return transfers;
}

/**
 * Validates a proposed settlement against current group net balances.
 * Returns null if valid, or an error reason if there is no debt or it overpays.
 */
export function validateSettlementAgainstBalances(
  netBalances: Record<string, number>,
  fromUserId: string,
  toUserId: string,
  amountSatang: number
): string | null {
  assertPositiveInt(amountSatang, "amountSatang");
  if (fromUserId === toUserId) {
    return "Sender and receiver must be different users";
  }

  const fromNet = netBalances[fromUserId] ?? 0;
  const toNet = netBalances[toUserId] ?? 0;

  if (fromNet >= 0 || toNet <= 0) {
    return "No outstanding debt exists from this sender to this receiver";
  }

  const maxAllowed = Math.min(-fromNet, toNet);
  if (amountSatang > maxAllowed) {
    return `Settlement amount exceeds outstanding balance (max ฿${formatSatangToBaht(maxAllowed)})`;
  }

  return null;
}

/** Formats an integer satang amount into a human-readable THB string (e.g. "100.50"). */
export function formatSatangToBaht(satang: number): string {
  const sign = satang < 0 ? "-" : "";
  const abs = Math.abs(satang);
  const baht = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}${baht.toLocaleString("en-US")}.${rem.toString().padStart(2, "0")}`;
}

/**
 * Formats satang with the currency symbol placed after any sign (e.g. "-฿950.00", "+฿1,450.00").
 */
export function formatThbFromSatang(
  satang: number,
  options: { showPlus?: boolean } = {}
): string {
  const formattedAbs = formatSatangToBaht(Math.abs(satang));
  if (satang < 0) return `-฿${formattedAbs}`;
  if (satang > 0 && options.showPlus) return `+฿${formattedAbs}`;
  return `฿${formattedAbs}`;
}

/** Formats a date consistently in Asia/Bangkok timezone to avoid SSR hydration mismatches. */
export function formatDateBangkok(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  }).format(date);
}

/**
 * Parses a decimal THB string (e.g. "125.50" or "100") into integer satang
 * using string arithmetic to avoid floating-point drift. Returns null if invalid.
 */
export function parseBahtToSatang(input: string): number | null {
  const trimmed = input.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const [bahtPart, satangPart = ""] = trimmed.split(".");
  const satangPadded = satangPart.padEnd(2, "0");
  const total = Number(bahtPart) * 100 + Number(satangPadded);
  if (!Number.isSafeInteger(total)) {
    return null;
  }
  return total;
}
