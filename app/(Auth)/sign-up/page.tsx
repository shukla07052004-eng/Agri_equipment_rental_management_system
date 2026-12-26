import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

const roles = ["farmer", "admin", "owner", "worker"] as const;

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const requestedRole = (await searchParams).role;
  if (!roles.includes(requestedRole as (typeof roles)[number])) redirect("/Role");
  const role = requestedRole as (typeof roles)[number];
  const label = role === "admin" || role === "owner" ? "equipment owner" : role;

  return (
    <div className="auth-inner">
      <div className="auth-mobile-brand">🌱 fieldshare</div>
      <span className="eyebrow">JOIN THE COMMUNITY</span>
      <h1>{`Create your ${label} account`}</h1>
      <p className="auth-subtitle">A few details to get your farm set up.</p>
      <AuthForm mode="register" selectedRole={role} />
      <p className="auth-switch">
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </div>
  );
}
