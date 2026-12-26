"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Define the basic structure of a choice
type Choice = {
  id: string;
  name: string;
};

export function BookingForm({
  equipment,
  farmers,
  ownFarmerId,
}: {
  equipment: (Choice & {
    daily_rate: string;
    status: string;
  })[];
  farmers: Choice[];
  ownFarmerId: string | null;
}) {
  // Manage modal, error, and loading states
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const router = useRouter();

  // Handle booking form submission
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");

    // Collect all form values
    const payload = Object.fromEntries(
      new FormData(event.currentTarget).entries()
    );

    // Send booking data to the backend API
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    // Handle API errors
    if (!response.ok) {
      setError(result.error ?? "Could not create booking.");
      setBusy(false);
      return;
    }

    // Close modal and refresh the page after success
    setOpen(false);
    setBusy(false);

    router.refresh();
  }

  // Filter only equipment that is currently available
  const available = equipment.filter(
    (item) => item.status === "available"
  );

  return (
    <>
      {/* Button to open the booking modal */}
      <button
        className="button button-primary"
        onClick={() => setOpen(true)}
      >
        ＋ New booking
      </button>

      {/* Booking modal */}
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
                  EQUIPMENT REQUEST
                </span>

                <h2>Book equipment</h2>
              </div>

              {/* Close modal button */}
              <button
                className="modal-close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>

            {/* Booking form */}
            <form
              className="stack-form"
              onSubmit={submit}
            >

              {/* Farmer selection – shown only when no farmer is preselected */}
              {!ownFarmerId && (
                <label>
                  Farmer

                  <select
                    name="farmerId"
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select a farmer
                    </option>

                    {farmers.map((farmer) => (
                      <option
                        key={farmer.id}
                        value={farmer.id}
                      >
                        {farmer.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Equipment selection */}
              <label>
                Equipment

                <select
                  name="equipmentId"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select available equipment
                  </option>

                  {available.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.name} · ₹
                      {Number(item.daily_rate).toLocaleString("en-IN")}
                      /day
                    </option>
                  ))}
                </select>
              </label>

              {/* Booking start and end dates */}
              <div className="form-row">

                <label>
                  Start date

                  <input
                    name="startDate"
                    type="date"
                    required
                  />
                </label>

                <label>
                  End date

                  <input
                    name="endDate"
                    type="date"
                    required
                  />
                </label>

              </div>

              {/* Additional booking notes */}
              <label>
                Notes

                <textarea
                  name="notes"
                  rows={3}
                  placeholder="Field, crop, or delivery details"
                />
              </label>

              {/* Display error message */}
              {error && (
                <p className="form-error">
                  {error}
                </p>
              )}

              {/* Submit booking request */}
              <button
                className="button button-primary"
                disabled={busy || !available.length}
              >
                {busy
                  ? "Sending…"
                  : available.length
                    ? "Send booking request"
                    : "No equipment available"}
              </button>

            </form>
          </div>
        </div>
      )}
    </>
  );
}