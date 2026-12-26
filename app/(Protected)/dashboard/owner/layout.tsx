import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function OwnerRoleLayout() {
  const user = await getSession();
  if (!user || (user.role !== "owner" && user.role !== "admin")) redirect("/dashboard");
  redirect("/dashboard/admin");
}
