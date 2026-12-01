import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          Next.js + Prisma + Neon Postgres
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
          Group Expense &amp; Debt Settlement
        </h1>
        <p className="mt-3 text-slate-600">
          Split bills accurately in integer satang, track group balances with
          ACID transactions, and simplify settlement transfers to the minimum
          number of payments.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Exact Satang Math
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              No floating-point rounding drift across equal or exact splits.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Debt Simplification
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Greedy net-balance matching minimizes transfers across members.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Neon Postgres
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Pooled runtime queries and direct schema migrations via Prisma.
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-4">
          <Link
            href="/api/health"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Check DB Health (/api/health)
          </Link>
        </div>
      </div>
    </main>
  );
}
