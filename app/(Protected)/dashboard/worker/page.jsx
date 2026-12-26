
"use client";

import { useState } from "react";
import {
  Tractor, LayoutDashboard, CalendarDays, ClipboardList,
  Wallet, MapPin, Clock, CheckCircle2, Play,
  Bell, User, Navigation, Camera, ArrowRight,
  Timer, Sprout, XCircle
} from "lucide-react";

const initialJobs = [
  {
    id: "JOB-201",
    farmer: "Rahul Singh",
    village: "Rampur",
    machine: "Mahindra 575 DI",
    work: "Field Preparation",
    area: 5,
    time: "08:30 AM",
    status: "Assigned",
    instructions: "Prepare the field for wheat cultivation.",
  },
  {
    id: "JOB-202",
    farmer: "Amit Yadav",
    village: "Bela",
    machine: "John Deere 5310",
    work: "Ploughing",
    area: 3,
    time: "01:00 PM",
    status: "Assigned",
    instructions: "Complete ploughing before evening.",
  },
  {
    id: "JOB-203",
    farmer: "Vijay Kumar",
    village: "Madhopur",
    machine: "Kartar Harvester",
    work: "Harvesting",
    area: 4,
    time: "Tomorrow",
    status: "Assigned",
    instructions: "Harvest wheat field.",
  },
];

const money = n => "₹" + n.toLocaleString("en-IN");

export default function WorkerDashboard() {
  const [active, setActive] = useState("Overview");
  const [jobs, setJobs] = useState(initialJobs);
  const [selected, setSelected] = useState(null);
  const [workedArea, setWorkedArea] = useState("");
  const [workedHours, setWorkedHours] = useState("");
  const [completionNote, setCompletionNote] = useState("");

  const nav = [
    ["Overview", LayoutDashboard],
    ["My Jobs", ClipboardList],
    ["Schedule", CalendarDays],
    ["Work History", CheckCircle2],
    ["My Earnings", Wallet],
  ];

  const todayJobs = jobs.filter(j => j.time !== "Tomorrow");
  const completed = jobs.filter(j => j.status === "Completed").length;
  const inProgress = jobs.filter(j => j.status === "In Progress").length;
  const assigned = jobs.filter(j => j.status === "Assigned").length;

  function startJob(id) {
    setJobs(prev => prev.map(j =>
      j.id === id ? { ...j, status: "In Progress" } : j
    ));
    setSelected(null);
  }

  function completeJob(e) {
    e.preventDefault();
    if (!selected) return;

    setJobs(prev => prev.map(j =>
      j.id === selected.id
        ? {
            ...j,
            status: "Completed",
            completedArea: Number(workedArea) || j.area,
            completedHours: Number(workedHours) || 0,
            completionNote,
          }
        : j
    ));

    setSelected(null);
    setWorkedArea("");
    setWorkedHours("");
    setCompletionNote("");
    setActive("Work History");
  }

  return (
    <div className="min-h-screen bg-[#f5f7f6] flex text-slate-800">
      <aside className="hidden lg:flex w-64 bg-[#123b2c] flex-col text-white shrink-0">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-black">DHARTI</h1>
          <p className="text-emerald-200 text-xs mt-1">WORKER PORTAL</p>
        </div>

        <div className="p-4">
          {nav.map(([name, Icon]) => (
            <button key={name} onClick={() => setActive(name)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl mb-1 text-sm ${
                active === name
                  ? "bg-emerald-700 text-white"
                  : "text-emerald-100/70 hover:bg-white/10"
              }`}>
              <Icon size={19}/>{name}
            </button>
          ))}
        </div>

        <div className="mt-auto p-5 text-sm text-emerald-200/70">
          Work safely. Work smart. 🌱
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="h-20 bg-white border-b px-5 lg:px-8 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-400">Dharti / Worker</p>
            <h2 className="font-bold text-lg">{active}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="border rounded-xl p-2.5"><Bell size={19}/></button>
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">S</div>
            <div className="hidden sm:block">
              <p className="font-semibold text-sm">Suresh Kumar</p>
              <p className="text-xs text-slate-400">Tractor Operator</p>
            </div>
          </div>
        </header>

        <div className="max-w-[1350px] mx-auto p-5 lg:p-8">

          {active === "Overview" && (
            <>
              <div className="bg-[#174b35] text-white rounded-2xl p-7 lg:p-9 mb-6">
                <p className="text-emerald-200 text-sm">Worker workspace</p>
                <h1 className="text-2xl lg:text-3xl font-bold mt-2">Good morning, Suresh 👋</h1>
                <p className="text-emerald-100/80 text-sm mt-2">
                  Your daily field operations are ready.
                </p>
                <button onClick={() => setActive("My Jobs")}
                  className="mt-5 bg-white text-emerald-900 rounded-xl px-5 py-3 text-sm font-semibold">
                  View Assigned Jobs <ArrowRight size={16} className="inline ml-1"/>
                </button>
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
                {[
                  { title: "Today's Jobs", value: todayJobs.length, icon: ClipboardList, color: "bg-blue-100 text-blue-700" },
                  { title: "Assigned Jobs", value: assigned, icon: CalendarDays, color: "bg-orange-100 text-orange-700" },
                  { title: "In Progress", value: inProgress, icon: Timer, color: "bg-violet-100 text-violet-700" },
                  { title: "Completed Jobs", value: completed, icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700" },
                ].map(s => (
                  <div key={s.title} className="bg-white rounded-2xl border p-5">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.color}`}>
                      <s.icon size={21}/>
                    </div>
                    <p className="text-sm text-slate-500 mt-4">{s.title}</p>
                    <h2 className="text-2xl font-bold mt-1">{s.value}</h2>
                  </div>
                ))}
              </div>

              <section className="bg-white border rounded-2xl p-5 mb-6">
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <h3 className="font-bold">Today's Work</h3>
                    <p className="text-xs text-slate-400 mt-1">Your assigned field operations</p>
                  </div>
                  <button onClick={() => setActive("My Jobs")} className="text-sm text-emerald-700 font-semibold">View all →</button>
                </div>

                <div className="space-y-4">
                  {todayJobs.map(j => (
                    <div key={j.id} className="border rounded-xl p-4">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-bold">{j.work}</p>
                          <p className="text-xs text-slate-400 mt-1">{j.id} · {j.machine}</p>
                        </div>
                        <span className={`text-xs px-3 py-1 rounded-full h-fit ${
                          j.status === "Completed" ? "bg-emerald-50 text-emerald-700" :
                          j.status === "In Progress" ? "bg-blue-50 text-blue-700" :
                          "bg-orange-50 text-orange-700"
                        }`}>{j.status}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-xs text-slate-500">
                        <p><User size={14} className="inline mr-1"/> {j.farmer}</p>
                        <p><MapPin size={14} className="inline mr-1"/> {j.village}</p>
                        <p><Sprout size={14} className="inline mr-1"/> {j.area} acres</p>
                      </div>
                      {j.status !== "Completed" && (
                        <button onClick={() => {
                          setSelected(j);
                          setWorkedArea(String(j.area));
                        }} className="mt-4 w-full sm:w-auto bg-emerald-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
                          {j.status === "In Progress" ? "Update Job" : "Open Job Details"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white border rounded-2xl p-5">
                <h3 className="font-bold mb-4">My Work Summary</h3>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bg-emerald-50 rounded-xl p-4">
                    <p className="text-xs text-emerald-700">Completed jobs</p>
                    <h2 className="text-2xl font-bold text-emerald-900 mt-2">{completed}</h2>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4">
                    <p className="text-xs text-blue-700">Assigned work</p>
                    <h2 className="text-2xl font-bold text-blue-900 mt-2">{assigned}</h2>
                  </div>
                  <div className="bg-orange-50 rounded-xl p-4">
                    <p className="text-xs text-orange-700">Pending work</p>
                    <h2 className="text-2xl font-bold text-orange-900 mt-2">{assigned + inProgress}</h2>
                  </div>
                </div>
              </section>
            </>
          )}

          {active === "My Jobs" && (
            <>
              <h1 className="text-2xl font-bold">My Assigned Jobs</h1>
              <p className="text-sm text-slate-500 mt-1 mb-6">Open job details and update your work status.</p>

              <div className="space-y-4">
                {jobs.map(j => (
                  <div key={j.id} className="bg-white border rounded-2xl p-5">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-400">{j.id}</p>
                        <h3 className="font-bold text-lg mt-1">{j.work}</h3>
                        <p className="text-sm text-slate-500 mt-1">{j.machine}</p>
                      </div>
                      <span className="text-xs bg-emerald-50 text-emerald-700 rounded-full px-3 py-1 h-fit">{j.status}</span>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4 mt-5 border-t pt-4 text-sm">
                      <div><p className="text-xs text-slate-400">Farmer</p><b>{j.farmer}</b></div>
                      <div><p className="text-xs text-slate-400">Village</p><b>{j.village}</b></div>
                      <div><p className="text-xs text-slate-400">Scheduled time</p><b>{j.time}</b></div>
                    </div>

                    <div className="mt-4 p-3 bg-slate-50 rounded-xl text-sm text-slate-600">{j.instructions}</div>

                    {j.status !== "Completed" && (
                      <button onClick={() => {
                        setSelected(j);
                        setWorkedArea(String(j.area));
                      }} className="mt-4 bg-emerald-800 text-white rounded-xl px-5 py-3 text-sm font-semibold">
                        {j.status === "Assigned" ? "View & Start Job" : "Complete Job"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {active === "Schedule" && (
            <>
              <h1 className="text-2xl font-bold mb-2">My Schedule</h1>
              <p className="text-sm text-slate-500 mb-6">Your upcoming field assignments.</p>
              <div className="bg-white border rounded-2xl p-5">
                {jobs.filter(j => j.status !== "Completed").map(j => (
                  <div key={j.id} className="flex gap-4 py-5 border-b last:border-0">
                    <div className="w-16 h-16 rounded-xl bg-emerald-50 text-emerald-800 flex flex-col justify-center items-center">
                      <CalendarDays size={22}/>
                      <span className="text-xs mt-1">{j.time}</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold">{j.work}</h3>
                      <p className="text-xs text-slate-500 mt-1">{j.farmer} · {j.machine}</p>
                      <p className="text-xs text-slate-400 mt-1">{j.village} · {j.area} acres</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {active === "Work History" && (
            <>
              <h1 className="text-2xl font-bold mb-2">Completed Work</h1>
              <p className="text-sm text-slate-500 mb-6">Your completed agricultural operations.</p>
              <div className="bg-white border rounded-2xl p-5">
                {jobs.filter(j => j.status === "Completed").length === 0 &&
                  <p className="text-sm text-slate-400 py-5">No completed jobs yet.</p>}
                {jobs.filter(j => j.status === "Completed").map(j => (
                  <div key={j.id} className="border-b last:border-0 py-4 flex justify-between gap-3">
                    <div>
                      <p className="font-bold">{j.work}</p>
                      <p className="text-xs text-slate-400 mt-1">{j.id} · {j.farmer} · {j.village}</p>
                      <p className="text-xs text-emerald-700 mt-2">{j.completedArea} acres completed · {j.completedHours || 0} hours</p>
                    </div>
                    <CheckCircle2 className="text-emerald-600 shrink-0"/>
                  </div>
                ))}
              </div>
            </>
          )}

          {active === "My Earnings" && (
            <>
              <h1 className="text-2xl font-bold mb-2">My Earnings</h1>
              <p className="text-sm text-slate-500 mb-6">View your worker compensation.</p>
              <div className="bg-emerald-900 text-white rounded-2xl p-7 mb-5">
                <p className="text-emerald-200 text-sm">Demonstration monthly earnings</p>
                <h2 className="text-3xl font-bold mt-3">₹12,500</h2>
                <p className="text-xs text-emerald-200 mt-2">Illustrative amount, not linked to real payroll.</p>
              </div>
              <div className="bg-white border rounded-2xl p-5">
                <h3 className="font-bold mb-4">Compensation Overview</h3>
                <div className="flex justify-between py-3 border-b text-sm"><span className="text-slate-500">Completed jobs</span><b>{completed}</b></div>
                <div className="flex justify-between py-3 border-b text-sm"><span className="text-slate-500">Assigned jobs</span><b>{assigned}</b></div>
                <div className="flex justify-between py-3 text-sm"><span className="text-slate-500">Payment status</span><b className="text-orange-600">Demo data</b></div>
              </div>
            </>
          )}

          <footer className="text-center py-8 text-xs text-slate-400">Dharti Worker Portal · Frontend Preview</footer>
        </div>
      </main>

      {/* Job detail and completion modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg my-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">Job Details</h3>
              <button onClick={() => setSelected(null)}><XCircle/></button>
            </div>

            <div className="bg-emerald-50 rounded-xl p-4 mt-5">
              <p className="font-bold">{selected.work}</p>
              <p className="text-sm text-slate-600 mt-2">{selected.machine}</p>
              <p className="text-sm text-slate-600 mt-1">{selected.farmer} · {selected.village}</p>
              <p className="text-xs text-slate-500 mt-2">{selected.area} acres · {selected.time}</p>
            </div>

            {selected.status === "Assigned" ? (
              <>
                <p className="text-sm text-slate-500 mt-4">{selected.instructions}</p>
                <button onClick={() => startJob(selected.id)}
                  className="w-full bg-emerald-800 text-white rounded-xl py-3 mt-5 font-semibold">
                  <Play size={17} className="inline mr-2"/> Start Job
                </button>
              </>
            ) : (
              <form onSubmit={completeJob} className="mt-5 space-y-4">
                <div>
                  <label className="text-sm font-medium">Actual area completed (acres)</label>
                  <input type="number" min="0" step="0.1" required value={workedArea}
                    onChange={e => setWorkedArea(e.target.value)}
                    className="border rounded-xl p-3 w-full mt-2"/>
                </div>
                <div>
                  <label className="text-sm font-medium">Machine working hours</label>
                  <input type="number" min="0" step="0.5" required value={workedHours}
                    onChange={e => setWorkedHours(e.target.value)}
                    placeholder="Enter hours"
                    className="border rounded-xl p-3 w-full mt-2"/>
                </div>
                <div>
                  <label className="text-sm font-medium">Completion notes</label>
                  <textarea value={completionNote} onChange={e => setCompletionNote(e.target.value)}
                    placeholder="Any observations or issues?"
                    className="border rounded-xl p-3 w-full mt-2 min-h-20"/>
                </div>
                <button className="w-full bg-emerald-800 text-white rounded-xl py-3 font-semibold">
                  <CheckCircle2 size={17} className="inline mr-2"/> Submit Completion
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
