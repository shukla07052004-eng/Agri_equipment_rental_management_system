import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function AdminRoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user || (user.role !== "admin" && user.role !== "owner")) redirect("/dashboard");
  return children;
}
