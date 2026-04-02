import { useState } from "react";

const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function Maid() {
  const now = new Date();
  const [year, setYear]         = useState(now.getFullYear());
  const [month, setMonth]       = useState(now.getMonth());
  const [logs, setLogs]         = useState({}); // { "2025-04-03": true/false }
  const [settings, setSettings] = useState({ dailyWage: 150, offDays: [0] }); // 0 = Sunday
  const [settingsModal, setSettingsModal] = useState(false);
  const [toast, setToast]       = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();

  const dateStr = (day) => `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

  const toggleDay = (day) => {
    const key = dateStr(day);
    setLogs(prev => ({ ...prev, [key]: !prev[key] }));
    showToast(logs[dateStr(day)] ? "❌ Marked absent" : "✅ Maid came today!");
  };

  // Monthly stats
  const offDaySet = new Set(Array.isArray(settings.offDays) ? settings.offDays : [0]);
  let present = 0, absent = 0, expected = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(dateStr(d)).getDay();
    if (!offDaySet.has(dow)) expected++;
    if (logs[dateStr(d)] === true)  present++;
    else if (logs[dateStr(d)] === false) absent++;
  }
  const totalSalary = present * Number(settings.dailyWage || 0);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">🧹 <span>Maid Attendance</span></h1>
          <p className="page-subtitle">Track daily attendance & monthly salary</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setSettingsModal(true)}>⚙️ Settings</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-icon">✅</div><div className="stat-label">Present</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{present}</div>
        </div>
        <div className="stat-card rose">
          <div className="stat-icon">❌</div><div className="stat-label">Absent</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{absent}</div>
        </div>
        <div className="stat-card gold">
          <div className="stat-icon">📅</div><div className="stat-label">Expected Days</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{expected}</div>
        </div>
        <div className="stat-card terracotta">
          <div className="stat-icon">💵</div><div className="stat-label">Salary This Month</div>
          <div className="stat-value" style={{ fontSize:"1.4rem" }}>₹{totalSalary}</div>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}>‹ Prev</button>
          <h2 className="font-serif" style={{ fontSize:"1.4rem", fontWeight:600 }}>{MONTHS[month]} {year}</h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}>Next ›</button>
        </div>

        <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
          <div className="flex items-center gap-sm"><span style={{ width:14,height:14,borderRadius:"50%",background:"rgba(212,168,83,0.4)",display:"inline-block" }} /><span className="text-sm text-muted">Present</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:14,height:14,borderRadius:"50%",background:"rgba(232,145,126,0.3)",display:"inline-block" }} /><span className="text-sm text-muted">Absent</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:14,height:14,borderRadius:"50%",background:"#f5f5f5",border:"1px solid #ddd",display:"inline-block" }} /><span className="text-sm text-muted">Not marked</span></div>
        </div>

        <div className="cal-grid">
          {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
          {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} className="cal-day empty" />)}
          {Array(daysInMonth).fill(null).map((_,i) => {
            const day = i + 1;
            const key = dateStr(day);
            const dow = new Date(key).getDay();
            const isOff   = offDaySet.has(dow);
            const status  = logs[key]; // true=present, false=absent, undefined=not marked
            const isToday = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
            const cls = isOff ? "other-month" : status === true ? "maid-present" : status === false ? "not-delivered" : "";
            return (
              <button key={day}
                className={`cal-day ${cls} ${isToday ? "today" : ""}`}
                onClick={() => !isOff && toggleDay(day)}
                style={{ cursor: isOff ? "default" : "pointer" }}
                title={isOff ? "Day off" : status === true ? "Present ✅" : status === false ? "Absent ❌" : "Not marked"}>
                {day}
              </button>
            );
          })}
        </div>

        <div className="divider" />
        <div className="text-sm text-muted" style={{ textAlign:"center" }}>
          ₹{settings.dailyWage}/day · {present} days × ₹{settings.dailyWage} = <strong>₹{totalSalary}</strong>
        </div>
      </div>

      {settingsModal && (
        <div className="modal-overlay" onClick={() => setSettingsModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🧹 Maid Settings</div>
              <button className="modal-close" onClick={() => setSettingsModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Daily Wage (₹)</label>
              <input type="number" className="form-input" value={settings.dailyWage}
                onChange={e => setSettings(s => ({ ...s, dailyWage: parseFloat(e.target.value) || 0 }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Days Off (she doesn't come)</label>
              <div className="chip-group">
                {DAYS.map((d,i) => (
                  <button key={i} className={`chip ${(settings.offDays || []).includes(i) ? "selected" : ""}`}
                    onClick={() => setSettings(s => ({
                      ...s,
                      offDays: (s.offDays || []).includes(i)
                        ? (s.offDays || []).filter(x => x !== i)
                        : [...(s.offDays || []), i]
                    }))}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setSettingsModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { setSettingsModal(false); showToast("Settings saved! ✅"); }}>Save</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}