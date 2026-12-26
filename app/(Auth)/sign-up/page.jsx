"use client"
import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { useSearchParams } from "next/navigation";

function SignUpContent() {
  const searchParams = useSearchParams();
  const requestedRole = searchParams.get("role");
  const role = ["farmer", "admin", "owner", "worker"].includes(requestedRole) ? requestedRole : "farmer";
  return (
    <div className="auth-inner">
      {/* Mobile Branding */}
      <div className="auth-mobile-brand">
        🌱 fieldshare
      </div>

      {/* Page Heading */}
      <span className="eyebrow">
        JOIN THE COMMUNITY
      </span>

      <h1>{`Create your ${role === "admin" || role === "owner" ? "equipment owner" : role} account`}</h1>

      <p className="auth-subtitle">
        A few details to get your farm set up.
      </p>

      {/* Registration Form */}

      <AuthForm mode="register" selectedRole={role} />

      {/* Sign In Link */}
      <p className="auth-switch">
        Already have an account?{" "}
        <Link href="/sign-in">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="auth-inner">Loading sign-up…</div>}>
      <SignUpContent />
    </Suspense>
  );
}


