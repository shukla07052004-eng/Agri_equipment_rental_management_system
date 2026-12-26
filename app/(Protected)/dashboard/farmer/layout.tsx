import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function FarmerRoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user || user.role !== "farmer") redirect("/dashboard");
  return children;
}
