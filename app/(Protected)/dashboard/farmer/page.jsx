
"use client";

import { useState } from "react";
import {
  Sprout, Tractor, CalendarDays, Wallet, MapPin,
  Search, Plus, Clock, CheckCircle2, AlertCircle,
  LayoutDashboard, FileText, Settings, Bell,
  ArrowUpRight, ChevronRight, X
} from "lucide-react";

const equipmentData = [
  { id: 1, name: "Mahindra 575 DI", type: "Tractor", price: 1000, unit: "hour", village: "Rampur", available: true, emoji: "🚜" },
  { id: 2, name: "John Deere 5310", type: "Tractor", price: 1200, unit: "hour", village: "Bela", available: true, emoji: "🚜" },
  { id: 3, name: "Kartar Harvester", type: "Harvester", price: 2000, unit: "acre", village: "Rampur", available: true, emoji: "🌾" },
  { id: 4, name: "Seed Drill", type: "Implement", price: 900, unit: "acre", village: "Madhopur", available: true, emoji: "🌱" },
];

const initialBookings = [
  { id: "BK-1024", machine: "Mahindra 575 DI", date: "28 Dec 2026", field: "North Field", amount: 5000, status: "Approved" },
  { id: "BK-1021", machine: "Kartar Harvester", date: "30 Dec 2026", field: "South Field", amount: 10000, status: "Pending" },
  { id: "BK-1018", machine: "Seed Drill", date: "20 Dec 2026", field: "North Field", amount: 4500, status: "Completed" },
];

const initialFields = [
  { id: 1, name: "North Field", area: "5 acres", crop: "Wheat", village: "Rampur" },
  { id: 2, name: "South Field", area: "3 acres", crop: "Mustard", village: "Rampur" },
];

const money = n => "₹" + n.toLocaleString("en-IN");

function Stat({ title, value, icon: Icon, color, note }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={21} />
      </div>
      <p className="text-sm text-slate-500 mt-4">{title}</p>
      <h2 className="text-2xl font-bold text-slate-900 mt-1">{value}</h2>
      <p className="text-xs text-slate-400 mt-2">{note}</p>
    </div>
  );
}

function Status({ value }) {
  const colors = {
    Approved: "bg-emerald-50 text-emerald-700",
    Pending: "bg-orange-50 text-orange-700",
    Completed: "bg-blue-50 text-blue-700",
    Rejected: "bg-rose-50 text-rose-700",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[value] || "bg-slate-100 text-slate-600"}`}>
      {value}
    </span>
  );
}

export default function FarmerDashboard() {
  const [active, setActive] = useState("Overview");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [bookings, setBookings] = useState(initialBookings);
  const [fields, setFields] = useState(initialFields);
  const [selected, setSelected] = useState(null);
  const [showFieldForm, setShowFieldForm] = useState(false);
  const [fieldName, setFieldName] = useState("");
  const [fieldArea, setFieldArea] = useState("");
  const [fieldCrop, setFieldCrop] = useState("Wheat");

  const nav = [
    ["Overview", LayoutDashboard],
    ["Browse Equipment", Tractor],
    ["My Fields", Sprout],
    ["My Bookings", CalendarDays],
    ["Payments", Wallet],
    ["Invoices", FileText],
  ];

  const filtered = equipmentData.filter(m =>
    (category === "All" || m.type === category) &&
    `${m.name} ${m.village}`.toLowerCase().includes(search.toLowerCase())
  );

  function requestBooking(machine) {
    setBookings(prev => [
      {
        id: "BK-" + (1025 + prev.length),
        machine: machine.name,
        date: "Date to be confirmed",
        field: "Select field with owner",
        amount: machine.price,
        status: "Pending",
      },
      ...prev,
    ]);
    setSelected(null);
    setActive("My Bookings");
  }

  function addField(e) {
    e.preventDefault();
    if (!fieldName.trim() || !fieldArea) return;
    setFields(prev => [...prev, {
      id: Date.now(),
      name: fieldName,
      area: fieldArea + " acres",
      crop: fieldCrop,
      village: "Rampur",
    }]);
    setFieldName("");
    setFieldArea("");
    setShowFieldForm(false);
  }

  return (
    <div className="min-h-screen bg-[#f5f7f6] flex text-slate-800">
      <aside className="hidden lg:flex w-64 bg-[#123b2c] text-white flex-col shrink-0">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-black">DHARTI</h1>
          <p className="text-emerald-200 text-xs mt-1">FARMER PORTAL</p>
        </div>
        <div className="p-4">
          {nav.map(([name, Icon]) => (
            <button key={name} onClick={() => setActive(name)}
              className={`w-full flex gap-3 items-center p-3 rounded-xl mb-1 text-sm ${active === name ? "bg-emerald-700 text-white" : "text-emerald-100/70 hover:bg-white/10"}`}>
              <Icon size={19} /> {name}
            </button>
          ))}
        </div>
        <div className="mt-auto p-5 text-sm text-emerald-200/70">Growing together 🌱</div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="h-20 bg-white border-b px-5 lg:px-8 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-400">Dharti / Farmer</p>
            <h2 className="font-bold text-lg">{active}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2.5 border rounded-xl"><Bell size={19}/></button>
            <div className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center font-bold">R</div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold">Rahul Singh</p>
              <p className="text-xs text-slate-400">Rampur, UP</p>
            </div>
          </div>
        </header>

        <div className="p-5 lg:p-8 max-w-[1450px] mx-auto">
          {active === "Overview" && (
            <>
              <div className="bg-[#174b35] rounded-2xl p-7 lg:p-9 text-white mb-6">
                <p className="text-emerald-200 text-sm">Welcome back, Rahul 👋</p>
                <h1 className="text-2xl lg:text-3xl font-bold mt-2">Ready for a productive farming day?</h1>
                <p className="text-emerald-100/80 text-sm mt-2">Manage your fields, book machinery and track your work.</p>
                <button onClick={() => setActive("Browse Equipment")} className="mt-5 bg-white text-emerald-900 font-semibold text-sm px-5 py-3 rounded-xl hover:bg-emerald-50">
                  Browse Equipment <ArrowUpRight size={16} className="inline ml-1"/>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
                <Stat title="Total Bookings" value={bookings.length} icon={CalendarDays} color="bg-blue-100 text-blue-700" note="All rental requests"/>
                <Stat title="Upcoming Jobs" value={bookings.filter(b => b.status === "Approved").length} icon={Clock} color="bg-emerald-100 text-emerald-700" note="Approved bookings"/>
                <Stat title="Outstanding Dues" value="₹8,500" icon={Wallet} color="bg-orange-100 text-orange-700" note="Payment pending"/>
                <Stat title="My Fields" value={fields.length} icon={Sprout} color="bg-violet-100 text-violet-700" note="Registered farm plots"/>
              </div>

              <div className="grid xl:grid-cols-3 gap-5 mb-6">
                <section className="xl:col-span-2 bg-white rounded-2xl border p-5">
                  <div className="flex justify-between mb-5">
                    <div>
                      <h3 className="font-bold">Recent Bookings</h3>
                      <p className="text-xs text-slate-400 mt-1">Your latest machinery requests</p>
                    </div>
                    <button onClick={() => setActive("My Bookings")} className="text-emerald-700 text-sm font-semibold">View all →</button>
                  </div>
                  <div className="space-y-4">
                    {bookings.slice(0, 4).map(b => (
                      <div key={b.id} className="flex flex-wrap justify-between items-center gap-3 border-b last:border-0 pb-4 last:pb-0">
                        <div>
                          <p className="font-semibold text-sm">{b.machine}</p>
                          <p className="text-xs text-slate-400 mt-1">{b.id} · {b.date}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold">{money(b.amount)}</span>
                          <Status value={b.status}/>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="bg-white rounded-2xl border p-5">
                  <h3 className="font-bold">Payment Summary</h3>
                  <p className="text-xs text-slate-400 mt-1">Your rental account</p>
                  <div className="mt-6">
                    <p className="text-sm text-slate-500">Outstanding amount</p>
                    <h2 className="text-3xl font-bold text-orange-600 mt-2">₹8,500</h2>
                  </div>
                  <div className="bg-orange-50 rounded-xl p-3 mt-5 text-sm text-orange-800">
                    <AlertCircle size={17} className="inline mr-2"/> Payment due for previous rentals.
                  </div>
                  <button onClick={() => setActive("Payments")} className="w-full mt-4 bg-[#174b35] text-white py-3 rounded-xl text-sm font-semibold">View Payments</button>
                </section>
              </div>

              <section className="bg-white border rounded-2xl p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold">My Agricultural Fields</h3>
                  <button onClick={() => setActive("My Fields")} className="text-sm text-emerald-700 font-semibold">Manage fields →</button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {fields.map(f => (
                    <div key={f.id} className="border rounded-xl p-4 flex gap-3">
                      <div className="w-11 h-11 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center"><Sprout/></div>
                      <div>
                        <p className="font-semibold">{f.name}</p>
                        <p className="text-xs text-slate-500 mt-1">{f.area} · {f.crop} · {f.village}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {active === "Browse Equipment" && (
            <>
              <h1 className="text-2xl font-bold">Find Your Machinery</h1>
              <p className="text-sm text-slate-500 mt-1 mb-6">Discover equipment available near your village.</p>
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="flex items-center gap-2 bg-white border rounded-xl px-4 flex-1">
                  <Search size={18} className="text-slate-400"/>
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tractor, harvester..." className="py-3 outline-none w-full text-sm"/>
                </div>
                <select value={category} onChange={e => setCategory(e.target.value)} className="bg-white border rounded-xl px-4 py-3 text-sm">
                  <option>All</option><option>Tractor</option><option>Harvester</option><option>Implement</option>
                </select>
              </div>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.map(m => (
                  <div key={m.id} className="bg-white border rounded-2xl p-5 hover:shadow-md">
                    <div className="h-36 rounded-xl bg-emerald-50 flex items-center justify-center text-7xl">{m.emoji}</div>
                    <div className="flex justify-between mt-4">
                      <span className="text-xs bg-emerald-50 text-emerald-700 rounded-full px-3 py-1">{m.type}</span>
                      <span className="text-xs text-emerald-700 font-semibold">Available</span>
                    </div>
                    <h3 className="font-bold text-lg mt-3">{m.name}</h3>
                    <p className="text-xs text-slate-400 mt-1"><MapPin size={13} className="inline"/> {m.village}</p>
                    <p className="text-xl font-bold mt-4">{money(m.price)}<span className="text-xs text-slate-400 font-normal"> / {m.unit}</span></p>
                    <button onClick={() => setSelected(m)} className="w-full mt-4 bg-[#174b35] text-white rounded-xl py-3 text-sm font-semibold">Request Booking</button>
                  </div>
                ))}
                {filtered.length === 0 && <p className="text-slate-400">No equipment found.</p>}
              </div>
            </>
          )}

          {active === "My Fields" && (
            <>
              <div className="flex justify-between items-center mb-6">
                <div><h1 className="text-2xl font-bold">My Fields</h1><p className="text-sm text-slate-500 mt-1">Manage your agricultural land.</p></div>
                <button onClick={() => setShowFieldForm(true)} className="bg-[#174b35] text-white rounded-xl px-4 py-3 text-sm"><Plus size={16} className="inline mr-1"/> Add Field</button>
              </div>
              {showFieldForm && (
                <form onSubmit={addField} className="bg-white border rounded-2xl p-5 mb-5 grid sm:grid-cols-2 gap-3">
                  <input required value={fieldName} onChange={e => setFieldName(e.target.value)} placeholder="Field name" className="border rounded-xl p-3 text-sm"/>
                  <input required type="number" min="0.1" value={fieldArea} onChange={e => setFieldArea(e.target.value)} placeholder="Area in acres" className="border rounded-xl p-3 text-sm"/>
                  <select value={fieldCrop} onChange={e => setFieldCrop(e.target.value)} className="border rounded-xl p-3 text-sm"><option>Wheat</option><option>Rice</option><option>Mustard</option><option>Sugarcane</option><option>Other</option></select>
                  <div className="flex gap-2"><button className="bg-emerald-700 text-white rounded-xl px-5">Save Field</button><button type="button" onClick={() => setShowFieldForm(false)} className="border rounded-xl px-4">Cancel</button></div>
                </form>
              )}
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {fields.map(f => (
                  <div key={f.id} className="bg-white border rounded-2xl p-5">
                    <Sprout className="text-emerald-700" size={28}/>
                    <h3 className="font-bold mt-4">{f.name}</h3>
                    <p className="text-sm text-slate-500 mt-2">{f.area} · {f.crop}</p>
                    <p className="text-xs text-slate-400 mt-1">{f.village}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {active === "My Bookings" && (
            <>
              <h1 className="text-2xl font-bold mb-2">My Bookings</h1>
              <p className="text-sm text-slate-500 mb-6">Track your machinery rental requests.</p>
              <div className="bg-white border rounded-2xl overflow-x-auto">
                <table className="w-full min-w-[600px] text-sm">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="text-left p-4">Booking</th><th className="text-left p-4">Machine</th><th className="text-left p-4">Date</th><th className="text-left p-4">Amount</th><th className="text-left p-4">Status</th></tr></thead>
                  <tbody className="divide-y">{bookings.map(b => <tr key={b.id}><td className="p-4 font-semibold">{b.id}</td><td className="p-4">{b.machine}</td><td className="p-4">{b.date}</td><td className="p-4">{money(b.amount)}</td><td className="p-4"><Status value={b.status}/></td></tr>)}</tbody>
                </table>
              </div>
            </>
          )}

          {active === "Payments" && (
            <>
              <h1 className="text-2xl font-bold mb-6">Payments & Dues</h1>
              <div className="bg-orange-50 border border-orange-100 rounded-2xl p-6 mb-5">
                <p className="text-sm text-orange-700">Total outstanding</p>
                <h2 className="text-3xl font-bold text-orange-800 mt-2">₹8,500</h2>
                <p className="text-xs text-orange-700 mt-2">Demonstration balance. Contact the owner/admin for settlement.</p>
              </div>
              <div className="bg-white border rounded-2xl p-5">
                <h3 className="font-bold mb-4">Payment History</h3>
                {bookings.filter(b => b.status === "Completed").map(b => <div key={b.id} className="flex justify-between border-b py-4 last:border-0"><div><p className="font-semibold text-sm">{b.machine}</p><p className="text-xs text-slate-400">{b.id}</p></div><p className="font-bold">{money(b.amount)}</p></div>)}
              </div>
            </>
          )}

          {active === "Invoices" && (
            <>
              <h1 className="text-2xl font-bold mb-2">My Invoices</h1>
              <p className="text-sm text-slate-500 mb-6">Your completed rental bills.</p>
              <div className="bg-white border rounded-2xl p-5">
                {bookings.filter(b => b.status === "Completed").map(b => (
                  <div key={b.id} className="flex flex-wrap justify-between gap-3 py-4 border-b last:border-0">
                    <div><p className="font-semibold">{b.id}</p><p className="text-xs text-slate-400">{b.machine}</p></div>
                    <p className="font-bold">{money(b.amount)}</p>
                    <Status value="Completed"/>
                  </div>
                ))}
              </div>
            </>
          )}

          <footer className="text-center text-xs text-slate-400 py-8">Dharti Farmer Portal · Frontend Preview</footer>
        </div>
      </main>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md">
            <div className="flex justify-between"><h3 className="font-bold text-lg">Request Equipment</h3><button onClick={() => setSelected(null)}><X/></button></div>
            <div className="bg-emerald-50 rounded-xl p-4 mt-5">
              <p className="font-bold">{selected.name}</p>
              <p className="text-sm text-slate-500 mt-1">{money(selected.price)} / {selected.unit}</p>
              <p className="text-xs text-slate-500 mt-2">Location: {selected.village}</p>
            </div>
            <p className="text-sm text-slate-500 mt-4">This creates a demonstration booking request. The actual date and field will be finalized when connected to the booking system.</p>
            <button onClick={() => requestBooking(selected)} className="w-full bg-emerald-800 text-white rounded-xl py-3 mt-5 font-semibold">Confirm Request</button>
          </div>
        </div>
      )}
    </div>
  );
}
