import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getVerifiedSessionUser } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getVerifiedSessionUser();
  if (user) {
    redirect("/dashboard");
  }

  return <AuthForm mode="register" />;
}
