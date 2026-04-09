import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function WalkIcon({ size = 20, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <circle cx="13" cy="4" r="1"/>
      <path d="M7 21l2-4 3 2 2-8"/>
      <path d="M15 21l-2-8-3 2-2-6"/>
      <path d="M7 11l2-6 3 2 3-2 2 5"/>
    </svg>
  );
}

function FireIcon({ size = 16, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
    </svg>
  );
}

function getHeaders() {
  return { "Content-Type": "application/json" };
}

export default function Walk() {
  const now = new Date();
  const [year, setYear]     = useState(now.getFullYear());
  const [month, setMonth]   = useState(now.getMonth());
  const [logs, setLogs]     = useState({}); // { "2026-04-03": { walked: true, duration: 30, notes: "" } }
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(null);
  const [form, setForm]     = useState({ duration: 30, notes: "" });
  const [toast, setToast]   = useState(null);

  
  // Lock body scroll when any modal is open
  useEffect(() => {
    const anyOpen = !!editModal;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [editModal]);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const dateStr     = (day) => `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  const todayKey    = dateStr(now.getDate());
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  // Load logs
  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/walk?month=${month + 1}&year=${year}`, { headers: getHeaders() })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => {
            const key = l.date?.split("T")[0] || l.date;
            if (l.walked) map[key] = { id: l.id, walked: l.walked, duration: l.duration || 30, notes: l.notes || "" };
          });
          setLogs(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month, year]);

  const saveLog = async (key, entry) => {
    try {
      const res = await fetch(`${API_URL}/walk`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ date: key, walked: entry.walked, duration: entry.duration, notes: entry.notes }),
      });
      if (res.ok) {
        const saved = await res.json();
        setLogs(prev => ({ ...prev, [key]: { id: saved.id, walked: saved.walked, duration: saved.duration, notes: saved.notes || "" } }));
      }
    } catch {}
  };

  // Mark today's walk directly from the big button
  const markToday = () => {
    const existing = logs[todayKey];
    if (existing) {
      // Already marked — open edit modal
      setForm({ duration: existing.duration || 30, notes: existing.notes || "" });
      setEditModal(todayKey);
    } else {
      // Mark as walked with default 30 min
      const entry = { walked: true, duration: 30, notes: "" };
      setLogs(prev => ({ ...prev, [todayKey]: entry }));
      saveLog(todayKey, entry);
      showToast("Great walk today! 🚶‍♂️");
    }
  };

  // Tap on calendar day
  const handleDayTap = (day) => {
    const key = dateStr(day);
    const existing = logs[key];
    if (existing) {
      setForm({ duration: existing.duration || 30, notes: existing.notes || "" });
      setEditModal(key);
    } else {
      const entry = { walked: true, duration: 30, notes: "" };
      setLogs(prev => ({ ...prev, [key]: entry }));
      saveLog(key, entry);
      showToast("Walk logged!");
    }
  };

  const saveEdit = async () => {
    const existing = logs[editModal];
    const entry = { walked: existing?.walked ?? true, duration: Number(form.duration) || 30, notes: form.notes };
    setLogs(prev => ({ ...prev, [editModal]: { ...prev[editModal], ...entry } }));
    await saveLog(editModal, entry);
    setEditModal(null);
    showToast("Updated!");
  };

  const unmarkDay = async (key) => {
    const existing = logs[key];
    if (!existing) return;
    const entry = { ...existing, walked: false };
    setLogs(prev => ({ ...prev, [key]: entry }));
    await saveLog(key, entry);
    setEditModal(null);
    showToast("Unmarked");
  };

  // Stats calculations
  let walkedDays = 0, totalMinutes = 0, currentStreak = 0, longestStreak = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const log = logs[dateStr(d)];
    if (log?.walked) {
      walkedDays++;
      totalMinutes += log.duration || 30;
    }
  }

  // Calculate streak (from today backwards across all logs)
  const calcStreak = () => {
    let streak = 0;
    const d = new Date(now);
    while (true) {
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      if (logs[key]?.walked) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return streak;
  };
  currentStreak = calcStreak();

  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  const todayLog   = logs[todayKey];
  const walkedToday = todayLog?.walked;

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <WalkIcon size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--sage-deep)" }} />
          <em style={{ fontStyle:"italic", color:"var(--sage-deep)" }}>Evening Walks</em>
        </h1>
        <p className="page-subtitle">Your daily stroll together 🌆</p>
      </div>

      {/* Today's card */}
      {isCurrentMonth && (
        <div className="card" style={{ marginBottom:"1.5rem", background:"linear-gradient(135deg,rgba(168,197,181,0.15),rgba(196,181,212,0.1))", border:`2px solid ${walkedToday ? "var(--sage)" : "var(--warm-200)"}`, transition:"all 0.3s" }}>
          <div className="flex justify-between items-center" style={{ flexWrap:"wrap", gap:"1rem" }}>
            <div>
              <div className="card-title" style={{ color: walkedToday ? "var(--sage-deep)" : "var(--text-dark)", marginBottom:"0.25rem" }}>
                <WalkIcon size={17} /> Today — {now.toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long" })}
              </div>
              {walkedToday
                ? <div className="text-sm" style={{ color:"var(--sage-deep)" }}>
                    ✓ Walked {todayLog.duration} min
                    {todayLog.notes && ` · ${todayLog.notes}`}
                  </div>
                : <div className="text-sm text-soft">Not logged yet — go for a walk! 🌿</div>
              }
            </div>
            <button onClick={markToday} style={{
              padding:"0.9rem 1.5rem",
              background: walkedToday ? "var(--sage)" : "linear-gradient(135deg,var(--sage-light),var(--sage))",
              border: "none", borderRadius: 14, cursor: "pointer",
              color: walkedToday ? "white" : "var(--sage-deep)",
              fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:"0.9rem",
              display:"flex", alignItems:"center", gap:"0.5rem",
              transition:"all 0.25s", boxShadow: walkedToday ? "0 4px 12px rgba(107,168,131,0.3)" : "none"
            }}>
              <WalkIcon size={18} style={{ color: walkedToday ? "white" : "var(--sage-deep)" }} />
              {walkedToday ? "Walked ✓" : "Mark Walk Done"}
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.CheckCircle /></div>
          <div className="stat-label">Walks This Month</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{walkedDays}</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-card-icon"><FireIcon /></div>
          <div className="stat-label">Current Streak</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{currentStreak} days</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-card-icon"><Icon.Clock /></div>
          <div className="stat-label">Time This Month</div>
          <div className="stat-value" style={{ fontSize:"1.2rem" }}>
            {totalHours > 0 ? `${totalHours}h ${remMinutes}m` : `${totalMinutes}m`}
          </div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.Calendar /></div>
          <div className="stat-label">Days Remaining</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>
            {isCurrentMonth ? daysInMonth - now.getDate() : 0}
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}>
            <Icon.ChevronLeft size={16} /> Prev
          </button>
          <h2 className="font-serif" style={{ fontSize:"1.4rem", fontWeight:600 }}>
            {MONTHS[month]} {year}
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}>
            Next <Icon.ChevronRight size={16} />
          </button>
        </div>

        <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
          <div className="flex items-center gap-sm">
            <span style={{ width:12,height:12,borderRadius:"50%",background:"var(--sage)",display:"inline-block" }} />
            <span className="text-sm text-soft">Walked</span>
          </div>
          <div className="flex items-center gap-sm">
            <span style={{ width:12,height:12,borderRadius:"50%",background:"var(--warm-100)",border:"1px solid var(--warm-200)",display:"inline-block" }} />
            <span className="text-sm text-soft">Missed</span>
          </div>
          <span className="text-sm text-soft">Tap to mark · Tap again to edit</span>
        </div>

        {loading ? (
          <div style={{ textAlign:"center", padding:"2rem" }}>
            <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--sage)" }} />
          </div>
        ) : (
          <div className="cal-grid">
            {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} className="cal-day empty" />)}
            {Array(daysInMonth).fill(null).map((_,i) => {
              const day      = i + 1;
              const key      = dateStr(day);
              const log      = logs[key];
              const isToday  = isCurrentMonth && day === now.getDate();
              const isFuture = new Date(key) > now;
              const walked   = log?.walked;

              return (
                <button key={day}
                  className={`cal-day ${walked ? "delivered" : ""} ${isToday ? "today" : ""}`}
                  onClick={() => !isFuture && handleDayTap(day)}
                  style={{ cursor: isFuture ? "default" : "pointer", position:"relative", userSelect:"none", opacity: isFuture ? 0.3 : 1 }}>
                  <span>{day}</span>
                  {walked && (
                    <span style={{ position:"absolute", top:1, right:1, fontSize:"0.45rem", opacity:0.7 }}>✏️</span>
                  )}
                  {walked && log.duration && log.duration !== 30 && (
                    <span style={{ position:"absolute", bottom:1, fontSize:"0.45rem", color:"var(--sage-deep)", fontWeight:700 }}>
                      {log.duration}m
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider" />
        <div className="text-sm text-soft" style={{ textAlign:"center" }}>
          {walkedDays} walks · {totalMinutes} total minutes this month
        </div>
      </div>

      {/* Streak / Motivation */}
      <div className="card mt-lg" style={{ background:"linear-gradient(135deg,rgba(168,197,181,0.1),rgba(196,181,212,0.08))", border:"1px solid rgba(168,197,181,0.3)" }}>
        <div className="card-title" style={{ color:"var(--sage-deep)" }}>
          <FireIcon size={17} /> Walk Report
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:"0.6rem" }}>
          {currentStreak >= 7 && (
            <div className="flex items-center gap-sm">
              <Icon.Star size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
              <span className="text-sm">🔥 {currentStreak} day streak! You're on fire!</span>
            </div>
          )}
          {currentStreak >= 3 && currentStreak < 7 && (
            <div className="flex items-center gap-sm">
              <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
              <span className="text-sm">Keep going! {currentStreak} days in a row 💪</span>
            </div>
          )}
          {currentStreak === 0 && walkedDays > 0 && (
            <div className="flex items-center gap-sm">
              <Icon.AlertCircle size={16} style={{ color:"#8a6520", flexShrink:0 }} />
              <span className="text-sm">Streak broken — let's get back out there tonight!</span>
            </div>
          )}
          {walkedDays === 0 && (
            <div className="flex items-center gap-sm">
              <WalkIcon size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
              <span className="text-sm">No walks logged yet this month — start today!</span>
            </div>
          )}
          <div className="flex items-center gap-sm">
            <Icon.Heart size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
            <span className="text-sm">Evening walks together = healthier & happier 💕</span>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <WalkIcon size={16} style={{ marginRight:6, color:"var(--sage-deep)" }} />
                {(() => { try { return new Date(editModal).toLocaleDateString("en-IN", { day:"numeric", month:"long" }); } catch { return editModal; } })()}
              </div>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>

            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <div className="flex gap-sm items-center">
                <button className="btn btn-ghost btn-sm" style={{ fontSize:"1.2rem", padding:"0.3rem 0.8rem" }}
                  onClick={() => setForm(p => ({ ...p, duration: Math.max(5, p.duration - 5) }))}>−</button>
                <span style={{ fontSize:"1.6rem", fontFamily:"'Bodoni Moda',serif", minWidth:48, textAlign:"center", fontWeight:600, color:"var(--sage-deep)" }}>
                  {form.duration}
                </span>
                <button className="btn btn-ghost btn-sm" style={{ fontSize:"1.2rem", padding:"0.3rem 0.8rem" }}
                  onClick={() => setForm(p => ({ ...p, duration: Math.min(120, p.duration + 5) }))}>+</button>
                <span className="text-sm text-soft">min</span>
              </div>
              {/* Quick select */}
              <div className="chip-group mt-sm">
                {[15, 20, 30, 45, 60].map(m => (
                  <button key={m} className={`chip ${form.duration === m ? "selected" : ""}`}
                    onClick={() => setForm(p => ({ ...p, duration: m }))}>
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <input className="form-input" value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                placeholder="e.g. 2 rounds, rainy day..." />
            </div>

            <div className="flex gap-sm" style={{ justifyContent:"space-between", marginTop:"0.5rem" }}>
              <button className="btn btn-danger btn-sm" onClick={() => unmarkDay(editModal)}>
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

      {toast && (
        <div className="toast-container">
          <div className="toast success">
            <WalkIcon size={16} style={{ flexShrink:0 }} /> {toast}
          </div>
        </div>
      )}
    </div>
  );
}