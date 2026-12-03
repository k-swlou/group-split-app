import Link from "next/link";
import { DemoLoginButton } from "@/components/DemoLoginButton";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              ฿
            </span>
            SplitApp
          </div>
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            Next.js · Prisma · Neon Postgres
          </span>
        </div>

        <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Group Expense Splitting &amp; Debt Settlement
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          Track shared trip or apartment expenses in exact integer satang, record
          atomic splits with PostgreSQL transactions, and minimize payback
          transfers automatically.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <DemoLoginButton />
          <Link
            href="/login"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Get Started
          </Link>
        </div>

        <div className="mt-9 grid gap-4 border-t border-slate-100 pt-8 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Exact Satang Precision
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Stores amounts as integers in satang with deterministic remainder
              distribution—zero floating-point drift.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Debt Simplification
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Computes net balances per member and matches largest creditors with
              debtors to cut transfer counts.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-800">
              ACID Transactions
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Persists expenses, splits, and settlements atomically in Neon
              PostgreSQL with role-based access checks.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
