"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell, Check, ClipboardList, Plus, Wallet } from "lucide-react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

export function FarmerPortal({ name }) {
  const [data, setData] = useState({ bookings: [], jobs: [], bills: [], notices: [] });
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const urls = ["/api/bookings", "/api/jobs", "/api/payments", "/api/notifications"];
    const [bookings, jobs, bills, notices] = await Promise.all(
      urls.map((url) =>
        fetch(url).then(async (r) => {
          const value = await r.json();
          if (!r.ok) throw new Error(value.error || "Could not load account.");
          return value;
        }),
      ),
    );
    setData({ bookings, jobs, bills, notices });
  }, []);
  useEffect(() => {
    void Promise.resolve()
      .then(load)
      .catch((reason) => setError(reason.message));
  }, [load]);
  async function confirm(id) {
    const response = await fetch("/api/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", jobId: id }),
    });
    const result = await response.json();
    if (!response.ok) setError(result.error);
    else await load();
  }
  const due = data.bills.reduce((sum, item) => sum + Number(item.outstanding || 0), 0);
  return (
    <main className="min-h-screen bg-[#f6f8f4] px-4 py-7 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">
              Dharti · Farmer account
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Namaste, {name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Your saved fields, equipment requests and clear bills.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/fields"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold">
              My fields
            </Link>
            <Link
              href="/bookings"
              className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">
              <Plus size={16} /> Request a machine
            </Link>
          </div>
        </header>
        {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <section className="mb-5 grid gap-4 sm:grid-cols-3">
          <article className={card}>
            <p className="text-sm text-slate-500">Outstanding dues</p>
            <strong className="mt-2 block text-2xl text-slate-900">{money(due)}</strong>
            <small className="text-slate-400">Receipts are recorded for cash or UPI.</small>
          </article>
          <article className={card}>
            <p className="text-sm text-slate-500">Bookings</p>
            <strong className="mt-2 block text-2xl text-slate-900">{data.bookings.length}</strong>
            <small className="text-slate-400">Your requests and confirmed dates.</small>
          </article>
          <article className={card}>
            <p className="text-sm text-slate-500">Jobs to confirm</p>
            <strong className="mt-2 block text-2xl text-slate-900">
              {data.jobs.filter((job) => job.status === "completed" && !job.farmer_confirmed).length}
            </strong>
            <small className="text-slate-400">Check operator hours and acres.</small>
          </article>
        </section>
        <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <section className={card}>
            <div className="mb-3 flex items-center gap-2">
              <ClipboardList size={18} className="text-emerald-700" />
              <h2 className="font-bold">My job records</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {data.jobs.length ? (
                data.jobs.map((job) => (
                  <article key={job.id} className="py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {job.equipment_name} · {job.booking_no}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {job.area_acres || "—"} acres · meter {job.start_meter ?? "—"} to{" "}
                          {job.end_meter ?? "—"} · operator {job.worker_name || "Dharti crew"}
                        </p>
                        {job.photo_url && (
                          <a
                            href={job.photo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-xs font-semibold text-emerald-700">
                            View field photo
                          </a>
                        )}
                      </div>
                      {job.status === "completed" && !job.farmer_confirmed ? (
                        <button
                          onClick={() => confirm(job.id)}
                          className="flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">
                          <Check size={14} /> Confirm job
                        </button>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                          {job.farmer_confirmed ? "Confirmed" : job.status}
                        </span>
                      )}
                    </div>
                  </article>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-slate-400">
                  Completed work and operator readings will appear here.
                </p>
              )}
            </div>
          </section>
          <div className="space-y-5">
            <section className={card}>
              <div className="mb-3 flex items-center gap-2">
                <Wallet size={18} className="text-amber-700" />
                <h2 className="font-bold">Bills and receipts</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {data.bills.length ? (
                  data.bills.slice(0, 8).map((bill) => (
                    <div key={bill.id} className="flex justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-semibold">{bill.invoice_no || bill.booking_no}</p>
                        <p className="text-xs text-slate-500">
                          {bill.equipment_name} · {bill.quantity} {bill.rate_unit} × {money(bill.unit_rate)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          paid {money(bill.paid)} · deposit refund {money(bill.deposit_refund)} · GST ₹0
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{money(bill.total_amount)}</p>
                        <p className="text-xs text-rose-600">Due {money(bill.outstanding)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-5 text-sm text-slate-400">Your bills will show here.</p>
                )}
              </div>
            </section>
            <section className={card}>
              <div className="mb-3 flex items-center gap-2">
                <Bell size={18} className="text-blue-700" />
                <h2 className="font-bold">Account updates</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {data.notices.length ? (
                  data.notices.slice(0, 8).map((item) => (
                    <div key={item.id} className="py-3">
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{item.message}</p>
                    </div>
                  ))
                ) : (
                  <p className="py-5 text-sm text-slate-400">No new updates.</p>
                )}
              </div>
            </section>
          </div>
        </div>
        <p className="mt-5 text-xs text-slate-400">
          Fields are saved in acres so you only enter farm size once. Hindi reminders stay in your account;
          WhatsApp is not connected.
        </p>
      </div>
    </main>
  );
}
