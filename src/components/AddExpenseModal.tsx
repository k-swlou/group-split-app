"use client";

import { FormEvent, useMemo, useState } from "react";
import { apiFetch } from "@/lib/client-api";
import { formatSatangToBaht, parseBahtToSatang } from "@/lib/settlement";

export interface GroupMemberInfo {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "MEMBER";
}

interface AddExpenseModalProps {
  groupId: string;
  currentUserId: string;
  members: GroupMemberInfo[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function AddExpenseModal({
  groupId,
  currentUserId,
  members,
  onClose,
  onCreated,
}: AddExpenseModalProps) {
  const [title, setTitle] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [paidById, setPaidById] = useState(currentUserId);
  const [splitType, setSplitType] = useState<"EQUAL" | "EXACT">("EQUAL");
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    members.map((m) => m.id)
  );
  const [exactInputs, setExactInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(members.map((m) => [m.id, ""]))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSatang = useMemo(() => parseBahtToSatang(amountInput), [amountInput]);

  const exactSummary = useMemo(() => {
    let assigned = 0;
    let invalid = false;
    for (const m of members) {
      const raw = (exactInputs[m.id] ?? "").trim();
      if (!raw) continue;
      const parsed = parseBahtToSatang(raw);
      if (parsed === null) {
        invalid = true;
      } else {
        assigned += parsed;
      }
    }
    return {
      assigned,
      invalid,
      remaining: totalSatang !== null ? totalSatang - assigned : null,
    };
  }, [exactInputs, members, totalSatang]);

  function toggleMember(userId: string) {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (totalSatang === null || totalSatang <= 0) {
      setError("Please enter a valid positive amount in THB (up to 2 decimal places).");
      return;
    }

    let splits: { userId: string; owedSatang?: number }[];

    if (splitType === "EQUAL") {
      if (selectedIds.length === 0) {
        setError("Select at least one participant.");
        return;
      }
      splits = selectedIds.map((userId) => ({ userId }));
    } else {
      if (exactSummary.invalid) {
        setError("One or more exact amounts are invalid.");
        return;
      }
      if (exactSummary.remaining !== 0) {
        setError("Exact split amounts must add up to the total bill amount.");
        return;
      }
      splits = members
        .map((m) => {
          const raw = (exactInputs[m.id] ?? "").trim();
          const satang = raw ? parseBahtToSatang(raw) ?? 0 : 0;
          return { userId: m.id, owedSatang: satang };
        })
        .filter((s) => s.owedSatang > 0);

      if (splits.length === 0) {
        setError("At least one member must have a positive share.");
        return;
      }
    }

    setSubmitting(true);
    try {
      await apiFetch(`/api/groups/${groupId}/expenses`, {
        method: "POST",
        body: {
          title,
          paidById,
          amountSatang: totalSatang,
          splitType,
          splits,
        },
      });
      await onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Add Expense</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            Close
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="exp-title" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <input
              id="exp-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dinner at MK"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="exp-amount" className="block text-sm font-medium text-slate-700">
                Amount (THB ฿)
              </label>
              <input
                id="exp-amount"
                type="text"
                inputMode="decimal"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label htmlFor="exp-payer" className="block text-sm font-medium text-slate-700">
                Paid By
              </label>
              <select
                id="exp-payer"
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.id === currentUserId ? "(You)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">Split Method</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSplitType("EQUAL")}
                className={`rounded-lg py-1.5 text-sm font-medium transition ${
                  splitType === "EQUAL"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Equal Split
              </button>
              <button
                type="button"
                onClick={() => setSplitType("EXACT")}
                className={`rounded-lg py-1.5 text-sm font-medium transition ${
                  splitType === "EXACT"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Exact Amounts
              </button>
            </div>
          </div>

          {splitType === "EQUAL" ? (
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Participants ({selectedIds.length}/{members.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(members.map((m) => m.id))}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Select All
                </button>
              </div>
              <div className="mt-2.5 space-y-2">
                {members.map((m) => {
                  const checked = selectedIds.includes(m.id);
                  const perPerson =
                    checked && totalSatang && selectedIds.length > 0
                      ? formatSatangToBaht(Math.floor(totalSatang / selectedIds.length))
                      : null;
                  return (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2.5 text-sm text-slate-800">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMember(m.id)}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {m.name}
                      </span>
                      {perPerson && (
                        <span className="text-xs text-slate-500">~฿{perPerson}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Exact Share Per Member (฿)
                </span>
                {exactSummary.remaining !== null && (
                  <span
                    className={`text-xs font-semibold ${
                      exactSummary.remaining === 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {exactSummary.remaining === 0
                      ? "Balanced (฿0.00 left)"
                      : `Remaining: ฿${formatSatangToBaht(exactSummary.remaining)}`}
                  </span>
                )}
              </div>
              <div className="mt-2.5 space-y-2">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-800">{m.name}</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={exactInputs[m.id] ?? ""}
                      onChange={(e) =>
                        setExactInputs((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                      placeholder="0.00"
                      className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 text-right text-sm text-slate-900 outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
