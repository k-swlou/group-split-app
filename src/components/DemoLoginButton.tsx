"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/client-api";

interface DemoLoginButtonProps {
  label?: string;
  className?: string;
}

export function DemoLoginButton({
  label = "Try Live Demo (1-Click)",
  className = "",
}: DemoLoginButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin() {
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: {
          email: "demo@splitapp.dev",
          password: "DemoPass123!",
        },
      });

      const { groups } = await apiFetch<{
        groups: { id: string; inviteCode: string }[];
      }>("/api/groups");
      const targetGroup =
        groups.find((g) => g.inviteCode === "KHAOYAI1") ?? groups[0];
      if (targetGroup) {
        router.push(`/groups/${targetGroup.id}`);
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch">
      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading}
        className={`rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50 ${className}`}
      >
        {loading ? "Opening Demo..." : label}
      </button>
      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
