"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CalendarDays, CheckCircle2, IndianRupee, Tractor, TrendingUp, Users } from "lucide-react";

const money = value => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const panel = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

function Metric({ icon: Icon, title, value, note, tint }) {
  return <article className={`${panel} flex min-h-36 flex-col justify-between`}><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{title}</span><span className={`grid h-10 w-10 place-items-center rounded-xl ${tint}`}><Icon size={19}/></span></div><div><strong className="text-2xl font-bold tracking-tight text-slate-900">{value}</strong><p className="mt-1 text-xs text-slate-400">{note}</p></div></article>;
}

export function ReportDashboard() {
  const [period, setPeriod] = useState("season");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`/api/reports?period=${period}`).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load reports.");
      if (live) setData(result);
    }).catch(reason => live && setError(reason.message));
    return () => { live = false; };
  }, [period]);

  if (error) return <div className="mx-auto max-w-7xl p-8"><div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800">{error}</div></div>;
  const summary = data?.summary ?? {};
  const maxMonth = Math.max(1, ...(data?.months ?? []).map(item => Number(item.revenue)));
  return <main className="min-h-screen bg-[#f6f8f4] px-4 py-7 sm:px-7 lg:px-10"><div className="mx-auto max-w-7xl">
    <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">Dharti · Management</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Operations overview</h1><p className="mt-1 text-sm text-slate-500">Bookings, fleet health and collections in one place.</p></div><div className="flex flex-wrap items-center gap-3"><label className="text-xs font-semibold text-slate-500">REPORTING PERIOD<select value={period} onChange={event => setPeriod(event.target.value)} className="ml-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"><option value="today">Today</option><option value="week">This week</option><option value="season">This season</option></select></label><a href="/api/reports/export" className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">Download CSV</a></div></header>
    {!data ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className={`${panel} h-36 animate-pulse bg-slate-50`}/>)}</div> : <>
      <section className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Metric icon={IndianRupee} title="Revenue collected" value={money(summary.revenue)} note="Cash and UPI receipts" tint="bg-emerald-50 text-emerald-700"/>
        <Metric icon={TrendingUp} title="Outstanding dues" value={money(summary.outstanding)} note="Balance across open bills" tint="bg-amber-50 text-amber-700"/>
        <Metric icon={CalendarDays} title="Active bookings" value={summary.active_bookings ?? 0} note="Requests, scheduled and in progress" tint="bg-blue-50 text-blue-700"/>
        <Metric icon={Tractor} title="Available machines" value={`${summary.available_machines ?? 0} / ${summary.machines ?? 0}`} note="Ready for the next field job" tint="bg-violet-50 text-violet-700"/>
        <Metric icon={AlertTriangle} title="Maintenance alerts" value={summary.maintenance_count ?? 0} note="Due by date or engine hours" tint="bg-orange-50 text-orange-700"/>
        <Metric icon={CheckCircle2} title="Jobs completed today" value={summary.completed_today ?? 0} note={`${summary.farmers ?? 0} farmers in the network`} tint="bg-teal-50 text-teal-700"/>
      </section>

      <section className="mb-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]"><article className={panel}><div className="mb-5 flex items-start justify-between"><div><h2 className="font-bold text-slate-900">Revenue and running cost</h2><p className="mt-1 text-xs text-slate-400">Payments received, fuel, repairs and operating expenses</p></div><Activity className="text-emerald-700" size={19}/></div><div className="grid h-52 grid-cols-6 items-end gap-3 border-b border-slate-100 pb-2">{data.months.map((month, i) => <div key={`${month.month_label}-${i}`} className="flex h-full flex-col items-center justify-end gap-2"><div className="flex h-[82%] w-full max-w-12 items-end gap-1"><i className="w-1/2 rounded-t-md bg-emerald-500" style={{ height: `${Math.max(3, Number(month.revenue) / maxMonth * 100)}%` }}/><i className="w-1/2 rounded-t-md bg-orange-300" style={{ height: `${Math.max(2, Number(month.cost) / maxMonth * 100)}%` }}/></div><span className="text-[10px] text-slate-400">{month.month_label}</span></div>)}</div><div className="mt-4 flex gap-5 text-xs text-slate-500"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500"/>Revenue</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-orange-300"/>Running cost</span></div></article>
        <article className={panel}><h2 className="font-bold text-slate-900">Village-wise outstanding</h2><p className="mt-1 text-xs text-slate-400">Open balance and overdue amount</p><div className="mt-4 space-y-3">{data.villages.length ? data.villages.map(row => <div key={row.village} className="flex items-center justify-between gap-3 border-b border-slate-50 pb-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{row.village}</p><p className="text-xs text-slate-400">{row.farmers} farmers</p></div><div className="text-right"><p className="text-sm font-bold text-slate-800">{money(row.outstanding)}</p><p className="text-xs text-rose-500">{money(row.overdue)} overdue</p></div></div>) : <p className="py-8 text-center text-sm text-slate-400">No dues recorded.</p>}</div></article></section>

      <section className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex items-center justify-between p-5"><div><h2 className="font-bold text-slate-900">Revenue, cost and utilization per machine</h2><p className="mt-1 text-xs text-slate-400">Utilization uses booked days over the last 30 days</p></div><Tractor className="text-emerald-700" size={19}/></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Machine</th><th className="px-4 py-3">Village</th><th className="px-4 py-3">Revenue</th><th className="px-4 py-3">Running cost</th><th className="px-4 py-3">Utilization</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{data.machines.map(machine => <tr key={machine.id}><td className="px-5 py-3 font-semibold text-slate-800">{machine.name}<small className="block text-xs font-normal text-slate-400">{machine.category}</small></td><td className="px-4 py-3 text-slate-500">{machine.location || "Depot"}</td><td className="px-4 py-3 font-semibold">{money(machine.revenue)}</td><td className="px-4 py-3 text-orange-600">{money(machine.running_cost)}</td><td className="px-4 py-3"><div className="flex items-center gap-2"><span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100"><i className="block h-full rounded-full bg-emerald-500" style={{ width: `${machine.utilization}%` }}/></span>{machine.utilization}%</div></td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{machine.status}</span></td></tr>)}</tbody></table></div></section>

      <section className="grid gap-5 xl:grid-cols-2"><article className={panel}><div className="mb-3 flex items-center gap-2"><AlertTriangle size={17} className="text-orange-600"/><h2 className="font-bold text-slate-900">Upcoming maintenance</h2></div>{data.alerts.length ? <div className="divide-y divide-slate-100">{data.alerts.map(alert => <div key={alert.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold text-slate-700">{alert.name}</p><p className="text-xs text-slate-400">{alert.summary || "Service check due"}</p></div><span className="text-right text-xs font-semibold text-orange-700">{Number(alert.engine_hours) >= Number(alert.service_due_hours) ? "Hours due" : alert.scheduled_date ? new Date(alert.scheduled_date).toLocaleDateString("en-IN") : "Service due"}</span></div>)}</div> : <p className="py-7 text-sm text-slate-400">Fleet service is up to date.</p>}</article>
        <article className={panel}><div className="mb-3 flex items-center gap-2"><Users size={17} className="text-blue-700"/><h2 className="font-bold text-slate-900">Booking queue</h2></div>{data.queue.length ? <div className="divide-y divide-slate-100">{data.queue.slice(0, 6).map((booking, index) => <div key={booking.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-semibold text-slate-700"><span className="mr-2 text-xs text-emerald-700">#{booking.queue_no || index + 1}</span>{booking.farmer_name || booking.farm_name}</p><p className="text-xs text-slate-400">{booking.equipment_name} · {booking.village} · {booking.start_date}</p></div><span className="rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-700">{booking.status}</span></div>)}</div> : <p className="py-7 text-sm text-slate-400">No requests in the queue.</p>}</article></section>
      <footer className="py-6 text-center text-xs text-slate-400">Dharti Agri Rentals · Hindi message templates are available with each booking. WhatsApp remains unconnected.</footer>
    </>}</div></main>;
}
