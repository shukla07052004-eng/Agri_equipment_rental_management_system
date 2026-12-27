"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  Fuel,
  PackagePlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { WorkerCreateForm } from "@/components/worker-create-form";
import { BookingReviewActions } from "@/components/booking-review-actions";
import { WhatsAppDemoTest } from "@/components/whatsapp-demo-test";

type OperationData = {
  bookings: any[];
  jobs: any[];
  equipment: any[];
  inventory: any[];
  finance: { workers: any[]; subsidies: any[]; expenses: any[] };
  bills: any[];
  fuel: any[];
};

const money = (value: unknown) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

export function OperationsWorkbench() {
  const [data, setData] = useState<OperationData>({
    bookings: [],
    jobs: [],
    equipment: [],
    inventory: [],
    finance: { workers: [], subsidies: [], expenses: [] },
    bills: [],
    fuel: [],
  });
  const [tab, setTab] = useState("schedule");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const refresh = useCallback(async () => {
    const [bookings, jobs, equipment, inventory, finance, bills, fuel] = await Promise.all(
      [
        "/api/bookings",
        "/api/jobs",
        "/api/equipment",
        "/api/inventory",
        "/api/finance",
        "/api/payments",
        "/api/fuel",
      ].map((url) =>
        fetch(url).then(async (r) => {
          const body = await r.json();
          if (!r.ok) throw new Error(body.error || "Could not load operations.");
          return body;
        }),
      ),
    );
    setData({ bookings, jobs, equipment, inventory, finance, bills, fuel });
  }, []);
  useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get("tab");
    const tabTimer =
      requestedTab && ["schedule", "fleet", "finance"].includes(requestedTab)
        ? window.setTimeout(() => setTab(requestedTab), 0)
        : undefined;
    void Promise.resolve()
      .then(() => fetch("/api/reminders", { method: "POST" }))
      .then(refresh)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load operations."));
    return () => window.clearTimeout(tabTimer);
  }, [refresh]);

  async function send(url: string, method: string, payload: Record<string, unknown>, done = "Saved.") {
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save.");
      setNotice(result.adminWhatsAppSent === false
        ? `Saved. WhatsApp alert failed. ${result.whatsappError || "Check Meta configuration."}`
        : done);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save.");
    }
  }
  async function assign(event: React.FormEvent<HTMLFormElement>, booking: any) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    await send("/api/bookings", "PATCH", {
      ...values,
      bookingId: booking.id,
      durationHours: booking.duration_hours || 8,
    });
  }
  async function jobAction(event: React.FormEvent<HTMLFormElement>, job: any, action: string) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (action === "complete") {
      const file = values.photo;
      delete values.photo;
      if (file instanceof File && file.size) {
        const form = new FormData();
        form.set("photo", file);
        const upload = await fetch("/api/jobs/photo", { method: "POST", body: form });
        const result = await upload.json();
        if (!upload.ok) return setError(result.error || "Photo upload failed.");
        values.photoUrl = result.url;
      }
    }
    await send(
      "/api/jobs",
      "PATCH",
      { ...values, jobId: job.id, action },
      action === "complete" ? "Job saved, bill updated and farmer notified." : "Job started.",
    );
  }
  const scheduleQueue = data.bookings.filter(
    (item) => item.status === "pending" || (item.status === "confirmed" && !item.job_id),
  );
  const openJobs = data.jobs.filter((item) => ["assigned", "in_progress"].includes(item.status));
  const tabs: [string, string, LucideIcon][] = [
    ["schedule", "Queue & jobs", ClipboardCheck],
    ["fleet", "Fuel & parts", Fuel],
    ["finance", "Finance", Wallet],
  ];

  return (
    <main className="min-h-screen bg-[#f6f8f4] px-4 py-7 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">
            Dharti · Field operations
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Dispatch and close jobs</h1>
          <p className="mt-1 text-sm text-slate-500">
            Fair queue, operator handoff, field record and collections.
          </p>
        </header>
        <WhatsAppDemoTest />
        {error && (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </p>
        )}
        {notice && (
          <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}
        <nav className="mb-5 flex flex-wrap gap-2">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === id ? "bg-emerald-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        {tab === "schedule" && (
          <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
            <section className={`${card} overflow-hidden p-0`}>
              <div className="p-5">
                <h2 className="font-bold">Fair booking queue</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Requests stay in sequence; earlier overlapping requests are protected.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {scheduleQueue.length ? (
                  scheduleQueue.map((booking, index) => (
                    <div key={booking.id} className="p-5">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-800">
                            <span className="mr-2 text-xs text-emerald-700">
                              #{booking.queue_no || index + 1}
                            </span>
                            {booking.farmer_name || booking.farm_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {booking.village} · {booking.equipment_name} · {booking.quantity}{" "}
                            {booking.rate_unit}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {booking.start_date} · {booking.group_name || booking.source} ·{" "}
                            {money(booking.total_amount)}
                          </p>
                          {booking.farmer_phone && (
                            <a
                              className="mt-2 inline-block text-xs font-semibold text-emerald-700"
                              href={`sms:${booking.farmer_phone}?body=${encodeURIComponent(`Namaste ${booking.farmer_name || booking.farm_name}, Dharti Agri Rentals ko aapka ${booking.equipment_name} ka anurodh mila hai. Kram ${booking.queue_no} · ${booking.start_date}. Dhanyavaad.`)}`}>
                              Open Hindi SMS confirmation
                            </a>
                          )}
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${booking.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                          {booking.status === "pending" ? "Review required" : "Approved · allocate"}
                        </span>
                      </div>
                      {booking.status === "pending" ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">
                            Approve this request before assigning a machine and operator.
                          </p>
                          <BookingReviewActions
                            bookingId={booking.id}
                            onReviewed={(action, whatsappError) => {
                              setNotice(
                                whatsappError
                                  ? `Booking reviewed. WhatsApp alert failed. ${whatsappError}`
                                  : action === "approve"
                                  ? "Booking approved for allocation."
                                  : "Booking rejected.",
                              );
                              void refresh();
                            }}
                          />
                        </div>
                      ) : (
                        <form
                          onSubmit={(event) => assign(event, booking)}
                          className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                          <select
                            name="equipmentId"
                            defaultValue={booking.equipment_id}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                            {data.equipment
                              .filter((item) => item.category === booking.category)
                              .map((item) => (
                                <option key={item.id} value={item.id} disabled={item.status !== "available"}>
                                  {item.name} · {item.status}
                                </option>
                              ))}
                          </select>
                          <select
                            name="operatorId"
                            defaultValue=""
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                            <option value="">Operator (optional for tools)</option>
                            {data.finance.workers.map((worker) => (
                              <option key={worker.worker_id} value={worker.worker_id}>
                                {worker.worker_name}
                              </option>
                            ))}
                          </select>
                          <input
                            name="startDate"
                            type="date"
                            defaultValue={booking.start_date}
                            required
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="endDate"
                            type="date"
                            defaultValue={booking.end_date}
                            min={booking.start_date}
                            required
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="startTime"
                            type="time"
                            defaultValue={(booking.start_time || "06:00").slice(0, 5)}
                            required
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="travelMinutes"
                            type="number"
                            min="0"
                            max="240"
                            defaultValue={booking.travel_minutes || 30}
                            title="Travel buffer minutes"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="checkoutCondition"
                            placeholder="Checkout condition"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                            Schedule
                          </button>
                        </form>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-sm text-slate-400">No waiting requests.</div>
                )}
              </div>
            </section>
            <section className={`${card} p-0`}>
              <div className="p-5">
                <h2 className="font-bold">Operator job cards</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Hour-meter readings, acres and proof of completion.
                </p>
              </div>
              <div className="space-y-3 px-5 pb-5">
                {openJobs.length ? (
                  openJobs.map((job) => (
                    <article key={job.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="mb-3">
                        <p className="font-semibold">
                          {job.booking_no} · {job.equipment_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {job.farmer_name} · {job.village} · {job.worker_name || "Operator"}
                        </p>
                        {job.farmer_phone && (
                          <a
                            className="mt-1 inline-block text-xs font-semibold text-emerald-700"
                            href={
                              "sms:" +
                              job.farmer_phone +
                              "?body=" +
                              encodeURIComponent(
                                "Namaste " +
                                  job.farmer_name +
                                  ", aapka " +
                                  job.equipment_name +
                                  " " +
                                  job.booking_no +
                                  " " +
                                  job.start_date +
                                  " ko " +
                                  job.start_time +
                                  " baje pahunch raha hai. Billed rate ₹" +
                                  job.total_amount +
                                  ". Dhanyavaad.",
                              )
                            }>
                            Open Hindi confirmation SMS
                          </a>
                        )}
                      </div>
                      {job.status === "assigned" ? (
                        <form onSubmit={(event) => jobAction(event, job, "start")} className="flex gap-2">
                          <input
                            name="meter"
                            type="number"
                            step="0.1"
                            min={job.engine_hours || 0}
                            placeholder="Start meter hours"
                            required
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <button className="rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white">
                            Start job
                          </button>
                        </form>
                      ) : (
                        <form
                          onSubmit={(event) => jobAction(event, job, "complete")}
                          className="grid gap-2 sm:grid-cols-2">
                          <input
                            name="endMeter"
                            type="number"
                            step="0.1"
                            min={job.start_meter || 0}
                            placeholder="End meter hours"
                            required
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="areaAcres"
                            type="number"
                            min="0.1"
                            step="0.1"
                            placeholder="Acres completed"
                            required
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="operatorHourlyRate"
                            type="number"
                            min="0"
                            step="1"
                            placeholder="Operator pay ₹ / hour"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <input
                            name="photo"
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          />
                          <textarea
                            name="notes"
                            placeholder="Field note / soil delay"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
                          />
                          <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-2">
                            Finish, bill and notify farmer
                          </button>
                        </form>
                      )}
                      {/tool|pump|sprayer/i.test(job.category) && <ToolReturn job={job} send={send} />}
                    </article>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">No assigned or active jobs.</p>
                )}
              </div>
            </section>
          </div>
        )}

        {tab === "fleet" && (
          <div className="grid gap-5 xl:grid-cols-2">
            <section className={card}>
              <div className="mb-4 flex items-center gap-2">
                <Fuel size={18} className="text-amber-700" />
                <h2 className="font-bold">Diesel fills</h2>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  send(
                    "/api/fuel",
                    "POST",
                    Object.fromEntries(new FormData(event.currentTarget)),
                    "Diesel and cost recorded.",
                  );
                  event.currentTarget.reset();
                }}
                className="grid gap-3 sm:grid-cols-2">
                <select
                  name="equipmentId"
                  required
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="">Choose machine</option>
                  {data.equipment.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <input
                  name="jobId"
                  type="number"
                  placeholder="Job ID (optional)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="litres"
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="Litres"
                  required
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="amount"
                  type="number"
                  min="0"
                  placeholder="Total cost ₹"
                  required
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="meterHours"
                  type="number"
                  step="0.1"
                  placeholder="Hour meter"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="note"
                  placeholder="Pump / receipt note"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-2">
                  Record fuel
                </button>
              </form>
              <div className="mt-5 divide-y divide-slate-100">
                {data.fuel.slice(0, 5).map((item) => (
                  <p key={item.id} className="flex justify-between py-2 text-sm">
                    <span>
                      {item.equipment_name} · {item.litres} L
                    </span>
                    <b>{money(item.amount)}</b>
                  </p>
                ))}
              </div>
            </section>
            <section className={card}>
              <div className="mb-4 flex items-center gap-2">
                <PackagePlus size={18} className="text-violet-700" />
                <h2 className="font-bold">Spare parts stock</h2>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  send(
                    "/api/inventory",
                    "POST",
                    Object.fromEntries(new FormData(event.currentTarget)),
                    "Stock updated.",
                  );
                  event.currentTarget.reset();
                }}
                className="grid gap-3 sm:grid-cols-2">
                <select name="action" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="add">Receive / reorder part</option>
                  <option value="use">Use part from stock</option>
                </select>
                <select name="partId" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <option value="">Part for stock use</option>
                  {data.inventory.map((part) => (
                    <option key={part.id} value={part.id}>
                      {part.name} · {part.quantity} in stock
                    </option>
                  ))}
                </select>
                <input
                  name="name"
                  placeholder="Part name for receiving"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  placeholder="Quantity"
                  required
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="machineCategory"
                  placeholder="Machine category"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  name="unitCost"
                  type="number"
                  min="0"
                  placeholder="Unit cost ₹"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <button className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-2">
                  Save stock
                </button>
              </form>
              <div className="mt-5 divide-y divide-slate-100">
                {data.inventory.map((part) => (
                  <p key={part.id} className="flex justify-between py-2 text-sm">
                    <span>
                      {part.name} {part.low_stock && <b className="ml-2 text-xs text-rose-600">Reorder</b>}
                    </span>
                    <b>{part.quantity}</b>
                  </p>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "finance" && (
          <div className="grid gap-5 xl:grid-cols-2">
            <section className={card}>
              <div className="mb-4 flex items-center gap-2">
                <Wallet size={18} className="text-emerald-700" />
                <h2 className="font-bold">Bills and receivables</h2>
              </div>
              <div className="max-h-96 space-y-3 overflow-auto">
                {data.bills
                  .filter((bill) => Number(bill.outstanding) > 0)
                  .map((bill) => (
                    <article key={bill.id} className="rounded-xl border border-slate-100 p-3">
                      <div className="mb-2 flex justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold">
                            {bill.farmer_name} · {bill.booking_no}
                          </p>
                          <p className="text-xs text-slate-400">
                            {bill.equipment_name} · {bill.village}
                          </p>
                        </div>
                        <b className="text-rose-700">{money(bill.outstanding)}</b>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            const values = Object.fromEntries(new FormData(event.currentTarget));
                            send(
                              "/api/payments",
                              "POST",
                              { ...values, bookingId: bill.id },
                              "Payment recorded.",
                            );
                          }}
                          className="flex min-w-0 flex-1 gap-2">
                          <input
                            name="amount"
                            type="number"
                            min="1"
                            max={bill.outstanding}
                            step="1"
                            placeholder="Receipt ₹"
                            required
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          <select name="method" className="rounded-lg border border-slate-200 px-2 text-sm">
                            <option value="cash">Cash</option>
                            <option value="upi">UPI</option>
                          </select>
                          <button className="rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white">
                            Collect
                          </button>
                        </form>
                        <button
                          onClick={() =>
                            send(
                              "/api/finance",
                              "POST",
                              { action: "remind", bookingId: bill.id },
                              "Hindi reminder saved in the farmer inbox.",
                            )
                          }
                          className="rounded-lg border border-slate-200 px-3 text-xs font-semibold">
                          Reminder
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
              {!data.bills.some((bill) => Number(bill.outstanding) > 0) && (
                <p className="py-8 text-center text-sm text-slate-400">No outstanding bills.</p>
              )}
            </section>
            <div className="space-y-5">
              <section className={card}>
                <h2 className="mb-4 font-bold">Running cost or loan EMI</h2>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    send(
                      "/api/finance",
                      "POST",
                      { ...Object.fromEntries(new FormData(event.currentTarget)), action: "expense" },
                      "Expense saved.",
                    );
                    event.currentTarget.reset();
                  }}
                  className="grid gap-3 sm:grid-cols-2">
                  <select name="equipmentId" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="">Whole business</option>
                    {data.equipment.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <select name="category" className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option>Repair</option>
                    <option>Loan EMI</option>
                    <option>Parts</option>
                    <option>Transport</option>
                    <option>Other</option>
                  </select>
                  <input
                    name="amount"
                    type="number"
                    min="0"
                    placeholder="Amount ₹"
                    required
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    name="note"
                    placeholder="Receipt / note"
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-2">
                    Save cost
                  </button>
                </form>
              </section>
              <section className={card}>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-bold">Operator hours and subsidy</h2>
                  <WorkerCreateForm onSaved={refresh} />
                </div>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    send(
                      "/api/finance",
                      "POST",
                      {
                        ...Object.fromEntries(new FormData(event.currentTarget)),
                        action: "operator-payment",
                      },
                      "Operator payment recorded.",
                    );
                    event.currentTarget.reset();
                  }}
                  className="grid gap-2 sm:grid-cols-3">
                  <select
                    name="workerId"
                    required
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="">Operator</option>
                    {data.finance.workers.map((item) => (
                      <option key={item.worker_id} value={item.worker_id}>
                        {item.worker_name} · due {money(Number(item.earned) - Number(item.paid_amount))}
                      </option>
                    ))}
                  </select>
                  <input
                    name="amount"
                    type="number"
                    min="1"
                    placeholder="Pay ₹"
                    required
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    name="note"
                    placeholder="Hours / period"
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-3">
                    Record operator pay
                  </button>
                </form>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    send(
                      "/api/finance",
                      "POST",
                      { ...Object.fromEntries(new FormData(event.currentTarget)), action: "subsidy" },
                      "40% subsidy claim added.",
                    );
                    event.currentTarget.reset();
                  }}
                  className="mt-5 grid gap-2 sm:grid-cols-3">
                  <input
                    name="title"
                    placeholder="Equipment subsidy claim"
                    required
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    name="purchaseAmount"
                    type="number"
                    min="1"
                    placeholder="Purchase ₹"
                    required
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    name="percent"
                    type="number"
                    min="0"
                    max="100"
                    defaultValue="40"
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 sm:col-span-3">
                    Track subsidy
                  </button>
                </form>
                <div className="mt-4 space-y-2">
                  {data.finance.subsidies.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
                      <span>
                        {item.title} · {money(item.claim_amount)}
                      </span>
                      <select
                        value={item.status}
                        onChange={(event) =>
                          send(
                            "/api/finance",
                            "POST",
                            { action: "subsidy-status", id: item.id, status: event.target.value },
                            "Claim status updated.",
                          )
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                        <option>draft</option>
                        <option>submitted</option>
                        <option>approved</option>
                        <option>received</option>
                        <option>rejected</option>
                      </select>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function ToolReturn({
  job,
  send,
}: {
  job: any;
  send: (url: string, method: string, payload: Record<string, unknown>, done?: string) => Promise<void>;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send(
          "/api/jobs",
          "PATCH",
          { ...Object.fromEntries(new FormData(event.currentTarget)), jobId: job.id, action: "return-tool" },
          "Return condition, late fee and deposit settlement saved.",
        );
      }}
      className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
      <input
        name="condition"
        placeholder="Return condition"
        required
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <input
        name="damageFee"
        type="number"
        min="0"
        placeholder="Damage to deduct from deposit ₹"
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <input
        name="lateRate"
        type="number"
        min="0"
        placeholder="Late fee per day ₹"
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <button className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
        Record tool return
      </button>
    </form>
  );
}
