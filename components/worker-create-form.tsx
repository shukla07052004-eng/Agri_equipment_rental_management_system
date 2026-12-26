"use client";

import { useState } from "react";

export function WorkerCreateForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/Worker", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.message || "Could not add operator.");
      return;
    }
    setOpen(false);
    await onSaved();
  }
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">
        ＋ Add operator
      </button>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <section className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">OPERATOR ROSTER</span>
                <h2>Add operator</h2>
              </div>
              <button className="modal-close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={submit} className="stack-form">
              <label>
                Name
                <input name="Name" required />
              </label>
              <div className="form-row">
                <label>
                  Role
                  <input name="Role" defaultValue="Machine Operator" required />
                </label>
                <label>
                  Phone
                  <input name="Phone" required />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Monthly salary ₹<input name="Salary" type="number" min="0" required />
                </label>
                <label>
                  Join date
                  <input
                    name="joinDate"
                    type="date"
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    required
                  />
                </label>
              </div>
              {error && <p className="form-error">{error}</p>}
              <button className="button button-primary">Save operator</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
