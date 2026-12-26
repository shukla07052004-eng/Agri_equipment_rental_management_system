import { WorkerPortal } from "@/components/worker-portal";
import { getSession } from "@/lib/auth";

export default async function WorkerDashboard() {
  const user = await getSession();
  return <WorkerPortal name={user?.full_name ?? "Operator"} />;
}
