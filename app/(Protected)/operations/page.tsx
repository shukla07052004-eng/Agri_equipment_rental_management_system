import { redirect } from "next/navigation";
import { OperationsWorkbench } from "@/components/operations-workbench";
import { getSession } from "@/lib/auth";

export default async function OperationsPage() {
  const user = await getSession();
  if (!user) redirect("/sign-in");
  if (user.role === "farmer") redirect("/dashboard/farmer");
  return <OperationsWorkbench />;
}
