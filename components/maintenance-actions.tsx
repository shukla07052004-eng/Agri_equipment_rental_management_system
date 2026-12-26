"use client";

import { useRouter } from "next/navigation";

export function MaintenanceActions({ id }: { id: string }) {
  const router = useRouter();
  async function complete() {
    const cost = window.prompt("Final repair cost (₹)", "0");
    if (cost === null) return;
    const response = await fetch("/api/maintenance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "complete", cost }),
    });
    const result = await response.json();
    if (!response.ok) window.alert(result.error || "Could not close service.");
    else router.refresh();
  }
  return (
    <button
      onClick={complete}
      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
      Complete service
    </button>
  );
}
