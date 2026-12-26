
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function FieldForm() {

  // 1. State management
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // 2. Initialize Next.js router
  const router = useRouter();


  // 3. Handle form submission
  async function submit(event: React.FormEvent<HTMLFormElement>) {

    // Prevent default browser form submission
    event.preventDefault();

    // Set loading state and clear previous errors
    setBusy(true);
    setError("");


    // 4. Send form data to Next.js API
    const response = await fetch("/api/fields", {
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


    // 5. Receive API response
    const result = await response.json();


    // 6. Handle errors
    if (!response.ok) {

      setError(
        result.error ?? "Could not save field."
      );

      setBusy(false);

      return;
    }


    // 7. Handle successful submission
    setOpen(false);
    setBusy(false);

    // Refresh the current page
    router.refresh();
  }


  // 8. Render UI
  return (
    <>

      {/* Add Field Button */}
      <button
        className="button button-primary"
        onClick={() => setOpen(true)}
      >
        ＋ Add field
      </button>


      {/* Modal */}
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
                  YOUR LAND
                </span>

                <h2>Add a field</h2>
              </div>

              <button
                className="modal-close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>

            </div>


            {/* Field Form */}
            <form
              className="stack-form"
              onSubmit={submit}
            >

              {/* Field Name */}
              <label>
                Field name

                <input
                  name="name"
                  required
                  placeholder="North field"
                />
              </label>


              {/* Village and Area */}
              <div className="form-row">

                <label>
                  Village

                  <input
                    name="village"
                    placeholder="Village"
                  />
                </label>

                <label>
                  Area (acres)

                  <input
                    name="areaAcres"
                    type="number"
                    min="0"
                    step="0.1"
                    required
                  />
                </label>

              </div>


              {/* Current Crop */}
              <label>
                Current crop

                <input
                  name="crop"
                  placeholder="Wheat, rice…"
                />
              </label>


              {/* Additional Notes */}
              <label>
                Notes

                <textarea
                  name="notes"
                  rows={3}
                  placeholder="Soil, access, or irrigation notes"
                />

              </label>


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
                {busy ? "Saving…" : "Save field"}
              </button>

            </form>

          </div>

        </div>

      )}

    </>
  );
}
