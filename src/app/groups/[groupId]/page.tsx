import Link from "next/link";
import { redirect } from "next/navigation";
import { GroupDetailClient } from "@/components/GroupDetailClient";
import { Navbar } from "@/components/Navbar";
import { requireGroupMember } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateNetBalances, simplifyDebts } from "@/lib/settlement";

export const dynamic = "force-dynamic";

export default async function GroupDetailPage(context: {
  params: Promise<{ groupId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { groupId } = await context.params;
  const memberCheck = await requireGroupMember(groupId, user.id);

  if (memberCheck.errorResponse) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar user={user} />
        <main className="mx-auto max-w-lg px-4 py-16 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">Group Unavailable</h1>
            <p className="mt-2 text-sm text-slate-600">
              This group does not exist or you are not a member.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-block rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Return to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const [membersRaw, expensesRaw, settlementsRaw] = await Promise.all([
    prisma.groupMember.findMany({
      where: { groupId },
      orderBy: { joinedAt: "asc" },
      select: {
        role: true,
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.expense.findMany({
      where: { groupId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        paidById: true,
        amountSatang: true,
        splitType: true,
        createdAt: true,
        paidBy: { select: { id: true, name: true } },
        splits: {
          select: {
            id: true,
            userId: true,
            owedSatang: true,
            user: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.settlement.findMany({
      where: { groupId },
      orderBy: { settledAt: "desc" },
      select: {
        id: true,
        fromUserId: true,
        toUserId: true,
        amountSatang: true,
        settledAt: true,
        fromUser: { select: { id: true, name: true } },
        toUser: { select: { id: true, name: true } },
      },
    }),
  ]);

  const members = membersRaw.map((m) => ({
    id: m.user.id,
    name: m.user.name,
    email: m.user.email,
    role: m.role,
  }));

  const rawBalances = calculateNetBalances(expensesRaw, settlementsRaw);
  const transfers = simplifyDebts(rawBalances);
  const userMap = new Map(members.map((m) => [m.id, m]));

  const netBalances = members.map((m) => ({
    userId: m.id,
    name: m.name,
    email: m.email,
    netSatang: rawBalances[m.id] ?? 0,
  }));

  const simplifiedTransfers = transfers.map((t) => {
    const from = userMap.get(t.fromUserId);
    const to = userMap.get(t.toUserId);
    return {
      fromUser: {
        id: t.fromUserId,
        name: from?.name ?? "Unknown",
        email: from?.email ?? "",
      },
      toUser: {
        id: t.toUserId,
        name: to?.name ?? "Unknown",
        email: to?.email ?? "",
      },
      amountSatang: t.amountSatang,
    };
  });

  const initialExpenses = expensesRaw.map((e) => ({
    ...e,
    createdAt: e.createdAt.toISOString(),
  }));

  const initialSettlements = settlementsRaw.map((s) => ({
    ...s,
    settledAt: s.settledAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <GroupDetailClient
        group={{
          id: memberCheck.group.id,
          name: memberCheck.group.name,
          inviteCode: memberCheck.group.inviteCode,
          currentUserRole: memberCheck.membership.role,
          members,
        }}
        currentUserId={user.id}
        initialExpenses={initialExpenses}
        initialNetBalances={netBalances}
        initialTransfers={simplifiedTransfers}
        initialSettlements={initialSettlements}
      />
    </div>
  );
}
