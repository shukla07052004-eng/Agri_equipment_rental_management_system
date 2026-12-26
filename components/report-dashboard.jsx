"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  IndianRupee,
  Tractor,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookingReviewActions } from "@/components/booking-review-actions";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

function Metric({ icon: Icon, title, value, note, tint }) {
  return (
    <article className={`${panel} flex min-h-36 flex-col justify-between`}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{title}</span>
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${tint}`}>
          <Icon size={19} />
        </span>
      </div>
      <div>
        <strong className="text-2xl font-bold tracking-tight text-slate-900">{value}</strong>
        <p className="mt-1 text-xs text-slate-400">{note}</p>
      </div>
    </article>
  );
}

export function ReportDashboard() {
  const [period, setPeriod] = useState("season");
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`/api/reports?period=${period}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load reports.");
        if (live) setData(result);
      })
      .catch((reason) => live && setError(reason.message));
    return () => {
      live = false;
    };
  }, [period, refreshKey]);

  if (error)
    return (
      <div className="mx-auto max-w-7xl p-8">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800">{error}</div>
      </div>
    );
  const summary = data?.summary ?? {};
  return (
    <main className="min-h-screen bg-[#f6f8f4] px-4 py-7 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">
              Dharti · Management
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Operations overview</h1>
            <p className="mt-1 text-sm text-slate-500">
              Bookings, fleet health and collections in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/operations"
              className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">
              Open operations workbench
            </Link>
            <label className="text-xs font-semibold text-slate-500">
              REPORTING PERIOD
              <select
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className="ml-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
                <option value="today">Today</option>
                <option value="week">This week</option>
                <option value="season">This season</option>
              </select>
            </label>
            <a
              href="/api/reports/export"
              className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">
              Download CSV
            </a>
          </div>
        </header>
        <nav aria-label="Admin modules" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {[
            ["Bookings", "Review farmer requests", "/bookings", CalendarDays],
            ["Dispatch & jobs", "Allocate and complete work", "/operations", CheckCircle2],
            ["Farmers", "Directory and field records", "/farmers", Users],
            ["Machines", "Fleet and rental rates", "/equipment", Tractor],
            ["Maintenance", "Service and breakdowns", "/maintenance", Wrench],
            ["Finance", "Bills and collections", "/operations?tab=finance", IndianRupee],
          ].map(([title, note, href, Icon]) => (
            <Link
              key={title}
              href={href}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow">
              <Icon size={18} className="mb-3 text-emerald-700" />
              <strong className="block text-sm text-slate-900">{title}</strong>
              <span className="mt-1 block text-xs leading-5 text-slate-500">{note}</span>
            </Link>
          ))}
        </nav>
        {!data ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`${panel} h-36 animate-pulse bg-slate-50`} />
            ))}
          </div>
        ) : (
          <>
            <section className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                icon={Users}
                title="Registered farmers"
                value={summary.farmers ?? 0}
                note="Farmers in the network"
                tint="bg-blue-50 text-blue-700"
              />
              <Metric
                icon={IndianRupee}
                title="Revenue collected"
                value={money(summary.revenue)}
                note="Cash and UPI receipts"
                tint="bg-emerald-50 text-emerald-700"
              />
              <Metric
                icon={TrendingUp}
                title="Outstanding dues"
                value={money(summary.outstanding)}
                note="Balance across open bills"
                tint="bg-amber-50 text-amber-700"
              />
              <Metric
                icon={CalendarDays}
                title="Pending bookings"
                value={summary.pending_bookings ?? 0}
                note="Waiting for admin review"
                tint="bg-blue-50 text-blue-700"
              />
              <Metric
                icon={Tractor}
                title="Available machines"
                value={`${summary.available_machines ?? 0} / ${summary.machines ?? 0}`}
                note={`${summary.rented_machines ?? 0} working · ${summary.machines ?? 0} total`}
                tint="bg-violet-50 text-violet-700"
              />
              <Metric
                icon={AlertTriangle}
                title="Maintenance alerts"
                value={summary.maintenance_count ?? 0}
                note="Due by date or engine hours"
                tint="bg-orange-50 text-orange-700"
              />
              <Metric
                icon={CheckCircle2}
                title="Active jobs"
                value={summary.active_jobs ?? 0}
                note="Assigned or in progress"
                tint="bg-teal-50 text-teal-700"
              />
              <Metric
                icon={CheckCircle2}
                title="Jobs completed today"
                value={summary.completed_today ?? 0}
                note="Finished and ready to bill"
                tint="bg-teal-50 text-teal-700"
              />
            </section>

            <section className="mb-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
              <article className={panel}>
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900">Revenue and running cost</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Payments received, fuel, repairs and operating expenses
                    </p>
                  </div>
                  <Activity className="text-emerald-700" size={19} />
                </div>
                <div className="h-56 w-full" role="img" aria-label="Monthly revenue and running cost chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.months} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="month_label"
                        tick={{ fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        width={52}
                        tick={{ fontSize: 10 }}
                        tickFormatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value, name) => [money(value), name]}
                        contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0", fontSize: 12 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="cost" name="Running cost" fill="#fdba74" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </article>
              <article className={panel}>
                <h2 className="font-bold text-slate-900">Village-wise outstanding</h2>
                <p className="mt-1 text-xs text-slate-400">Open balance and overdue amount</p>
                <div className="mt-4 space-y-3">
                  {data.villages.length ? (
                    data.villages.map((row) => (
                      <div
                        key={row.village}
                        className="flex items-center justify-between gap-3 border-b border-slate-50 pb-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-700">{row.village}</p>
                          <p className="text-xs text-slate-400">{row.farmers} farmers</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-800">{money(row.outstanding)}</p>
                          <p className="text-xs text-rose-500">{money(row.overdue)} overdue</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-8 text-center text-sm text-slate-400">No dues recorded.</p>
                  )}
                </div>
              </article>
            </section>

            <section className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between p-5">
                <div>
                  <h2 className="font-bold text-slate-900">Revenue, cost and utilization per machine</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Utilization uses booked days over the last 30 days
                  </p>
                </div>
                <Tractor className="text-emerald-700" size={19} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Machine</th>
                      <th className="px-4 py-3">Village</th>
                      <th className="px-4 py-3">Revenue</th>
                      <th className="px-4 py-3">Running cost</th>
                      <th className="px-4 py-3">Utilization</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.machines.map((machine) => (
                      <tr key={machine.id}>
                        <td className="px-5 py-3 font-semibold text-slate-800">
                          {machine.name}
                          <small className="block text-xs font-normal text-slate-400">
                            {machine.category}
                          </small>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{machine.location || "Depot"}</td>
                        <td className="px-4 py-3 font-semibold">{money(machine.revenue)}</td>
                        <td className="px-4 py-3 text-orange-600">{money(machine.running_cost)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                              <i
                                className="block h-full rounded-full bg-emerald-500"
                                style={{ width: `${machine.utilization}%` }}
                              />
                            </span>
                            {machine.utilization}%
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                            {machine.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-5 xl:grid-cols-2">
              <article className={panel}>
                <div className="mb-3 flex items-center gap-2">
                  <AlertTriangle size={17} className="text-orange-600" />
                  <h2 className="font-bold text-slate-900">Upcoming maintenance</h2>
                </div>
                {data.alerts.length ? (
                  <div className="divide-y divide-slate-100">
                    {data.alerts.map((alert) => (
                      <div key={alert.id} className="flex items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-700">{alert.name}</p>
                          <p className="text-xs text-slate-400">{alert.summary || "Service check due"}</p>
                        </div>
                        <span className="text-right text-xs font-semibold text-orange-700">
                          {Number(alert.engine_hours) >= Number(alert.service_due_hours)
                            ? "Hours due"
                            : alert.scheduled_date
                              ? new Date(alert.scheduled_date).toLocaleDateString("en-IN")
                              : "Service due"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-7 text-sm text-slate-400">Fleet service is up to date.</p>
                )}
              </article>
              <article className={panel}>
                <div className="mb-3 flex items-center gap-2">
                  <Users size={17} className="text-blue-700" />
                  <h2 className="font-bold text-slate-900">Booking queue</h2>
                </div>
                {data.queue.length ? (
                  <div className="divide-y divide-slate-100">
                    {data.queue.slice(0, 6).map((booking, index) => (
                      <div
                        key={booking.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            <span className="mr-2 text-xs text-emerald-700">
                              #{booking.queue_no || index + 1}
                            </span>
                            {booking.farmer_name || booking.farm_name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {booking.equipment_name} · {booking.village} · {booking.start_date}
                          </p>
                        </div>
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-700">
                          {booking.status}
                        </span>
                        {booking.status === "pending" ? (
                          <BookingReviewActions
                            bookingId={booking.id}
                            onReviewed={() => setRefreshKey((value) => value + 1)}
                          />
                        ) : booking.status === "confirmed" && !booking.job_id ? (
                          <Link
                            href="/operations"
                            className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                            Allocate machine
                          </Link>
                        ) : booking.job_id ? (
                          <Link
                            href="/operations"
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600">
                            Track job
                          </Link>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-7 text-sm text-slate-400">No requests in the queue.</p>
                )}
                <Link href="/bookings" className="mt-3 inline-block text-xs font-semibold text-emerald-700">
                  Open all bookings →
                </Link>
              </article>
            </section>
            <footer className="py-6 text-center text-xs text-slate-400">
              Dharti Agri Rentals · Hindi message templates are available with each booking. WhatsApp remains
              unconnected.
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
