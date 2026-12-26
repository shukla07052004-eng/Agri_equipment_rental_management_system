
"use client";

import { useState } from "react";
import {
  Tractor, LayoutDashboard, CalendarDays, Wallet,
  Users, Wrench, Settings, Bell, Plus, Search,
  CheckCircle2, XCircle, Clock, IndianRupee,
  TrendingUp, MapPin, Fuel, MoreHorizontal
} from "lucide-react";

const initialMachines = [
  { id: "MCH-001", name: "Mahindra 575 DI", type: "Tractor", village: "Rampur", revenue: 48500, cost: 12400, status: "Available" },
  { id: "MCH-002", name: "John Deere 5310", type: "Tractor", village: "Bela", revenue: 42000, cost: 11500, status: "Working" },
  { id: "MCH-003", name: "Kartar Harvester", type: "Harvester", village: "Rampur", revenue: 72000, cost: 28000, status: "Working" },
  { id: "MCH-004", name: "Sonalika DI 750", type: "Tractor", village: "Madhopur", revenue: 31500, cost: 9800, status: "Maintenance" },
];

const initialRequests = [
  { id: "BK-1024", farmer: "Rahul Singh", village: "Rampur", machine: "Mahindra 575 DI", date: "28 Dec 2026", area: "5 acres", amount: 5000, status: "Pending" },
  { id: "BK-1025", farmer: "Amit Yadav", village: "Bela", machine: "John Deere 5310", date: "29 Dec 2026", area: "3 acres", amount: 3600, status: "Pending" },
  { id: "BK-1026", farmer: "Vijay Kumar", village: "Madhopur", machine: "Kartar Harvester", date: "30 Dec 2026", area: "4 acres", amount: 8000, status: "Pending" },
];

const initialWorkers = [
  { id: 1, name: "Suresh Kumar", role: "Tractor Operator", phone: "98XXXXXX10", jobs: 24, status: "Available" },
  { id: 2, name: "Ramesh Yadav", role: "Harvester Operator", phone: "97XXXXXX20", jobs: 18, status: "On Job" },
  { id: 3, name: "Mohan Singh", role: "Machine Operator", phone: "96XXXXXX30", jobs: 12, status: "Available" },
];

const maintenance = [
  { machine: "Sonalika DI 750", task: "Engine oil replacement", date: "Today", priority: "High" },
  { machine: "Mahindra 575 DI", task: "Hydraulic inspection", date: "Tomorrow", priority: "Medium" },
];

const money = n => "₹" + n.toLocaleString("en-IN");

function Metric({ title, value, icon: Icon, color, note }) {
  return (
    <div className="bg-white rounded-2xl border p-5">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}><Icon size={21}/></div>
      <p className="text-sm text-slate-500 mt-4">{title}</p>
      <h2 className="text-2xl font-bold mt-1">{value}</h2>
      <p className="text-xs text-slate-400 mt-2">{note}</p>
    </div>
  );
}

function Badge({ value }) {
  const color = value === "Approved" || value === "Available" ? "bg-emerald-50 text-emerald-700" :
    value === "Pending" ? "bg-orange-50 text-orange-700" :
    value === "Working" || value === "On Job" ? "bg-blue-50 text-blue-700" :
    "bg-rose-50 text-rose-700";
  return <span className={`text-xs font-semibold px-3 py-1 rounded-full ${color}`}>{value}</span>;
}

export default function OwnerDashboard() {
  const [active, setActive] = useState("Overview");
  const [machines, setMachines] = useState(initialMachines);
  const [requests, setRequests] = useState(initialRequests);
  const [workers, setWorkers] = useState(initialWorkers);
  const [search, setSearch] = useState("");
  const [showMachineForm, setShowMachineForm] = useState(false);
  const [machineName, setMachineName] = useState("");
  const [machineType, setMachineType] = useState("Tractor");
  const [machineVillage, setMachineVillage] = useState("Rampur");
  const [machinePrice, setMachinePrice] = useState("");
  const [machineCost, setMachineCost] = useState("");

  const nav = [
    ["Overview", LayoutDashboard],
    ["My Machines", Tractor],
    ["Booking Requests", CalendarDays],
    ["Workers", Users],
    ["Maintenance", Wrench],
    ["Earnings", Wallet],
  ];

  const totalRevenue = machines.reduce((a, m) => a + m.revenue, 0);
  const totalCost = machines.reduce((a, m) => a + m.cost, 0);
  const available = machines.filter(m => m.status === "Available").length;

  function updateRequest(id, status) {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  }

  function toggleMachine(id) {
    setMachines(prev => prev.map(m => m.id === id ? {
      ...m,
      status: m.status === "Available" ? "Working" : "Available"
    } : m));
  }

  function addMachine(e) {
    e.preventDefault();
    if (!machineName.trim() || !machinePrice) return;
    setMachines(prev => [...prev, {
      id: "MCH-" + String(1 + prev.length).padStart(3, "0"),
      name: machineName,
      type: machineType,
      village: machineVillage,
      revenue: 0,
      cost: Number(machineCost) || 0,
      price: Number(machinePrice),
      status: "Available",
    }]);
    setMachineName("");
    setMachinePrice("");
    setMachineCost("");
    setShowMachineForm(false);
  }

  const filtered = machines.filter(m =>
    `${m.name} ${m.village} ${m.id}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f5f7f6] flex text-slate-800">
      <aside className="hidden lg:flex w-64 bg-[#123b2c] flex-col text-white shrink-0">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-black">DHARTI</h1>
          <p className="text-emerald-200 text-xs mt-1">OWNER PORTAL</p>
        </div>
        <div className="p-4">
          {nav.map(([name, Icon]) => (
            <button key={name} onClick={() => setActive(name)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl mb-1 text-sm ${active === name ? "bg-emerald-700" : "text-emerald-100/70 hover:bg-white/10"}`}>
              <Icon size={19}/>{name}
              {name === "Booking Requests" && requests.filter(r => r.status === "Pending").length > 0 &&
                <span className="ml-auto text-[10px] bg-orange-400 text-white rounded-full px-2 py-1">{requests.filter(r => r.status === "Pending").length}</span>}
            </button>
          ))}
        </div>
        <div className="mt-auto p-5 text-emerald-200/70 text-sm">Manage your fleet 🚜</div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="h-20 bg-white border-b px-5 lg:px-8 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Dharti / Equipment Owner</p>
            <h2 className="font-bold text-lg">{active}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="border rounded-xl p-2.5"><Bell size={19}/></button>
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">M</div>
            <div className="hidden sm:block"><p className="font-semibold text-sm">Mahesh Yadav</p><p className="text-xs text-slate-400">Equipment Owner</p></div>
          </div>
        </header>

        <div className="max-w-[1450px] mx-auto p-5 lg:p-8">
          {active === "Overview" && (
            <>
              <div className="bg-[#174b35] text-white rounded-2xl p-7 mb-6">
                <p className="text-emerald-200 text-sm">Owner workspace</p>
                <h1 className="text-2xl lg:text-3xl font-bold mt-2">Welcome back, Mahesh 👋</h1>
                <p className="text-sm text-emerald-100/80 mt-2">Your machinery business performance at a glance.</p>
                <button onClick={() => { setActive("My Machines"); setShowMachineForm(true); }} className="bg-white text-emerald-900 rounded-xl px-5 py-3 mt-5 text-sm font-semibold"><Plus size={16} className="inline mr-1"/> Add Equipment</button>
              </div>

              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                <Metric title="Total Revenue" value={money(totalRevenue)} icon={IndianRupee} color="bg-emerald-100 text-emerald-700" note="Total fleet revenue"/>
                <Metric title="Running Costs" value={money(totalCost)} icon={Fuel} color="bg-orange-100 text-orange-700" note="Operating expenditure"/>
                <Metric title="My Machines" value={machines.length} icon={Tractor} color="bg-blue-100 text-blue-700" note="Registered fleet"/>
                <Metric title="Available Machines" value={available} icon={CheckCircle2} color="bg-violet-100 text-violet-700" note="Ready for booking"/>
              </div>

              <div className="grid xl:grid-cols-3 gap-5 mb-6">
                <section className="xl:col-span-2 bg-white border rounded-2xl p-5">
                  <div className="flex justify-between items-center mb-5">
                    <div><h3 className="font-bold">Recent Booking Requests</h3><p className="text-xs text-slate-400 mt-1">Requests from farmers</p></div>
                    <button onClick={() => setActive("Booking Requests")} className="text-sm text-emerald-700 font-semibold">View all →</button>
                  </div>
                  <div className="space-y-4">
                    {requests.slice(0, 3).map(r => (
                      <div key={r.id} className="border-b last:border-0 pb-4 last:pb-0">
                        <div className="flex flex-wrap justify-between gap-2">
                          <div><p className="font-semibold text-sm">{r.farmer}</p><p className="text-xs text-slate-400 mt-1">{r.machine} · {r.village}</p></div>
                          <Badge value={r.status}/>
                        </div>
                        <div className="flex justify-between mt-3 text-xs text-slate-500"><span>{r.date} · {r.area}</span><b className="text-slate-800">{money(r.amount)}</b></div>
                        {r.status === "Pending" && <div className="flex gap-2 mt-3"><button onClick={() => updateRequest(r.id, "Approved")} className="bg-emerald-700 text-white rounded-lg px-4 py-2 text-xs">Accept</button><button onClick={() => updateRequest(r.id, "Rejected")} className="border border-rose-200 text-rose-600 rounded-lg px-4 py-2 text-xs">Reject</button></div>}
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border rounded-2xl p-5">
                  <h3 className="font-bold">Business Summary</h3>
                  <p className="text-xs text-slate-400 mt-1">Financial snapshot</p>
                  <div className="mt-6"><p className="text-sm text-slate-500">Estimated net earnings</p><h2 className="text-3xl font-bold text-emerald-700 mt-2">{money(totalRevenue - totalCost)}</h2></div>
                  <div className="h-2 bg-slate-100 rounded-full mt-5 overflow-hidden"><div className="h-full bg-emerald-600 rounded-full" style={{ width: totalRevenue ? `${Math.max(0, (totalRevenue-totalCost)/totalRevenue*100)}%` : "0%" }}/></div>
                  <p className="text-xs text-slate-400 mt-2">Revenue less recorded running costs</p>
                  <button onClick={() => setActive("Earnings")} className="mt-5 w-full border rounded-xl py-3 text-sm font-semibold text-emerald-700">View Earnings</button>
                </section>
              </div>

              <section className="bg-white border rounded-2xl p-5">
                <h3 className="font-bold mb-4">Maintenance Alerts</h3>
                {maintenance.map(m => (
                  <div key={m.machine} className="flex items-center justify-between gap-3 border-b last:border-0 py-3">
                    <div><p className="font-semibold text-sm">{m.machine}</p><p className="text-xs text-slate-400 mt-1">{m.task} · {m.date}</p></div>
                    <span className={`text-xs rounded-full px-3 py-1 ${m.priority === "High" ? "bg-rose-50 text-rose-700" : "bg-orange-50 text-orange-700"}`}>{m.priority}</span>
                  </div>
                ))}
              </section>
            </>
          )}

          {active === "My Machines" && (
            <>
              <div className="flex flex-wrap justify-between gap-3 items-center mb-6">
                <div><h1 className="text-2xl font-bold">My Equipment</h1><p className="text-sm text-slate-500 mt-1">Manage your registered machinery.</p></div>
                <button onClick={() => setShowMachineForm(!showMachineForm)} className="bg-emerald-800 text-white rounded-xl px-4 py-3 text-sm"><Plus size={16} className="inline mr-1"/> Add Machine</button>
              </div>

              {showMachineForm && (
                <form onSubmit={addMachine} className="bg-white border rounded-2xl p-5 mb-5 grid sm:grid-cols-2 gap-3">
                  <input required value={machineName} onChange={e => setMachineName(e.target.value)} placeholder="Machine name / model" className="border rounded-xl p-3 text-sm"/>
                  <select value={machineType} onChange={e => setMachineType(e.target.value)} className="border rounded-xl p-3 text-sm"><option>Tractor</option><option>Harvester</option><option>Implement</option><option>Other</option></select>
                  <input required type="number" min="1" value={machinePrice} onChange={e => setMachinePrice(e.target.value)} placeholder="Rental rate (₹)" className="border rounded-xl p-3 text-sm"/>
                  <input type="number" min="0" value={machineCost} onChange={e => setMachineCost(e.target.value)} placeholder="Initial running cost (₹)" className="border rounded-xl p-3 text-sm"/>
                  <select value={machineVillage} onChange={e => setMachineVillage(e.target.value)} className="border rounded-xl p-3 text-sm"><option>Rampur</option><option>Bela</option><option>Madhopur</option></select>
                  <button className="bg-emerald-700 text-white rounded-xl p-3 text-sm font-semibold">Save Equipment</button>
                </form>
              )}

              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {machines.map(m => (
                  <div key={m.id} className="bg-white border rounded-2xl p-5">
                    <div className="h-28 bg-emerald-50 rounded-xl flex items-center justify-center"><Tractor size={58} className="text-emerald-700"/></div>
                    <div className="flex justify-between mt-4"><span className="text-xs text-slate-400">{m.id}</span><Badge value={m.status}/></div>
                    <h3 className="font-bold mt-2">{m.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{m.type} · <MapPin size={12} className="inline"/> {m.village}</p>
                    <div className="grid grid-cols-2 mt-5 border-t pt-4">
                      <div><p className="text-xs text-slate-400">Revenue</p><p className="font-bold">{money(m.revenue)}</p></div>
                      <div><p className="text-xs text-slate-400">Running cost</p><p className="font-bold text-orange-600">{money(m.cost)}</p></div>
                    </div>
                    {m.status !== "Maintenance" && <button onClick={() => toggleMachine(m.id)} className="w-full border rounded-xl py-2.5 mt-4 text-sm text-emerald-700 font-semibold">{m.status === "Available" ? "Mark as Working" : "Mark as Available"}</button>}
                  </div>
                ))}
              </div>
            </>
          )}

          {active === "Booking Requests" && (
            <>
              <h1 className="text-2xl font-bold mb-2">Booking Requests</h1>
              <p className="text-sm text-slate-500 mb-6">Review and respond to farmer requests.</p>
              <div className="space-y-4">
                {requests.map(r => (
                  <div key={r.id} className="bg-white border rounded-2xl p-5">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div><p className="font-bold">{r.farmer}</p><p className="text-xs text-slate-400 mt-1">{r.id} · {r.village}</p></div>
                      <Badge value={r.status}/>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3 mt-5 text-sm">
                      <div><p className="text-xs text-slate-400">Equipment</p><b>{r.machine}</b></div>
                      <div><p className="text-xs text-slate-400">Date / Area</p><b>{r.date} · {r.area}</b></div>
                      <div><p className="text-xs text-slate-400">Estimated amount</p><b>{money(r.amount)}</b></div>
                    </div>
                    {r.status === "Pending" && <div className="flex gap-2 mt-5"><button onClick={() => updateRequest(r.id, "Approved")} className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm">Accept Request</button><button onClick={() => updateRequest(r.id, "Rejected")} className="border border-rose-200 text-rose-600 px-5 py-2.5 rounded-xl text-sm">Reject</button></div>}
                  </div>
                ))}
              </div>
            </>
          )}

          {active === "Workers" && (
            <>
              <h1 className="text-2xl font-bold mb-2">My Workers</h1>
              <p className="text-sm text-slate-500 mb-6">Monitor operators and staff assigned to your machinery.</p>
              <div className="bg-white border rounded-2xl overflow-x-auto">
                <table className="w-full min-w-[600px] text-sm">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="text-left p-4">Worker</th><th className="text-left p-4">Contact</th><th className="text-left p-4">Completed jobs</th><th className="text-left p-4">Status</th><th className="text-left p-4">Assign</th></tr></thead>
                  <tbody className="divide-y">{workers.map(w => <tr key={w.id}><td className="p-4"><b>{w.name}</b><p className="text-xs text-slate-400">{w.role}</p></td><td className="p-4">{w.phone}</td><td className="p-4">{w.jobs}</td><td className="p-4"><Badge value={w.status}/></td><td className="p-4"><button onClick={() => setWorkers(prev => prev.map(x => x.id === w.id ? {...x, status: x.status === "Available" ? "On Job" : "Available"} : x))} className="text-emerald-700 font-semibold">Change status</button></td></tr>)}</tbody>
                </table>
              </div>
            </>
          )}

          {active === "Maintenance" && (
            <>
              <h1 className="text-2xl font-bold mb-2">Maintenance Schedule</h1>
              <p className="text-sm text-slate-500 mb-6">Upcoming machine servicing.</p>
              <div className="space-y-3">{maintenance.map(m => <div key={m.machine} className="bg-white border rounded-2xl p-5 flex justify-between items-center gap-3"><div><p className="font-bold">{m.machine}</p><p className="text-sm text-slate-500 mt-1">{m.task} · {m.date}</p></div><span className={`text-xs rounded-full px-3 py-1 ${m.priority === "High" ? "bg-rose-50 text-rose-700" : "bg-orange-50 text-orange-700"}`}>{m.priority} priority</span></div>)}</div>
            </>
          )}

          {active === "Earnings" && (
            <>
              <h1 className="text-2xl font-bold mb-2">Earnings & Expenses</h1>
              <p className="text-sm text-slate-500 mb-6">Your machinery business financial overview.</p>
              <div className="grid sm:grid-cols-3 gap-4 mb-5">
                <Metric title="Total Revenue" value={money(totalRevenue)} icon={TrendingUp} color="bg-emerald-100 text-emerald-700" note="All registered machines"/>
                <Metric title="Running Costs" value={money(totalCost)} icon={Fuel} color="bg-orange-100 text-orange-700" note="Recorded operating costs"/>
                <Metric title="Net Earnings" value={money(totalRevenue-totalCost)} icon={Wallet} color="bg-blue-100 text-blue-700" note="Revenue minus running costs"/>
              </div>
              <div className="bg-white border rounded-2xl p-5">
                <h3 className="font-bold mb-4">Machine earnings</h3>
                {machines.map(m => <div key={m.id} className="py-4 border-b last:border-0 flex justify-between gap-3"><div><p className="font-semibold text-sm">{m.name}</p><p className="text-xs text-slate-400">{m.id}</p></div><div className="text-right"><p className="font-bold text-emerald-700">{money(m.revenue-m.cost)}</p><p className="text-xs text-slate-400">Net earnings</p></div></div>)}
              </div>
            </>
          )}

          <footer className="text-center py-8 text-xs text-slate-400">Dharti Equipment Owner Portal · Frontend Preview</footer>
        </div>
      </main>
    </div>
  );
}
