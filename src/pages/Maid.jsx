import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];


export default function Maid() {
  const now = new Date();
  const [year, setYear]           = useState(now.getFullYear());
  const [month, setMonth]         = useState(now.getMonth());
  const [logs, setLogs]           = useState({});
  const [settings, setSettings]   = useState({ dailyWage: 150, offDays: [0] });
  const [settingsModal, setSettingsModal] = useState(false);
  const [editModal, setEditModal] = useState(null); // { day, key, present }
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/maid/settings`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d) {
          const offDays = typeof d.offDays === "string"
            ? d.offDays.split(",").map(Number).filter(n => !isNaN(n))
            : (Array.isArray(d.offDays) ? d.offDays : [0]);
          setSettings({ dailyWage: d.dailyWage || 150, offDays });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/maid?month=${month + 1}&year=${year}`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => {
            const key = l.date?.split("T")[0] || l.date;
            if (l.present === true || l.present === false) map[key] = l.present;
          });
          setLogs(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month, year]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const dateStr     = (day) => `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

  const saveLog = async (key, present) => {
    try {
      await fetch(`${API_URL}/maid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: key, present }),
      });
    } catch {}
  };

  // First tap on unmarked → mark present
  // Tap on already marked → open edit modal to change present/absent
  const handleDayTap = (day) => {
    const key = dateStr(day);
    const current = logs[key];
    if (current === undefined || current === false) {
      // Not marked or unmarked — mark as present
      setLogs(prev => ({ ...prev, [key]: true }));
      saveLog(key, true);
      showToast("Maid came today!");
    } else {
      // Already marked present — open edit modal
      setEditModal({ day, key, present: current });
    }
  };

  const saveEdit = () => {
    setLogs(prev => ({ ...prev, [editModal.key]: editModal.present }));
    saveLog(editModal.key, editModal.present);
    setEditModal(null);
    showToast("Updated!");
  };

  const saveSettings = async () => {
    const payload = { dailyWage: settings.dailyWage, offDays: settings.offDays.join(",") };
    try {
      await fetch(`${API_URL}/maid/settings`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
    } catch {}
    setSettingsModal(false);
    showToast("Settings saved!");
  };

  const offDaySet = new Set(Array.isArray(settings.offDays) ? settings.offDays : [0]);
  let present = 0, absent = 0, expected = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(dateStr(d)).getDay();
    if (!offDaySet.has(dow)) expected++;
    const val = logs[dateStr(d)];
    if (val === true) present++;
    else if (val === false) absent++;
  }
  const totalSalary = present * Number(settings.dailyWage || 0);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Broom size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Maid Attendance</em>
          </h1>
          <p className="page-subtitle">Tap to mark · Tap again to edit</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setSettingsModal(true)}>
          <Icon.Settings size={14} /> Settings
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.CheckCircle /></div>
          <div className="stat-label">Present</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{present}</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.X /></div>
          <div className="stat-label">Absent</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{absent}</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-card-icon"><Icon.Calendar /></div>
          <div className="stat-label">Expected Days</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{expected}</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.IndianRupee /></div>
          <div className="stat-label">Salary This Month</div>
          <div className="stat-value" style={{ fontSize:"1.4rem" }}>₹{totalSalary}</div>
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
          <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"rgba(212,165,181,0.4)",border:"1px solid var(--mauve)",display:"inline-block" }} /><span className="text-sm text-soft">Present</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"var(--blush-50)",border:"1px solid var(--blush-200)",display:"inline-block" }} /><span className="text-sm text-soft">Absent</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"var(--warm-100)",border:"1px solid var(--warm-200)",display:"inline-block" }} /><span className="text-sm text-soft">Day Off</span></div>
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
              const key = dateStr(day);
              const dow = new Date(key).getDay();
              const isOff   = offDaySet.has(dow);
              const val     = logs[key];
              const isToday = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
              const cls = isOff ? "other-month"
                : val === true  ? "maid-present"
                : val === false ? "not-delivered"
                : "";
              return (
                <button key={day}
                  className={`cal-day ${cls} ${isToday ? "today" : ""}`}
                  onClick={() => !isOff && handleDayTap(day)}
                  style={{ cursor: isOff ? "default" : "pointer", position:"relative", userSelect:"none" }}
                  title={isOff ? "Day off" : val === true ? "Present — tap to edit" : val === false ? "Absent — tap to edit" : "Tap to mark"}>
                  {day}
                  {/* Pencil hint on marked days */}
                  {val !== undefined && !isOff && (
                    <span style={{ position:"absolute", top:1, right:1, fontSize:"0.45rem", opacity:0.6 }}>✏️</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider" />
        <div className="text-sm text-soft" style={{ textAlign:"center" }}>
          ₹{settings.dailyWage}/day · {present} × ₹{settings.dailyWage} = <strong>₹{totalSalary}</strong>
        </div>
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <Icon.Edit size={16} style={{ marginRight:6, color:"var(--blush-400)" }} />
                Edit — {editModal.day} {MONTHS[month]}
              </div>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Did maid come?</label>
              <div className="flex gap-sm">
                <button
                  className={`chip ${editModal.present === true ? "selected" : ""}`}
                  onClick={() => setEditModal(p => ({ ...p, present: true }))}
                  style={{ flex:1, justifyContent:"center" }}>
                  <Icon.CheckCircle size={14} /> Present
                </button>
                <button
                  className={`chip ${editModal.present === false ? "selected" : ""}`}
                  onClick={() => setEditModal(p => ({ ...p, present: false }))}
                  style={{ flex:1, justifyContent:"center" }}>
                  <Icon.X size={14} /> Absent
                </button>
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"space-between" }}>
              <button className="btn btn-danger btn-sm" onClick={() => {
                setLogs(prev => { const n = {...prev}; delete n[editModal.key]; return n; });
                fetch(`${API_URL}/maid`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ date: editModal.key, present: false }) }).catch(()=>{});
                setEditModal(null);
                showToast("Unmarked");
              }}>
                <Icon.X size={14} /> Unmark
              </button>
              <div className="flex gap-sm">
                <button className="btn btn-ghost" onClick={() => setEditModal(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveEdit}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsModal && (
        <div className="modal-overlay" onClick={() => setSettingsModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Maid Settings</div>
              <button className="modal-close" onClick={() => setSettingsModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Daily Wage (₹)</label>
              <input type="number" className="form-input" value={settings.dailyWage}
                onChange={e => setSettings(s => ({ ...s, dailyWage: parseFloat(e.target.value) || 0 }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Days Off</label>
              <div className="chip-group">
                {DAYS.map((d, i) => (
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
              <button className="btn btn-primary" onClick={saveSettings}>Save</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div></div>}
    </div>
  );
}