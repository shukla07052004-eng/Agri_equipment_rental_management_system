import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function SignInPage() {
  return <div className="auth-inner"><div className="auth-mobile-brand">🌱 fieldshare</div><span className="eyebrow">WELCOME BACK</span><h1>Sign in to Fieldshare</h1><p className="auth-subtitle">Your farm workspace is ready when you are.</p><AuthForm mode="login" /><p className="auth-switch">New to Fieldshare? <Link href="/sign-up">Create an account</Link></p></div>;
}
