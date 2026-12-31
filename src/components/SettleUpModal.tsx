"use client";

import { FormEvent, useState } from "react";
import { apiFetch } from "@/lib/client-api";
import {
  formatThbFromSatang,
  MAX_AMOUNT_SATANG,
  parseBahtToSatang,
} from "@/lib/settlement";
import { Modal } from "./Modal";

export interface SimplifiedTransferItem {
  fromUser: { id: string; name: string; email: string };
  toUser: { id: string; name: string; email: string };
  amountSatang: number;
}

interface SettleUpModalProps {
  groupId: string;
  transfer: SimplifiedTransferItem;
  onClose: () => void;
  onSettled: () => Promise<void>;
}

export function SettleUpModal({
  groupId,
  transfer,
  onClose,
  onSettled,
}: SettleUpModalProps) {
  const [amountInput, setAmountInput] = useState(
    (transfer.amountSatang / 100).toFixed(2)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const satang = parseBahtToSatang(amountInput);
    if (satang === null || satang <= 0) {
      setError("Please enter a valid positive payment amount in THB.");
      return;
    }
    if (satang > MAX_AMOUNT_SATANG) {
      setError(`Amount cannot exceed ${formatThbFromSatang(MAX_AMOUNT_SATANG)}.`);
      return;
    }
    if (satang > transfer.amountSatang) {
      setError(
        `Amount cannot exceed the suggested balance (${formatThbFromSatang(transfer.amountSatang)}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch(`/api/groups/${groupId}/settlements`, {
        method: "POST",
        body: {
          fromUserId: transfer.fromUser.id,
          toUserId: transfer.toUser.id,
          amountSatang: satang,
        },
      });
      await onSettled();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record settlement");
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Record Settlement" onClose={onClose} maxWidthClass="max-w-md">
      <p className="mt-3 text-sm text-slate-600">
        Confirm payment from{" "}
        <span className="font-semibold text-slate-900">{transfer.fromUser.name}</span> to{" "}
        <span className="font-semibold text-slate-900">{transfer.toUser.name}</span>.
        Suggested full balance is{" "}
        <span className="font-semibold text-emerald-700">
          {formatThbFromSatang(transfer.amountSatang)}
        </span>
        .
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="settle-amount" className="block text-sm font-medium text-slate-700">
            Amount Paid (THB ฿)
          </label>
          <input
            id="settle-amount"
            type="text"
            inputMode="decimal"
            required
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />
          <p className="mt-1 text-xs text-slate-500">
            You can edit this value to record a partial payment.
          </p>
        </div>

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
            {submitting ? "Recording..." : "Confirm Payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
