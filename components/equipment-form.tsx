"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function EquipmentForm({
  canManage,
}: {
  canManage: boolean;
}) {
  // Manage modal visibility, errors, and loading state
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const router = useRouter();

  // Only users with management permission can access this form
  if (!canManage) {
    return null;
  }

  // Handle equipment form submission
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");

    // Collect form data
    const payload = Object.fromEntries(
      new FormData(event.currentTarget).entries()
    );

    // Send equipment data to the backend API
    const response = await fetch("/api/equipment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    // Handle API errors
    if (!response.ok) {
      setError(result.error ?? "Could not save equipment.");
      setBusy(false);
      return;
    }

    // Close modal and refresh equipment data
    setOpen(false);
    setBusy(false);

    router.refresh();
  }

  return (
    <>
      {/* Button to open the equipment form */}
      <button
        className="button button-primary"
        onClick={() => setOpen(true)}
      >
        ＋ Add equipment
      </button>

      {/* Equipment modal */}
      {open && (
        <div
          className="modal-backdrop"
          onClick={() => setOpen(false)}
        >
          <div
            className="modal"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Modal heading */}
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  FLEET MANAGEMENT
                </span>

                <h2>Add equipment</h2>
              </div>

              {/* Close modal button */}
              <button
                className="modal-close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>

            {/* Equipment form */}
            <form
              className="stack-form"
              onSubmit={submit}
            >

              {/* Equipment name */}
              <label>
                Equipment name

                <input
                  name="name"
                  required
                  placeholder="e.g. Mahindra 575 DI"
                />
              </label>

              {/* Category and model */}
              <div className="form-row">
                <label>
                  Category

                  <input
                    name="category"
                    required
                    placeholder="Tractor"
                  />
                </label>

                <label>
                  Model

                  <input
                    name="model"
                    placeholder="575 DI XP Plus"
                  />
                </label>
              </div>

              <div className="form-row">
                <label>Hourly rate (₹)<input name="hourlyRate" type="number" min="0" step="1" placeholder="1000" /></label>
                <label>Per-acre rate (₹)<input name="acreRate" type="number" min="0" step="1" placeholder="900 / 2000 for combine" /></label>
              </div>
              <div className="form-row">
                <label>Daily rate (₹)<input name="dailyRate" type="number" min="0" step="1" defaultValue="300" /></label>
                <label>Tool deposit (₹)<input name="depositAmount" type="number" min="0" step="1" defaultValue="1000" /></label>
              </div>
              <label>Depot or village<input name="location" placeholder="Village / depot" /></label>

              {/* Equipment description */}
              <label>
                Description

                <textarea
                  name="description"
                  rows={3}
                  placeholder="A few details farmers should know"
                />
              </label>

              {/* Display error message */}
              {error && (
                <p className="form-error">
                  {error}
                </p>
              )}

              {/* Submit equipment details */}
              <button
                className="button button-primary"
                disabled={busy}
              >
                {busy ? "Saving…" : "Save equipment"}
              </button>

            </form>
          </div>
        </div>
      )}
    </>
  );
}
