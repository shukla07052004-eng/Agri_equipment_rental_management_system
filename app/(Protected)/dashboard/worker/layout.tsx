import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function WorkerRoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user || user.role !== "staff") redirect("/dashboard");
  return children;
}
