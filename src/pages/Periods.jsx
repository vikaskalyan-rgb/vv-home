import { useState } from "react";

const MONTHS   = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS     = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const SYMPTOMS = ["Cramps","Headache","Bloating","Fatigue","Mood swings","Back pain","Nausea","Spotting"];
const FLOWS    = ["Light","Medium","Heavy"];
const MOODS    = ["😊 Happy","😐 Neutral","😔 Sad","😤 Irritable","😌 Calm","😴 Tired"];

export default function Periods() {
  const now = new Date();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [logs, setLogs]   = useState([]); // [{ date:"2025-04-03", flow, symptoms:[], mood, notes }]
  const [modal, setModal] = useState(null); // date string
  const [form, setForm]   = useState({ flow: "Medium", symptoms: [], mood: "", notes: "" });
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const safeLogs = Array.isArray(logs) ? logs : [];

  const getDaysInMonth = () => new Date(year, month + 1, 0).getDate();
  const getFirstDay    = () => new Date(year, month, 1).getDay();

  const periodDatesSet = new Set(safeLogs.map(l => l.date));

  const openDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    setModal(dateStr);
    const existing = safeLogs.find(l => l.date === dateStr);
    setForm(existing
      ? { flow: existing.flow || "Medium", symptoms: Array.isArray(existing.symptoms) ? existing.symptoms : [], mood: existing.mood || "", notes: existing.notes || "" }
      : { flow: "Medium", symptoms: [], mood: "", notes: "" }
    );
  };

  const saveLog = () => {
    setLogs(prev => {
      const safe = Array.isArray(prev) ? prev : [];
      const existing = safe.findIndex(l => l.date === modal);
      const entry = { date: modal, ...form };
      if (existing >= 0) {
        const updated = [...safe]; updated[existing] = entry; return updated;
      }
      return [...safe, entry];
    });
    setModal(null);
    showToast("Logged! 🌸");
  };

  const removeLog = (date) => {
    setLogs(prev => (Array.isArray(prev) ? prev : []).filter(l => l.date !== date));
  };

  // Stats
  const avgCycle = safeLogs.length > 1
    ? Math.round(safeLogs.slice(1).reduce((acc, log, i) => {
        try {
          const prev = new Date(safeLogs[i].date);
          const curr = new Date(log.date);
          return acc + (curr - prev) / (1000 * 60 * 60 * 24);
        } catch { return acc; }
      }, 0) / (safeLogs.length - 1))
    : 28;

  // Predict next: 28 days from latest log
  let nextPredicted = null;
  if (safeLogs.length > 0) {
    const sorted = [...safeLogs].sort((a,b) => new Date(b.date) - new Date(a.date));
    try {
      const last = new Date(sorted[0].date);
      last.setDate(last.getDate() + 28);
      nextPredicted = last;
    } catch {}
  }

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  const daysInMonth = getDaysInMonth();
  const firstDay    = getFirstDay();

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🌸 <span>Varsha's Health</span></h1>
        <p className="page-subtitle">Period tracking & cycle insights — a private space 💕</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card rose">
          <div className="stat-icon">🔄</div>
          <div className="stat-label">Avg Cycle Length</div>
          <div className="stat-value" style={{ fontSize: "1.6rem" }}>{avgCycle} days</div>
        </div>
        <div className="stat-card gold">
          <div className="stat-icon">📆</div>
          <div className="stat-label">Days Logged</div>
          <div className="stat-value" style={{ fontSize: "1.6rem" }}>{safeLogs.length}</div>
        </div>
        <div className="stat-card sage">
          <div className="stat-icon">🔮</div>
          <div className="stat-label">Next Period (est.)</div>
          <div className="stat-value" style={{ fontSize: "1.1rem" }}>
            {nextPredicted ? nextPredicted.toLocaleDateString("en-IN", { day:"numeric", month:"short" }) : "—"}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom: "1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}>‹ Prev</button>
          <h2 className="font-serif" style={{ fontSize: "1.4rem", fontWeight: 600 }}>{MONTHS[month]} {year}</h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}>Next ›</button>
        </div>

        <div className="flex gap-md" style={{ marginBottom: "1rem", flexWrap: "wrap" }}>
          <div className="flex items-center gap-sm"><span style={{ width:14, height:14, borderRadius:"50%", background:"rgba(232,145,126,0.5)", display:"inline-block" }} /><span className="text-sm text-muted">Period day (tap to log)</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:14, height:14, borderRadius:"50%", background:"rgba(212,168,83,0.3)", display:"inline-block" }} /><span className="text-sm text-muted">Fertile window (est.)</span></div>
        </div>

        <div className="cal-grid">
          {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
          {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} className="cal-day empty" />)}
          {Array(daysInMonth).fill(null).map((_,i) => {
            const day = i + 1;
            const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const isPeriod = periodDatesSet.has(dateStr);
            const isToday  = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
            // Fertile window: ~day 10-16 after latest period start
            const isFertile = !isPeriod && safeLogs.some(l => {
              try {
                const start = new Date(l.date);
                const fs = new Date(start); fs.setDate(start.getDate() + 10);
                const fe = new Date(start); fe.setDate(start.getDate() + 16);
                const curr = new Date(dateStr);
                return curr >= fs && curr <= fe;
              } catch { return false; }
            });
            return (
              <button key={day}
                className={`cal-day ${isPeriod ? "period" : isFertile ? "maid-present" : ""} ${isToday ? "today" : ""}`}
                onClick={() => openDay(day)}
                title={isPeriod ? "Period day — tap to edit" : "Tap to log"}>
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {/* History */}
      {safeLogs.length > 0 && (
        <div className="card mt-lg">
          <div className="card-title">📋 Log History</div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
            {[...safeLogs].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0,8).map((log, i) => (
              <div key={i} className="flex justify-between items-center" style={{ padding:"0.75rem", background:"rgba(232,145,126,0.05)", borderRadius:12 }}>
                <div>
                  <div className="text-sm fw-600">
                    {(() => { try { return new Date(log.date).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }); } catch { return log.date; } })()}
                  </div>
                  {Array.isArray(log.symptoms) && log.symptoms.length > 0 && <div className="text-sm text-muted">{log.symptoms.join(", ")}</div>}
                </div>
                <div className="flex items-center gap-sm">
                  {log.flow && <span className="badge badge-rose">{log.flow}</span>}
                  {log.mood && <span>{log.mood.split(" ")[0]}</span>}
                  <button className="btn btn-icon btn-ghost btn-sm" onClick={() => removeLog(log.date)}>🗑</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <div className="modal-title">
                🌸 {(() => { try { return new Date(modal).toLocaleDateString("en-IN", { day:"numeric", month:"long" }); } catch { return modal; } })()}
              </div>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Flow</label>
              <div className="chip-group">
                {FLOWS.map(f => <button key={f} className={`chip ${form.flow === f ? "selected" : ""}`} onClick={() => setForm(p => ({ ...p, flow: f }))}>{f}</button>)}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Symptoms</label>
              <div className="chip-group">
                {SYMPTOMS.map(s => (
                  <button key={s} className={`chip ${Array.isArray(form.symptoms) && form.symptoms.includes(s) ? "selected" : ""}`}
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
                {MOODS.map(m => <button key={m} className={`chip ${form.mood === m ? "selected" : ""}`} onClick={() => setForm(p => ({ ...p, mood: m }))}>{m}</button>)}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any other notes..." />
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveLog}>Save 🌸</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}