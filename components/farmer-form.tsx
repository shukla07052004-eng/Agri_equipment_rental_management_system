"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function FarmerForm() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/farmers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Could not add farmer.");
      return;
    }
    setOpen(false);
    router.refresh();
  }
  return (
    <>
      <button className="button button-primary" onClick={() => setOpen(true)}>
        ＋ Record farmer
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <section className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">FARMER DIRECTORY</span>
                <h2>Record a phone or missed-call request</h2>
              </div>
              <button className="modal-close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            <form className="stack-form" onSubmit={submit}>
              <label>
                Farmer name
                <input name="fullName" required />
              </label>
              <div className="form-row">
                <label>
                  Phone
                  <input name="phone" type="tel" required />
                </label>
                <label>
                  Village
                  <input name="village" required />
                </label>
              </div>
              <label>
                Farm name
                <input name="farmName" />
              </label>
              <p className="text-xs text-slate-500">
                A saved farmer can add an online login later using the same phone.
              </p>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-primary">Save farmer</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
