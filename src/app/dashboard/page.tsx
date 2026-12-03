import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { Navbar } from "@/components/Navbar";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    select: {
      role: true,
      group: {
        select: {
          id: true,
          name: true,
          inviteCode: true,
          _count: { select: { members: true, expenses: true } },
        },
      },
    },
  });

  const initialGroups = memberships.map((m) => ({
    id: m.group.id,
    name: m.group.name,
    inviteCode: m.group.inviteCode,
    role: m.role,
    memberCount: m.group._count.members,
    expenseCount: m.group._count.expenses,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <DashboardClient initialGroups={initialGroups} />
    </div>
  );
}
