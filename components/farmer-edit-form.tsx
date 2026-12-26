"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Farmer = { id: string; full_name: string; phone: string; village: string; farm_name: string };

export function FarmerEditForm({ farmer }: { farmer: Farmer }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/farmers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: farmer.id, ...Object.fromEntries(new FormData(event.currentTarget)) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update farmer.");
      setOpen(false);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update farmer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700">
        Edit details
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <section className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">FARMER DIRECTORY</span>
                <h2>Edit farmer</h2>
              </div>
              <button type="button" className="modal-close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            <form className="stack-form" onSubmit={submit}>
              <label>
                Name
                <input name="fullName" defaultValue={farmer.full_name} required />
              </label>
              <div className="form-row">
                <label>
                  Phone
                  <input name="phone" type="tel" defaultValue={farmer.phone} required />
                </label>
                <label>
                  Village
                  <input name="village" defaultValue={farmer.village} required />
                </label>
              </div>
              <label>
                Farm name
                <input name="farmName" defaultValue={farmer.farm_name} />
              </label>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
