"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function EquipmentStatusControl({ id, status }: { id: string; status: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function update(nextStatus: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/equipment", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update machine status.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update machine status.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <select
        aria-label="Machine availability"
        value={status}
        disabled={busy}
        onChange={(event) => update(event.target.value)}
        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold capitalize disabled:opacity-50">
        {["available", "working", "maintenance", "unavailable"].map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 max-w-36 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
