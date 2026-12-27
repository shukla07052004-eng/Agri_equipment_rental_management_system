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
  fields,
  ownFarmerId,
}: {
  equipment: (Choice & {
    category: string;
    daily_rate: string;
    hourly_rate: string;
    acre_rate: string;
    status: string;
  })[];
  farmers: Choice[];
  fields: (Choice & { farmer_id: string; area_acres: string; village: string })[];
  ownFarmerId: string | null;
}) {
  // Manage modal, error, and loading states
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const router = useRouter();

  // Handle booking form submission
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");

    // Collect all form values
    const formData = new FormData(event.currentTarget);
    const payload = {
      ...Object.fromEntries(formData.entries()),
      farmerIds: formData.getAll("farmerIds").map(String),
    };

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
    setNotice(
      response.headers.get("x-whatsapp-admin-sent") === "true"
        ? "Booking saved. Meta accepted the WhatsApp alert for delivery."
        : "Booking saved, but the WhatsApp alert failed. Check the server terminal and Meta configuration.",
    );
    setOpen(false);
    setBusy(false);

    router.refresh();
  }

  // Filter only equipment that is currently available
  const available = equipment.filter((item) => item.status === "available");

  return (
    <>
      {/* Button to open the booking modal */}
      <button className="button button-primary" onClick={() => setOpen(true)}>
        ＋ New booking
      </button>
      {notice && (
        <p className={notice.includes("failed") ? "form-error" : "page-subtitle"} role="status">
          {notice}
        </p>
      )}

      {/* Booking modal */}
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            {/* Modal heading */}
            <div className="modal-heading">
              <div>
                <span className="eyebrow">EQUIPMENT REQUEST</span>

                <h2>Book equipment</h2>
              </div>

              {/* Close modal button */}
              <button className="modal-close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>

            {/* Booking form */}
            <form className="stack-form" onSubmit={submit}>
              {/* Farmer selection – shown only when no farmer is preselected */}
              {!ownFarmerId && (
                <label>
                  Farmer
                  <select
                    name="farmerIds"
                    multiple
                    required
                    size={Math.min(5, farmers.length + 1)}
                    className="min-h-24">
                    <option value="" disabled>
                      Select one or more farmers for the village queue
                    </option>

                    {farmers.map((farmer) => (
                      <option key={farmer.id} value={farmer.id}>
                        {farmer.name}
                      </option>
                    ))}
                  </select>
                  <small className="text-slate-500">
                    Hold Ctrl or Command to select a farmer group; all get individual bills at this agreed
                    rate.
                  </small>
                </label>
              )}

              {/* Equipment selection */}
              <label>
                Equipment
                <select name="equipmentId" required defaultValue="">
                  <option value="" disabled>
                    Select available equipment
                  </option>

                  {available.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.category} · ₹{Number(item.hourly_rate)}/hr · ₹
                      {Number(item.acre_rate)}/acre · ₹{Number(item.daily_rate)}/day
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-row">
                <label>
                  Farm field
                  <select name="fieldId" defaultValue="">
                    <option value="">Choose a saved field (optional)</option>
                    {fields
                      .filter((field) => !ownFarmerId || field.farmer_id === ownFarmerId)
                      .map((field) => (
                        <option key={field.id} value={field.id}>
                          {field.name} · {field.village} · {field.area_acres} acres
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Service unit
                  <select name="rateUnit" required defaultValue="">
                    <option value="" disabled>
                      Choose hours, acres or days
                    </option>
                    <option value="hour">Hour</option>
                    <option value="acre">Acre</option>
                    <option value="day">Day</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>
                  Hours / acres
                  <input name="quantity" type="number" min="0.5" step="0.5" defaultValue="1" required />
                </label>
                <label>
                  Agreed group rate (₹ / unit)
                  <input
                    name="agreedRate"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Use machine's listed rate"
                  />
                </label>
              </div>
              {!ownFarmerId && (
                <div className="form-row">
                  <label>
                    Booking source
                    <select name="source">
                      <option value="phone">Phone call</option>
                      <option value="missed_call">Missed call follow-up</option>
                      <option value="web">Web request</option>
                      <option value="staff_entry">Walk-in / staff entry</option>
                    </select>
                  </label>
                  <label>
                    Farmer group
                    <input name="groupName" placeholder="Sarpanch / village group" />
                  </label>
                </div>
              )}

              {/* Booking start and end dates */}
              <div className="form-row">
                <label>
                  Start date
                  <input name="startDate" type="date" required />
                </label>

                <label>
                  End date
                  <input name="endDate" type="date" required />
                </label>

                <label>
                  Start time
                  <input name="startTime" type="time" defaultValue="06:00" required />
                </label>
              </div>

              <label>
                Estimated machine hours
                <input name="durationHours" type="number" min="0.5" step="0.5" defaultValue="4" required />
              </label>

              {/* Additional booking notes */}
              <label>
                Notes
                <textarea name="notes" rows={3} placeholder="Field, crop, or delivery details" />
              </label>

              {/* Display error message */}
              {error && <p className="form-error">{error}</p>}

              {/* Submit booking request */}
              <button className="button button-primary" disabled={busy || !available.length}>
                {busy ? "Sending…" : available.length ? "Send booking request" : "No equipment available"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
