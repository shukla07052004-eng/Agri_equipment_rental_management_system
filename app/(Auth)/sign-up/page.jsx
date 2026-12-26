"use client"
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function SignUpPage() {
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

        <h1>Create your farmer account</h1>

        <p className="auth-subtitle">
          A few details to get your farm set up.
        </p>

        {/* Registration Form */}
        
        <AuthForm mode="register" />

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
