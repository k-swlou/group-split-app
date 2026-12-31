"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch } from "@/lib/client-api";
import { formatDateBangkok, formatThbFromSatang } from "@/lib/settlement";
import { AddExpenseModal, type GroupMemberInfo } from "./AddExpenseModal";
import { SettleUpModal, type SimplifiedTransferItem } from "./SettleUpModal";

export interface ExpenseItem {
  id: string;
  title: string;
  paidById: string;
  amountSatang: number;
  splitType: "EQUAL" | "EXACT";
  createdAt: string;
  paidBy: { id: string; name: string };
  splits: {
    id: string;
    userId: string;
    owedSatang: number;
    user: { id: string; name: string };
  }[];
}

export interface NetBalanceItem {
  userId: string;
  name: string;
  email: string;
  netSatang: number;
}

export interface SettlementItem {
  id: string;
  fromUserId: string;
  toUserId: string;
  amountSatang: number;
  settledAt: string;
  fromUser: { id: string; name: string };
  toUser: { id: string; name: string };
}

interface GroupDetailClientProps {
  group: {
    id: string;
    name: string;
    inviteCode: string;
    currentUserRole: "OWNER" | "MEMBER";
    members: GroupMemberInfo[];
  };
  currentUserId: string;
  initialExpenses: ExpenseItem[];
  initialNetBalances: NetBalanceItem[];
  initialTransfers: SimplifiedTransferItem[];
  initialSettlements: SettlementItem[];
}

export function GroupDetailClient({
  group,
  currentUserId,
  initialExpenses,
  initialNetBalances,
  initialTransfers,
  initialSettlements,
}: GroupDetailClientProps) {
  const [members, setMembers] = useState<GroupMemberInfo[]>(group.members);
  const [expenses, setExpenses] = useState<ExpenseItem[]>(initialExpenses);
  const [netBalances, setNetBalances] = useState<NetBalanceItem[]>(initialNetBalances);
  const [transfers, setTransfers] = useState<SimplifiedTransferItem[]>(initialTransfers);
  const [settlements, setSettlements] = useState<SettlementItem[]>(initialSettlements);

  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTransfer, setActiveTransfer] = useState<SimplifiedTransferItem | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshAll() {
    const [groupRes, expRes, balRes, setRes] = await Promise.all([
      apiFetch<{ group: { members: GroupMemberInfo[] } }>(`/api/groups/${group.id}`),
      apiFetch<{ expenses: ExpenseItem[] }>(`/api/groups/${group.id}/expenses`),
      apiFetch<{
        netBalances: NetBalanceItem[];
        simplifiedTransfers: SimplifiedTransferItem[];
      }>(`/api/groups/${group.id}/balances`),
      apiFetch<{ settlements: SettlementItem[] }>(`/api/groups/${group.id}/settlements`),
    ]);

    setMembers(groupRes.group.members);
    setExpenses(expRes.expenses);
    setNetBalances(balRes.netBalances);
    setTransfers(balRes.simplifiedTransfers);
    setSettlements(setRes.settlements);
  }

  async function handleCopyInvite() {
    try {
      await navigator.clipboard.writeText(group.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleDeleteExpense(expenseId: string, title: string) {
    if (!window.confirm(`Delete expense "${title}"? This will recalculate group balances.`)) {
      return;
    }
    setError(null);
    setDeletingId(expenseId);
    try {
      await apiFetch(`/api/groups/${group.id}/expenses/${expenseId}`, {
        method: "DELETE",
      });
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete expense");
    } finally {
      setDeletingId(null);
    }
  }

  const totalSpentSatang = expenses.reduce((sum, e) => sum + e.amountSatang, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-4">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Back to Groups
        </Link>
      </div>

      {/* Group Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {group.name}
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {members.length} members
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Total group spending:{" "}
              <span className="font-semibold text-slate-900">
                {formatThbFromSatang(totalSpentSatang)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <span className="text-slate-500">Invite Code: </span>
              <span className="font-mono font-bold text-slate-900">
                {group.inviteCode}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {copied ? "Copied!" : "Copy Code"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {members.map((m) => (
            <span
              key={m.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
            >
              {m.name}
              {m.id === currentUserId && <span className="text-slate-400">(You)</span>}
              {m.role === "OWNER" && (
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  OWNER
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 2-Column Split View */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left Column: Expenses */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Expenses ({expenses.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              + Add Expense
            </button>
          </div>

          {expenses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No expenses yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;+ Add Expense&rdquo; to record the first shared bill.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map((exp) => {
                const canDelete =
                  exp.paidById === currentUserId || group.currentUserRole === "OWNER";
                return (
                  <div
                    key={exp.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900">
                            {exp.title}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {exp.splitType}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Paid by{" "}
                          <span className="font-medium text-slate-700">
                            {exp.paidBy.name}
                          </span>{" "}
                          · {formatDateBangkok(exp.createdAt)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-bold text-slate-900">
                          {formatThbFromSatang(exp.amountSatang)}
                        </p>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id, exp.title)}
                            disabled={deletingId === exp.id}
                            className="mt-1 text-xs font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
                          >
                            {deletingId === exp.id ? "Deleting..." : "Delete"}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                      {exp.splits.map((s) => (
                        <span
                          key={s.id}
                          className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600"
                        >
                          {s.user.name}:{" "}
                          <span className="font-medium text-slate-800">
                            {formatThbFromSatang(s.owedSatang)}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Balances, Simplified Transfers & Settlements */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Simplified Transfers */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Simplified Transfers
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Minimum payments needed to settle all group debts.
            </p>

            {transfers.length === 0 ? (
              <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-center text-sm font-medium text-emerald-700">
                All settled up! No payments needed.
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {transfers.map((t) => {
                  const canSettle =
                    currentUserId === t.fromUser.id ||
                    currentUserId === t.toUser.id ||
                    group.currentUserRole === "OWNER";
                  return (
                    <div
                      key={`${t.fromUser.id}-${t.toUser.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                    >
                      <div>
                        <p className="text-sm text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {t.fromUser.name}
                          </span>{" "}
                          →{" "}
                          <span className="font-semibold text-slate-900">
                            {t.toUser.name}
                          </span>
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-emerald-700">
                          {formatThbFromSatang(t.amountSatang)}
                        </p>
                      </div>

                      {canSettle && (
                        <button
                          type="button"
                          onClick={() => setActiveTransfer(t)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                        >
                          Settle Up
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Net Balances */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Net Balances</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {netBalances.map((b) => (
                <div
                  key={b.userId}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-800">
                    {b.name} {b.userId === currentUserId ? "(You)" : ""}
                  </span>
                  <span
                    className={`font-semibold ${
                      b.netSatang > 0
                        ? "text-emerald-600"
                        : b.netSatang < 0
                          ? "text-rose-600"
                          : "text-slate-500"
                    }`}
                  >
                    {formatThbFromSatang(b.netSatang, { showPlus: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Settlement History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Settlement History ({settlements.length})
            </h2>
            {settlements.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No settlements recorded yet.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {settlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="text-slate-700">
                        <span className="font-semibold text-slate-900">
                          {s.fromUser.name}
                        </span>{" "}
                        paid{" "}
                        <span className="font-semibold text-slate-900">
                          {s.toUser.name}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDateBangkok(s.settledAt)}
                      </p>
                    </div>
                    <span className="font-semibold text-emerald-700">
                      {formatThbFromSatang(s.amountSatang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {showAddModal && (
        <AddExpenseModal
          groupId={group.id}
          currentUserId={currentUserId}
          members={members}
          onClose={() => setShowAddModal(false)}
          onCreated={refreshAll}
        />
      )}

      {activeTransfer && (
        <SettleUpModal
          groupId={group.id}
          transfer={activeTransfer}
          onClose={() => setActiveTransfer(null)}
          onSettled={refreshAll}
        />
      )}
    </div>
  );
}
