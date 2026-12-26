"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock3, Fuel, MapPin, Tractor } from "lucide-react";

export function WorkerPortal({ name }) {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/jobs");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load jobs.");
    setJobs(result);
  }, []);
  useEffect(() => {
    void Promise.resolve()
      .then(load)
      .catch((reason) => setError(reason.message));
  }, [load]);
  async function update(event, job, action) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (action === "complete" && data.photo?.size) {
        const form = new FormData();
        form.set("photo", data.photo);
        const upload = await fetch("/api/jobs/photo", { method: "POST", body: form });
        const image = await upload.json();
        if (!upload.ok) throw new Error(image.error);
        data.photoUrl = image.url;
      }
      delete data.photo;
      const response = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, jobId: job.id, action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(action === "start" ? "Job started." : "Job record saved; farmer was notified.");
      setError("");
      await load();
    } catch (reason) {
      setError(reason.message);
    }
  }
  return (
    <main className="min-h-screen bg-[#f6f8f4] px-4 py-7 sm:px-7">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">Dharti · Operator</p>
        <h1 className="mt-2 text-3xl font-bold">Namaste, {name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-slate-500">Today’s assignments, meter readings and field records.</p>
        {error && <p className="my-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {message && <p className="my-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        <div className="mt-6 space-y-4">
          {jobs.length ? (
            jobs.map((job) => (
              <article key={job.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 font-bold text-slate-800">
                      <Tractor size={17} className="text-emerald-700" />
                      {job.equipment_name} · {job.booking_no}
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                      {job.farmer_name} · <MapPin size={14} />
                      {job.village}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {job.status}
                  </span>
                </div>
                {job.status === "assigned" ? (
                  <form onSubmit={(event) => update(event, job, "start")} className="flex flex-wrap gap-2">
                    <input
                      name="meter"
                      type="number"
                      min={job.engine_hours || 0}
                      step="0.1"
                      required
                      placeholder="Start hour meter"
                      className="min-w-52 flex-1 rounded-xl border border-slate-200 px-3 py-2"
                    />
                    <button className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                      Start job
                    </button>
                  </form>
                ) : job.status === "in_progress" ? (
                  <form
                    onSubmit={(event) => update(event, job, "complete")}
                    className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-500">
                      End hour meter
                      <input
                        name="endMeter"
                        type="number"
                        step="0.1"
                        min={job.start_meter || 0}
                        required
                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">
                      Completed acres
                      <input
                        name="areaAcres"
                        type="number"
                        step="0.1"
                        min="0.1"
                        required
                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">
                      Field photo
                      <input
                        name="photo"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-500">
                      Field notes
                      <textarea
                        name="notes"
                        placeholder="Include delays or ground conditions"
                        className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <button className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-2">
                      Complete job and issue bill
                    </button>
                  </form>
                ) : (
                  <div className="text-sm text-slate-500">
                    <Clock3 size={14} className="mr-2 inline" />
                    Start {job.start_meter}h · End {job.end_meter}h · {job.area_acres} acres
                  </div>
                )}
              </article>
            ))
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              <Fuel size={24} className="mx-auto mb-3 text-emerald-700" />
              No jobs are assigned to your operator account yet. Ask dispatch to attach your staff login to
              your roster record.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
