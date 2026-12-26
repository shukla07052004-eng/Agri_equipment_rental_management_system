
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";


// 1. Define component props (equipment data)
export function MaintenanceForm({
  equipment,
}: {
  equipment: {
    id: string;
    name: string;
  }[];
}) {

  // 2. State management
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // 3. Initialize Next.js router
  const router = useRouter();


  // 4. Handle form submission
  async function submit(
    event: React.FormEvent<HTMLFormElement>
  ) {

    // Prevent default browser form submission
    event.preventDefault();

    // Enable loading state and clear errors
    setBusy(true);
    setError("");


    // 5. Send data to Maintenance API
    const response = await fetch("/api/maintenance", {

      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(
        Object.fromEntries(
          new FormData(event.currentTarget).entries()
        )
      ),

    });


    // 6. Receive API response
    const result = await response.json();


    // 7. Handle API errors
    if (!response.ok) {

      setError(
        result.error ?? "Could not schedule maintenance."
      );

      setBusy(false);

      return;
    }


    // 8. Handle successful submission
    setOpen(false);
    setBusy(false);

    // Refresh current page
    router.refresh();
  }


  // 9. Render UI
  return (
    <>

      {/* Schedule Service Button */}
      <button
        className="button button-primary"
        onClick={() => setOpen(true)}
      >
        ＋ Schedule service
      </button>


      {/* Maintenance Modal */}
      {open && (

        <div
          className="modal-backdrop"
          onClick={() => setOpen(false)}
        >

          <div
            className="modal"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Modal Heading */}
            <div className="modal-heading">

              <div>
                <span className="eyebrow">
                  FLEET CARE
                </span>

                <h2>Schedule maintenance</h2>
              </div>

              <button
                className="modal-close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>

            </div>


            {/* Maintenance Form */}
            <form
              className="stack-form"
              onSubmit={submit}
            >

              {/* Equipment Selection */}
              <label>
                Equipment

                <select
                  name="equipmentId"
                  required
                  defaultValue=""
                >

                  <option value="" disabled>
                    Select equipment
                  </option>

                  {equipment.map((item) => (

                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.name}
                    </option>

                  ))}

                </select>
              </label>


              {/* Service Task */}
              <label>
                Service task

                <input
                  name="summary"
                  required
                  placeholder="Oil change, blade sharpening…"
                />
              </label>


              {/* Scheduled Date and Cost */}
              <div className="form-row">

                <label>
                  Scheduled date

                  <input
                    name="scheduledDate"
                    type="date"
                    required
                  />
                </label>

                <label>
                  Estimated cost (₹)

                  <input
                    name="cost"
                    type="number"
                    min="0"
                    step="1"
                    defaultValue="0"
                  />
                </label>

              </div>


              {/* Error Message */}
              {error && (
                <p className="form-error">
                  {error}
                </p>
              )}


              {/* Submit Button */}
              <button
                className="button button-primary"
                disabled={busy}
              >
                {busy
                  ? "Saving…"
                  : "Schedule service"}
              </button>

            </form>

          </div>

        </div>

      )}

    </>
  );
}
