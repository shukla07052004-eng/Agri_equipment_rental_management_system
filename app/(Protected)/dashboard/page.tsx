import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function RoleDashboardRedirect() {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  if (user.role === "admin") redirect("/dashboard/admin");
  if (user.role === "owner") redirect("/dashboard/owner");
  if (user.role === "staff") redirect("/dashboard/worker");
  redirect("/dashboard/farmer");
}
