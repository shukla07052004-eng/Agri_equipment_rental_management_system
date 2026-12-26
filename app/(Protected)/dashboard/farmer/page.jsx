import { FarmerPortal } from "@/components/farmer-portal";
import { getSession } from "@/lib/auth";

export default async function FarmerDashboard() {
  const user = await getSession();
  return <FarmerPortal name={user?.full_name ?? "Farmer"} />;
}
