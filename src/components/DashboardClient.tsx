"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { apiFetch } from "@/lib/client-api";

export interface DashboardGroup {
  id: string;
  name: string;
  inviteCode: string;
  role: "OWNER" | "MEMBER";
  memberCount: number;
  expenseCount: number;
}

interface DashboardClientProps {
  initialGroups: DashboardGroup[];
}

export function DashboardClient({ initialGroups }: DashboardClientProps) {
  const router = useRouter();
  const [groups, setGroups] = useState<DashboardGroup[]>(initialGroups);
  const [newGroupName, setNewGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshGroups() {
    const res = await apiFetch<{ groups: DashboardGroup[] }>("/api/groups");
    setGroups(res.groups);
  }

  async function handleCreateGroup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const { group } = await apiFetch<{ group: { id: string } }>("/api/groups", {
        method: "POST",
        body: { name: newGroupName },
      });
      setNewGroupName("");
      await refreshGroups();
      router.push(`/groups/${group.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create group");
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinGroup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const { group } = await apiFetch<{ group: { id: string } }>("/api/groups/join", {
        method: "POST",
        body: { inviteCode },
      });
      setInviteCode("");
      await refreshGroups();
      router.push(`/groups/${group.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join group");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Your Groups
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create a trip or shared household group, or join with an invite code.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <form
          onSubmit={handleCreateGroup}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-slate-900">Create New Group</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Start a new shared expense tracker and get an invite code.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              required
              minLength={2}
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="e.g. Chiang Mai Trip"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create"}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleJoinGroup}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Join with Invite Code
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Enter an 8-character code shared by your group owner.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              required
              minLength={4}
              maxLength={16}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. KHAOYAI1"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm uppercase text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="submit"
              disabled={joining}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {joining ? "Joining..." : "Join"}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-8">
        {groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              You have not joined any groups yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Create your first group above or enter an invite code like{" "}
              <span className="font-mono font-semibold text-slate-700">KHAOYAI1</span>.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <Link
                key={group.id}
                href={`/groups/${group.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-700">
                    {group.name}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      group.role === "OWNER"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {group.role}
                  </span>
                </div>

                <p className="mt-2 font-mono text-xs text-slate-500">
                  Invite: {group.inviteCode}
                </p>

                <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span>{group.memberCount} members</span>
                  <span>{group.expenseCount} expenses</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
