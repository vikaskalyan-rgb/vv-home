import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS   = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS     = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const SYMPTOMS = ["Cramps","Headache","Bloating","Fatigue","Mood swings","Back pain","Nausea","Spotting"];
const FLOWS    = ["Light","Medium","Heavy"];
const MOODS    = ["😊 Happy","😐 Neutral","😔 Sad","😤 Irritable","😌 Calm","😴 Tired"];

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("vv_token") || ""}`,
  };
}

export default function Periods() {
  const now = new Date();
  const [year, setYear]       = useState(now.getFullYear());
  const [month, setMonth]     = useState(now.getMonth());
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null); // date string
  const [form, setForm]       = useState({ flow:"Medium", symptoms:[], mood:"", notes:"" });
  const [toast, setToast]     = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/periods`, { headers: getHeaders() })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const normalized = data.map(l => ({
            ...l,
            date: l.date?.split("T")[0] || l.date,
            symptoms: typeof l.symptoms === "string"
              ? l.symptoms.split(",").filter(Boolean)
              : (Array.isArray(l.symptoms) ? l.symptoms : []),
          }));
          setLogs(normalized);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const safeLogs = Array.isArray(logs) ? logs : [];
  const periodDatesSet = new Set(safeLogs.map(l => l.date));

  const getDaysInMonth = () => new Date(year, month + 1, 0).getDate();
  const getFirstDay    = () => new Date(year, month, 1).getDay();

  // Tap on any date → open log modal (pre-filled if exists)
  const openDay = (day) => {
    const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    setModal(dateStr);
    const existing = safeLogs.find(l => l.date === dateStr);
    setForm(existing
      ? { flow: existing.flow || "Medium", symptoms: Array.isArray(existing.symptoms) ? existing.symptoms : [], mood: existing.mood || "", notes: existing.notes || "" }
      : { flow:"Medium", symptoms:[], mood:"", notes:"" }
    );
  };

  const saveLog = async () => {
    const payload = { date: modal, flow: form.flow, mood: form.mood, notes: form.notes, symptoms: form.symptoms };
    try {
      const existing = safeLogs.find(l => l.date === modal);
      if (existing) {
        const res = await fetch(`${API_URL}/periods/${existing.id}`, {
          method: "PUT", headers: getHeaders(), body: JSON.stringify(payload),
        });
        const saved = res.ok ? await res.json() : null;
        setLogs(prev => prev.map(l => l.date === modal
          ? { ...l, ...payload, symptoms: form.symptoms, date: modal }
          : l
        ));
      } else {
        const res = await fetch(`${API_URL}/periods`, {
          method: "POST", headers: getHeaders(), body: JSON.stringify(payload),
        });
        const saved = res.ok ? await res.json() : null;
        const newLog = saved
          ? { ...saved, date: saved.date?.split("T")[0] || modal, symptoms: form.symptoms }
          : { ...payload, id: Date.now() };
        setLogs(prev => [...prev, newLog]);
      }
    } catch {
      const existing = safeLogs.find(l => l.date === modal);
      if (existing) {
        setLogs(prev => prev.map(l => l.date === modal ? { ...l, ...payload } : l));
      } else {
        setLogs(prev => [...prev, { ...payload, id: Date.now() }]);
      }
    }
    setModal(null);
    showToast("Logged!");
  };

  const removeLog = async (log) => {
    try {
      await fetch(`${API_URL}/periods/${log.id}`, { method:"DELETE", headers: getHeaders() });
    } catch {}
    setLogs(prev => prev.filter(l => l.date !== log.date));
  };

  const avgCycle = safeLogs.length > 1
    ? (() => {
        const sorted = [...safeLogs].sort((a,b) => new Date(a.date) - new Date(b.date));
        const diffs = sorted.slice(1).map((l,i) => {
          try { return (new Date(l.date) - new Date(sorted[i].date)) / (1000*60*60*24); }
          catch { return 28; }
        });
        return Math.round(diffs.reduce((a,b) => a+b, 0) / diffs.length);
      })()
    : 28;

  let nextPredicted = null;
  if (safeLogs.length > 0) {
    const sorted = [...safeLogs].sort((a,b) => new Date(b.date) - new Date(a.date));
    try {
      const last = new Date(sorted[0].date);
      last.setDate(last.getDate() + avgCycle);
      nextPredicted = last;
    } catch {}
  }

  const daysInMonth = getDaysInMonth();
  const firstDay    = getFirstDay();
  const prevMonth   = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth   = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <Icon.Flower size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
          <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Varsha's Health</em>
        </h1>
        <p className="page-subtitle">Tap any date to log · Tap a logged date to edit 💕</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.Clock /></div>
          <div className="stat-label">Avg Cycle Length</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{avgCycle} days</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.Calendar /></div>
          <div className="stat-label">Days Logged</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{safeLogs.length}</div>
        </div>
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.Star /></div>
          <div className="stat-label">Next Period (est.)</div>
          <div className="stat-value" style={{ fontSize:"1.1rem" }}>
            {nextPredicted
              ? nextPredicted.toLocaleDateString("en-IN", { day:"numeric", month:"short" })
              : "Log more cycles"}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}>
            <Icon.ChevronLeft size={16} /> Prev
          </button>
          <h2 className="font-serif" style={{ fontSize:"1.4rem", fontWeight:600 }}>{MONTHS[month]} {year}</h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}>
            Next <Icon.ChevronRight size={16} />
          </button>
        </div>

        <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
          <div className="flex items-center gap-sm">
            <span style={{ width:12,height:12,borderRadius:"50%",background:"var(--blush-200)",display:"inline-block" }} />
            <span className="text-sm text-soft">Period day</span>
          </div>
          <div className="flex items-center gap-sm">
            <span style={{ width:12,height:12,borderRadius:"50%",background:"rgba(212,168,83,0.3)",display:"inline-block" }} />
            <span className="text-sm text-soft">Fertile window (est.)</span>
          </div>
          <div className="text-sm text-soft">Tap any date to log · Tap logged date to edit</div>
        </div>

        {loading ? (
          <div style={{ textAlign:"center", padding:"2rem" }}>
            <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          </div>
        ) : (
          <div className="cal-grid">
            {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} className="cal-day empty" />)}
            {Array(daysInMonth).fill(null).map((_,i) => {
              const day = i + 1;
              const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
              const isPeriod = periodDatesSet.has(dateStr);
              const isToday  = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
              const isFertile = !isPeriod && safeLogs.some(l => {
                try {
                  const start = new Date(l.date);
                  const fs = new Date(start); fs.setDate(start.getDate() + 10);
                  const fe = new Date(start); fe.setDate(start.getDate() + 16);
                  return new Date(dateStr) >= fs && new Date(dateStr) <= fe;
                } catch { return false; }
              });
              return (
                <button key={day}
                  className={`cal-day ${isPeriod ? "period" : isFertile ? "maid-present" : ""} ${isToday ? "today" : ""}`}
                  onClick={() => openDay(day)}
                  style={{ position:"relative", userSelect:"none" }}
                  title={isPeriod ? "Logged — tap to edit" : "Tap to log"}>
                  {day}
                  {isPeriod && (
                    <span style={{ position:"absolute", top:1, right:1, fontSize:"0.45rem", opacity:0.7 }}>✏️</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* History */}
      {safeLogs.length > 0 && (
        <div className="card mt-lg">
          <div className="card-title"><Icon.Calendar /> Log History</div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
            {[...safeLogs].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 8).map((log, i) => (
              <div key={i} className="flex justify-between items-center"
                style={{ padding:"0.75rem", background:"rgba(236,89,148,0.04)", borderRadius:12, cursor:"pointer" }}
                onClick={() => openDay(parseInt(log.date?.split("-")[2]))}>
                <div>
                  <div className="text-sm fw-600">
                    {(() => { try { return new Date(log.date).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }); } catch { return log.date; } })()}
                  </div>
                  {Array.isArray(log.symptoms) && log.symptoms.length > 0 && (
                    <div className="text-sm text-soft">{log.symptoms.join(", ")}</div>
                  )}
                </div>
                <div className="flex items-center gap-sm">
                  {log.flow && <span className="badge badge-pink">{log.flow}</span>}
                  {log.mood && <span style={{ fontSize:"1.1rem" }}>{log.mood.split(" ")[0]}</span>}
                  <button className="btn btn-icon btn-danger btn-sm" onClick={e => { e.stopPropagation(); removeLog(log); }}>
                    <Icon.Trash size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log/Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:520 }}>
            <div className="modal-header">
              <div className="modal-title">
                <Icon.Flower size={18} style={{ color:"var(--blush-400)", marginRight:6 }} />
                {periodDatesSet.has(modal) ? "Edit — " : "Log — "}
                {(() => { try { return new Date(modal).toLocaleDateString("en-IN", { day:"numeric", month:"long" }); } catch { return modal; } })()}
              </div>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>

            <div className="form-group">
              <label className="form-label">Flow</label>
              <div className="chip-group">
                {FLOWS.map(f => (
                  <button key={f} className={`chip ${form.flow === f ? "selected" : ""}`}
                    onClick={() => setForm(p => ({ ...p, flow: f }))}>{f}</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Symptoms</label>
              <div className="chip-group">
                {SYMPTOMS.map(s => (
                  <button key={s}
                    className={`chip ${Array.isArray(form.symptoms) && form.symptoms.includes(s) ? "selected" : ""}`}
                    onClick={() => setForm(p => ({
                      ...p,
                      symptoms: Array.isArray(p.symptoms)
                        ? p.symptoms.includes(s) ? p.symptoms.filter(x => x !== s) : [...p.symptoms, s]
                        : [s]
                    }))}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Mood</label>
              <div className="chip-group">
                {MOODS.map(m => (
                  <button key={m} className={`chip ${form.mood === m ? "selected" : ""}`}
                    onClick={() => setForm(p => ({ ...p, mood: m }))}>{m}</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                placeholder="Any other notes..." />
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveLog}>
                <Icon.Flower size={14} /> Save
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div>
        </div>
      )}
    </div>
  );
}