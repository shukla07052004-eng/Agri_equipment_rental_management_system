import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

export default async function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">f</span>
          <span>
            fieldshare<span className="brand-period">.</span>
            <small>AGRICULTURE RENTALS</small>
          </span>
        </Link>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav">
          <Link href="/dashboard" className="nav-link">
            <span>◫</span> Overview
          </Link>
          <Link href="/equipment" className="nav-link">
            <span>⚙</span> Equipment
          </Link>
          <Link href="/bookings" className="nav-link">
            <span>▣</span> Bookings
          </Link>
          <Link href="/farmers" className="nav-link">
            <span>♧</span> Farmers
          </Link>
          <Link href="/fields" className="nav-link">
            <span>⌂</span> Fields
          </Link>
          <Link href="/maintenance" className="nav-link">
            <span>⌁</span> Maintenance
          </Link>
          {user.role !== "farmer" && (
            <Link href="/operations" className="nav-link">
              <span>◷</span> Operations & finance
            </Link>
          )}
          {(user.role === "admin" || user.role === "owner") && (
            <Link href="/dashboard/admin" className="nav-link">
              <span>▤</span> Admin insights
            </Link>
          )}
        </nav>
        <div className="sidebar-foot">
          <div className="help-card">
            <span className="help-spark">✳</span>
            <strong>Growing together</strong>
            <small>Every tool, ready when the season is.</small>
          </div>
          <div className="user-mini">
            <span className="avatar">{user.full_name[0]?.toUpperCase() ?? "F"}</span>
            <span className="user-mini-text">
              <b>{user.full_name}</b>
              <small>{user.role}</small>
            </span>
            <LogoutButton />
          </div>
        </div>
      </aside>
      <div className="main-content">{children}</div>
    </div>
  );
}
