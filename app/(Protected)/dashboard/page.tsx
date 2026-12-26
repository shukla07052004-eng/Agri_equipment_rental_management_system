import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function RoleDashboardRedirect() {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  if (user.role === "admin" || user.role === "owner") redirect("/dashboard/admin");
  if (user.role === "staff") redirect("/dashboard/worker");
  redirect("/dashboard/farmer");
}
