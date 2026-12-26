import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function OwnerRoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user || user.role !== "owner") redirect("/dashboard");
  return children;
}
