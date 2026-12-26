
"use client";

import { useMemo, useState } from "react";
import {
    LayoutDashboard, Users, Tractor, CalendarDays,
    Wallet, Wrench, MapPin, Settings, Search,
    Bell, ChevronDown, ArrowUpRight, ArrowDownRight,
    IndianRupee, Clock, CheckCircle2, AlertTriangle,
    TrendingUp, Menu, X, Download, Filter, Activity,
    ClipboardList, Fuel, MoreHorizontal
} from "lucide-react";

const machines = [
    { name: "Mahindra 575 DI", id: "MCH-001", type: "Tractor", village: "Rampur", revenue: 48500, cost: 12400, utilization: 86, status: "Available" },
    { name: "John Deere 5310", id: "MCH-002", type: "Tractor", village: "Bela", revenue: 42000, cost: 11500, utilization: 78, status: "Working" },
    { name: "Kartar 4000", id: "MCH-003", type: "Harvester", village: "Rampur", revenue: 72000, cost: 28000, utilization: 92, status: "Working" },
    { name: "Sonalika DI 750", id: "MCH-004", type: "Tractor", village: "Madhopur", revenue: 31500, cost: 9800, utilization: 64, status: "Maintenance" },
    { name: "Shaktiman Rotavator", id: "MCH-005", type: "Implement", village: "Bela", revenue: 22500, cost: 5200, utilization: 58, status: "Available" },
];

const villages = [
    { name: "Rampur", farmers: 48, outstanding: 42500, overdue: 12000 },
    { name: "Bela", farmers: 35, outstanding: 31800, overdue: 8500 },
    { name: "Madhopur", farmers: 29, outstanding: 24600, overdue: 6400 },
    { name: "Sultanpur", farmers: 22, outstanding: 18900, overdue: 4200 },
    { name: "Bharatpur", farmers: 18, outstanding: 12600, overdue: 3100 },
];


const revenueData = [
    { month: "Jul", revenue: 42000, cost: 18000 },
    { month: "Aug", revenue: 56000, cost: 22000 },
    { month: "Sep", revenue: 48000, cost: 19000 },
    { month: "Oct", revenue: 76000, cost: 28000 },
    { month: "Nov", revenue: 68000, cost: 26000 },
    { month: "Dec", revenue: 95000, cost: 34000 },
];

const maintenance = [
    { machine: "Sonalika DI 750", id: "MCH-004", task: "Engine oil replacement", date: "Today", priority: "High" },
    { machine: "Mahindra 575 DI", id: "MCH-001", task: "Hydraulic inspection", date: "Tomorrow", priority: "Medium" },
    { machine: "Kartar 4000", id: "MCH-003", task: "Blade servicing", date: "29 Dec", priority: "High" },
];

const jobs = [
    { farmer: "Rahul Singh", village: "Rampur", machine: "Mahindra 575 DI", work: "Field preparation", time: "08:30 AM", status: "Completed" },
    { farmer: "Amit Yadav", village: "Bela", machine: "John Deere 5310", work: "Ploughing", time: "10:15 AM", status: "Completed" },
    { farmer: "Vijay Kumar", village: "Madhopur", machine: "Kartar 4000", work: "Harvesting", time: "11:45 AM", status: "In Progress" },
    { farmer: "Ramesh Patel", village: "Rampur", machine: "Shaktiman Rotavator", work: "Soil preparation", time: "02:00 PM", status: "Scheduled" },
];

const money = (value) => "₹" + Number(value).toLocaleString("en-IN");

function StatCard({ title, value, change, positive, icon: Icon, color, subtitle }) {
    return (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
                    <Icon size={21} />
                </div>
                <span className={`flex items-center text-xs font-semibold gap-1 ${positive ? "text-emerald-600" : "text-rose-600"}`}>
                    {positive ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                    {change}
                </span>
            </div>
            <p className="text-sm text-slate-500 mt-4">{title}</p>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">{value}</h2>
            <p className="text-xs text-slate-400 mt-2">{subtitle}</p>
        </div>
    );
}

function RevenueChart({ data }) {
    const max = Math.max(...data.map(d => d.revenue)) * 1.15;
    const points = (key) => data.map((d, i) => {
        const x = 35 + (i * 530) / (data.length - 1);
        const y = 175 - (d[key] / max) * 150;
        return `${x},${y}`;
    }).join(" ");

    return (
        <div>
            <div className="flex flex-wrap gap-5 mb-5 text-sm">
                <span className="flex items-center gap-2 text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-emerald-600" /> Revenue
                </span>
                <span className="flex items-center gap-2 text-slate-600">
                    <span className="w-3 h-3 rounded-full bg-orange-400" /> Running cost
                </span>
            </div>
            <svg viewBox="0 0 600 220" className="w-full overflow-visible" role="img" aria-label="Revenue and running cost line chart">
                {[25, 75, 125, 175].map(y => (
                    <line key={y} x1="35" y1={y} x2="565" y2={y} stroke="#e2e8f0" strokeDasharray="4 5" />
                ))}
                <polyline points={points("revenue")} fill="none" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={points("cost")} fill="none" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                {data.map((d, i) => {
                    const x = 35 + (i * 530) / (data.length - 1);
                    return (
                        <g key={d.month}>
                            <circle cx={x} cy={175 - (d.revenue / max) * 150} r="4.5" fill="#15803d" stroke="white" strokeWidth="2" />
                            <circle cx={x} cy={175 - (d.cost / max) * 150} r="4" fill="#fb923c" stroke="white" strokeWidth="2" />
                            <text x={x} y="204" textAnchor="middle" fill="#94a3b8" fontSize="12">{d.month}</text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

function UtilizationChart() {
    const values = [
        { label: "Tractors", value: 78, color: "#15803d" },
        { label: "Harvesters", value: 92, color: "#0d9488" },
        { label: "Implements", value: 58, color: "#f59e0b" },
    ];

    return (
        <div className="space-y-6">
            {values.map(item => (
                <div key={item.label}>
                    <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium text-slate-700">{item.label}</span>
                        <span className="font-bold text-slate-900">{item.value}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div style={{ width: `${item.value}%`, background: item.color }} className="h-full rounded-full" />
                    </div>
                </div>
            ))}
            <div className="pt-3 border-t border-slate-100 flex justify-between">
                <span className="text-sm text-slate-500">Overall utilization</span>
                <span className="font-bold text-emerald-700">76%</span>
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    const [period, setPeriod] = useState("This Month");
    const [search, setSearch] = useState("");
    const [activeNav, setActiveNav] = useState("Overview");
    const [mobileOpen, setMobileOpen] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);

    const filteredMachines = useMemo(() =>
        machines.filter(m =>
            `${m.name} ${m.village} ${m.id}`.toLowerCase().includes(search.toLowerCase())
        ), [search]
    );

    const navigation = [
        { label: "Overview", icon: LayoutDashboard },
        { label: "Users & Farmers", icon: Users },
        { label: "Machines", icon: Tractor },
        { label: "Bookings", icon: CalendarDays },
        { label: "Payments & Dues", icon: Wallet },
        { label: "Maintenance", icon: Wrench },
        { label: "Reports", icon: Activity },
    ];

    const sidebar = (
        <>
            <div className="h-20 flex items-center px-6 border-b border-white/10">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
                    <Tractor size={24} className="text-white" />
                </div>
                <div className="ml-3">
                    <h1 className="text-white text-xl font-bold tracking-wide">DHARTI</h1>
                    <p className="text-emerald-200 text-[10px] tracking-widest">ADMIN CONTROL</p>
                </div>
            </div>

            <div className="px-4 py-6">
                <p className="text-[10px] uppercase tracking-widest text-emerald-300/60 font-bold px-3 mb-4">Workspace</p>
                {navigation.map(item => {
                    const Icon = item.icon;
                    return (
                        <button key={item.label} onClick={() => { setActiveNav(item.label); setMobileOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl mb-1 text-sm transition ${activeNav === item.label
                                    ? "bg-emerald-700 text-white shadow-lg"
                                    : "text-emerald-100/70 hover:bg-white/10 hover:text-white"
                                }`}>
                            <Icon size={19} />
                            {item.label}
                            {item.label === "Maintenance" && <span className="ml-auto bg-orange-400 text-white text-[10px] px-2 py-0.5 rounded-full">3</span>}
                        </button>
                    );
                })}
            </div>

            <div className="mt-auto p-4">
                <div className="bg-white/10 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-white text-sm font-semibold">
                        <Settings size={17} /> System status
                    </div>
                    <div className="flex items-center gap-2 text-emerald-300 text-xs mt-3">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        All systems operational
                    </div>
                </div>
                <div className="flex items-center gap-3 px-2 py-5">
                    <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold">A</div>
                    <div>
                        <p className="text-white text-sm font-semibold">Dharti Admin</p>
                        <p className="text-emerald-200/60 text-xs">Super Administrator</p>
                    </div>
                </div>
            </div>
        </>
    );

    return (
        <div className="min-h-screen bg-[#f5f7f6] text-slate-800 flex">
            {/* Desktop sidebar */}
            <aside className="hidden lg:flex w-[260px] bg-[#123b2c] flex-col shrink-0 min-h-screen">
                {sidebar}
            </aside>

            {/* Mobile sidebar */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <aside className="w-[270px] bg-[#123b2c] flex flex-col min-h-screen">
                        <div className="flex justify-end p-3">
                            <button onClick={() => setMobileOpen(false)} className="text-white p-2"><X /></button>
                        </div>
                        {sidebar}
                    </aside>
                    <button onClick={() => setMobileOpen(false)} className="flex-1 bg-black/40" aria-label="Close menu" />
                </div>
            )}

            <main className="flex-1 min-w-0">
                {/* Top navigation */}
                <header className="h-20 bg-white border-b border-slate-200 px-5 lg:px-8 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
                            <Menu size={22} />
                        </button>
                        <div>
                            <p className="text-xs text-slate-400">Dharti / Admin</p>
                            <h2 className="font-bold text-lg text-slate-900">{activeNav}</h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex items-center gap-2 border rounded-lg px-3 py-2 bg-slate-50">
                            <Search size={16} className="text-slate-400" />
                            <input value={search} onChange={e => setSearch(e.target.value)}
                                placeholder="Search machines..." className="bg-transparent outline-none text-sm w-36" />
                        </div>
                        <div className="relative">
                            <button onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50">
                                <Bell size={19} />
                                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
                            </button>
                            {showNotifications && (
                                <div className="absolute right-0 top-12 w-72 bg-white shadow-xl border rounded-xl p-4 z-50">
                                    <p className="font-bold mb-3">Notifications</p>
                                    <p className="text-sm text-slate-600 py-2">3 machines need maintenance attention.</p>
                                    <p className="text-sm text-slate-600 py-2 border-t">Outstanding village dues need review.</p>
                                    <button onClick={() => setShowNotifications(false)} className="text-sm text-emerald-700 mt-2">Close</button>
                                </div>
                            )}
                        </div>
                        <div className="hidden sm:flex items-center gap-2 pl-3 border-l">
                            <div className="w-9 h-9 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center font-bold">A</div>
                            <div>
                                <p className="text-sm font-semibold">Admin</p>
                                <p className="text-xs text-slate-400">Super Admin</p>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="p-5 lg:p-8 max-w-[1600px] mx-auto">
                    {/* Page heading */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Good morning, Admin 👋</h1>
                            <p className="text-sm text-slate-500 mt-1">Here's what's happening across your Dharti operations.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <select value={period} onChange={e => setPeriod(e.target.value)}
                                className="border border-slate-200 bg-white rounded-xl px-4 py-2.5 text-sm outline-none">
                                <option>This Month</option>
                                <option>This Week</option>
                                <option>Last 30 Days</option>
                                <option>This Year</option>
                            </select>
                            <button onClick={() => window.print()}
                                className="flex items-center gap-2 bg-[#17633d] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#124c30]">
                                <Download size={16} /> Export
                            </button>
                        </div>
                    </div>

                    {/* Main stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                        <StatCard title="Total Revenue" value="₹4,82,500" change="+12.8%" positive icon={IndianRupee} color="bg-emerald-100 text-emerald-700" subtitle="Compared to previous period" />
                        <StatCard title="Outstanding Farmer Dues" value="₹1,30,400" change="+5.2%" positive={false} icon={Wallet} color="bg-orange-100 text-orange-700" subtitle="Amount yet to be collected" />
                        <StatCard title="Active Bookings" value="28" change="+8.4%" positive icon={CalendarDays} color="bg-blue-100 text-blue-700" subtitle="Currently scheduled / in progress" />
                        <StatCard title="Available Machines" value="42 / 55" change="+3 machines" positive icon={Tractor} color="bg-violet-100 text-violet-700" subtitle="Fleet currently available" />
                    </div>

                    {/* Operational stats */}
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
                        <StatCard title="Under Maintenance" value="06" change="2 urgent" positive={false} icon={Wrench} color="bg-rose-100 text-rose-700" subtitle="Machines unavailable" />
                        <StatCard title="Today's Completed Jobs" value="18" change="+4 jobs" positive icon={CheckCircle2} color="bg-teal-100 text-teal-700" subtitle="Jobs completed today" />
                        <StatCard title="Machine Utilization" value="76%" change="+6.3%" positive icon={Activity} color="bg-indigo-100 text-indigo-700" subtitle="Average fleet utilization" />
                        <StatCard title="Running Cost" value="₹1,18,600" change="+2.1%" positive={false} icon={Fuel} color="bg-amber-100 text-amber-700" subtitle="Fuel, service and operating costs" />
                    </div>

                    {/* Analytics */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-7">
                        <section className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 lg:p-6">
                            <div className="flex justify-between items-start mb-6">
                                <div>
                                    <h3 className="font-bold text-slate-900">Revenue & Running Cost</h3>
                                    <p className="text-xs text-slate-400 mt-1">Monthly financial performance</p>
                                </div>
                                <button className="text-slate-400 hover:text-slate-700"><MoreHorizontal /></button>
                            </div>
                            <div className="flex flex-wrap gap-6 mb-5">
                                <div><p className="text-xs text-slate-400">Total revenue</p><p className="text-xl font-bold text-emerald-700">₹3,85,000</p></div>
                                <div><p className="text-xs text-slate-400">Running cost</p><p className="text-xl font-bold text-orange-500">₹1,47,000</p></div>
                                <div><p className="text-xs text-slate-400">Operating margin</p><p className="text-xl font-bold text-slate-900">61.8%</p></div>
                            </div>
                            <RevenueChart data={revenueData} />
                        </section>

                        <section className="bg-white rounded-2xl border border-slate-200 p-5 lg:p-6">
                            <h3 className="font-bold text-slate-900">Machine Utilization</h3>
                            <p className="text-xs text-slate-400 mt-1 mb-7">Usage by equipment category</p>
                            <UtilizationChart />
                            <div className="mt-6 bg-emerald-50 rounded-xl p-4">
                                <p className="text-xs text-emerald-700 font-semibold">Fleet performance</p>
                                <p className="text-sm text-emerald-900 mt-1">Harvester utilization is highest. Consider increasing harvester availability.</p>
                            </div>
                        </section>
                    </div>

                    {/* Machine performance */}
                    <section className="bg-white border border-slate-200 rounded-2xl mb-7 overflow-hidden">
                        <div className="p-5 lg:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h3 className="font-bold text-slate-900">Machine-wise Performance</h3>
                                <p className="text-xs text-slate-400 mt-1">Revenue, running costs and utilization per machine</p>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-slate-500"><Filter size={16} /> {filteredMachines.length} machines</div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left min-w-[750px]">
                                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                                    <tr>
                                        <th className="px-6 py-4">Machine</th>
                                        <th className="px-4 py-4">Village</th>
                                        <th className="px-4 py-4">Revenue</th>
                                        <th className="px-4 py-4">Running cost</th>
                                        <th className="px-4 py-4">Net earnings</th>
                                        <th className="px-4 py-4">Utilization</th>
                                        <th className="px-4 py-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredMachines.map(m => (
                                        <tr key={m.id} className="hover:bg-slate-50">
                                            <td className="px-6 py-4">
                                                <p className="font-semibold text-slate-800">{m.name}</p>
                                                <p className="text-xs text-slate-400">{m.id} · {m.type}</p>
                                            </td>
                                            <td className="px-4 py-4 text-slate-600">{m.village}</td>
                                            <td className="px-4 py-4 font-semibold">{money(m.revenue)}</td>
                                            <td className="px-4 py-4 text-orange-600">{money(m.cost)}</td>
                                            <td className="px-4 py-4 font-semibold text-emerald-700">{money(m.revenue - m.cost)}</td>
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                                        <div className="h-full bg-emerald-600" style={{ width: `${m.utilization}%` }} />
                                                    </div>
                                                    <span className="text-xs">{m.utilization}%</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${m.status === "Available" ? "bg-emerald-50 text-emerald-700" :
                                                        m.status === "Working" ? "bg-blue-50 text-blue-700" :
                                                            "bg-rose-50 text-rose-700"
                                                    }`}>{m.status}</span>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredMachines.length === 0 && (
                                        <tr><td colSpan="7" className="text-center p-8 text-slate-400">No machines found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Village dues and maintenance */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-7">
                        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                            <div className="p-5 flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold">Village-wise Outstanding Dues</h3>
                                    <p className="text-xs text-slate-400 mt-1">Farmer payment collection overview</p>
                                </div>
                                <MapPin className="text-emerald-700" />
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm min-w-[430px]">
                                    <thead className="bg-slate-50 text-slate-400 text-xs">
                                        <tr>
                                            <th className="text-left px-5 py-3">Village</th>
                                            <th className="text-right px-3 py-3">Farmers</th>
                                            <th className="text-right px-3 py-3">Outstanding</th>
                                            <th className="text-right px-5 py-3">Overdue</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {villages.map(v => (
                                            <tr key={v.name} className="hover:bg-slate-50">
                                                <td className="px-5 py-4 font-semibold">{v.name}</td>
                                                <td className="px-3 py-4 text-right text-slate-500">{v.farmers}</td>
                                                <td className="px-3 py-4 text-right font-medium">{money(v.outstanding)}</td>
                                                <td className="px-5 py-4 text-right text-rose-600 font-semibold">{money(v.overdue)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-4 border-t flex justify-between text-sm">
                                <span className="text-slate-500">Total outstanding</span>
                                <span className="font-bold text-rose-600">{money(villages.reduce((a, b) => a + b.outstanding, 0))}</span>
                            </div>
                        </section>

                        <section className="bg-white border border-slate-200 rounded-2xl p-5">
                            <div className="flex justify-between items-center mb-5">
                                <div>
                                    <h3 className="font-bold">Upcoming Maintenance</h3>
                                    <p className="text-xs text-slate-400 mt-1">Scheduled service and inspection alerts</p>
                                </div>
                                <Wrench className="text-orange-500" />
                            </div>
                            <div className="space-y-3">
                                {maintenance.map((m, i) => (
                                    <div key={m.id} className="flex gap-3 items-start p-3 rounded-xl bg-slate-50">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.priority === "High" ? "bg-rose-100 text-rose-600" : "bg-orange-100 text-orange-600"}`}>
                                            <Wrench size={19} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap justify-between gap-2">
                                                <p className="text-sm font-semibold">{m.machine}</p>
                                                <span className="text-xs font-semibold text-slate-500">{m.date}</span>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">{m.task} · {m.id}</p>
                                            <span className={`inline-block text-[10px] mt-2 px-2 py-1 rounded-full ${m.priority === "High" ? "bg-rose-100 text-rose-700" : "bg-orange-100 text-orange-700"}`}>{m.priority} priority</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={() => setActiveNav("Maintenance")} className="w-full mt-4 border border-slate-200 rounded-xl py-2.5 text-sm text-emerald-700 font-semibold hover:bg-emerald-50">View maintenance schedule →</button>
                        </section>
                    </div>

                    {/* Today's jobs */}
                    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                        <div className="p-5 flex justify-between items-center">
                            <div>
                                <h3 className="font-bold">Today's Job Activity</h3>
                                <p className="text-xs text-slate-400 mt-1">Live operational overview · 26 December</p>
                            </div>
                            <span className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-full font-semibold">
                                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" /> Operations active
                            </span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm min-w-[650px]">
                                <thead className="bg-slate-50 text-xs text-slate-400">
                                    <tr>
                                        <th className="text-left px-5 py-3">Farmer</th>
                                        <th className="text-left px-4 py-3">Village</th>
                                        <th className="text-left px-4 py-3">Machine</th>
                                        <th className="text-left px-4 py-3">Job</th>
                                        <th className="text-left px-4 py-3">Time</th>
                                        <th className="text-left px-5 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {jobs.map((j, i) => (
                                        <tr key={i} className="hover:bg-slate-50">
                                            <td className="px-5 py-4 font-semibold">{j.farmer}</td>
                                            <td className="px-4 py-4">{j.village}</td>
                                            <td className="px-4 py-4">{j.machine}</td>
                                            <td className="px-4 py-4">{j.work}</td>
                                            <td className="px-4 py-4 text-slate-500">{j.time}</td>
                                            <td className="px-5 py-4">
                                                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${j.status === "Completed" ? "bg-emerald-50 text-emerald-700" :
                                                        j.status === "In Progress" ? "bg-blue-50 text-blue-700" :
                                                            "bg-orange-50 text-orange-700"
                                                    }`}>{j.status}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <footer className="py-7 text-center text-xs text-slate-400">
                        Dharti Agriculture Rental Platform · Admin Command Center · Frontend Preview
                    </footer>
                </div>
            </main>
        </div>
    );
}
