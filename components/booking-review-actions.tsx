"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BookingReviewActions({
  bookingId,
  onReviewed,
}: {
  bookingId: string | number;
  onReviewed?: (action: "approve" | "reject", whatsappError?: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function review(action: "approve" | "reject") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not review booking.");
      router.refresh();
      onReviewed?.(action, result.whatsappError);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not review booking.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => review("approve")}
        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
        Approve
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => review("reject")}
        className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">
        Reject
      </button>
      {error && <span className="w-full text-xs text-rose-700">{error}</span>}
    </div>
  );
}
