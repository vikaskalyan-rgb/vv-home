import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];


function LeafIcon({ size = 20, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}
function SunIcon({ size = 16, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
    </svg>
  );
}
function MoonIcon({ size = 16, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}
function WaterIcon({ size = 20, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
    </svg>
  );
}

export default function Garden() {
  const now = new Date();
  const [year, setYear]     = useState(now.getFullYear());
  const [month, setMonth]   = useState(now.getMonth());
  // logs: { "2026-04-03": { id: 1, morning: true, evening: false } }
  const [logs, setLogs]     = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast]   = useState(null);
  const [editModal, setEditModal] = useState(null); // date key

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  // Load logs for current month
  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/garden?month=${month + 1}&year=${year}`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => {
            const key = l.date?.split("T")[0] || l.date;
            if (l.morning || l.evening) map[key] = { id: l.id, morning: l.morning, evening: l.evening };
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

  const toggle = async (day, slot) => {
    const key     = dateStr(day);
    const current = logs[key] || { morning: false, evening: false };
    const newVal  = !current[slot];
    const updated = { ...current, [slot]: newVal };

    // Optimistic update
    setLogs(prev => ({ ...prev, [key]: updated }));

    try {
      const res = await fetch(`${API_URL}/garden`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: key, morning: updated.morning, evening: updated.evening }),
      });
      if (res.ok) {
        const saved = await res.json();
        setLogs(prev => ({ ...prev, [key]: { id: saved.id, morning: saved.morning, evening: saved.evening } }));
      }
    } catch {
      // keep optimistic update
    }

    showToast(newVal
      ? `${slot === "morning" ? "🌅 Morning" : "🌆 Evening"} watering marked!`
      : `${slot === "morning" ? "Morning" : "Evening"} watering unmarked`
    );
  };

  // Stats — only count past days + today
  let totalDays = 0, bothDone = 0, morningOnly = 0, eveningOnly = 0, missed = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const isPast = new Date(dateStr(d)) <= now;
    if (!isPast) continue;
    totalDays++;
    const log = logs[dateStr(d)];
    if (log?.morning && log?.evening)  bothDone++;
    else if (log?.morning)             morningOnly++;
    else if (log?.evening)             eveningOnly++;
    else                               missed++;
  }
  const totalWaterings    = (bothDone * 2) + morningOnly + eveningOnly;
  const expectedWaterings = totalDays * 2;
  const consistencyPct    = expectedWaterings > 0 ? Math.round((totalWaterings / expectedWaterings) * 100) : 0;

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const todayKey = dateStr(now.getDate());
  const todayLog = logs[todayKey] || { morning: false, evening: false };

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <LeafIcon size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--sage-deep)" }} />
          <em style={{ fontStyle:"italic", color:"var(--sage-deep)" }}>Garden Watering</em>
        </h1>
        <p className="page-subtitle">Twice a day keeps the plants happy 🌱</p>
      </div>

      {/* Today's quick action */}
      {isCurrentMonth && (
        <div className="card" style={{ marginBottom:"1.5rem", background:"linear-gradient(135deg,rgba(168,197,181,0.15),rgba(212,228,222,0.2))", border:"1px solid rgba(168,197,181,0.4)" }}>
          <div className="card-title" style={{ color:"var(--sage-deep)" }}>
            <LeafIcon size={17} /> Today — {now.toLocaleDateString("en-IN", { day:"numeric", month:"long" })}
          </div>
          <div className="flex gap-md" style={{ flexWrap:"wrap" }}>
            {/* Morning button */}
            <button onClick={() => toggle(now.getDate(), "morning")} style={{
              flex:1, minWidth:130,
              display:"flex", flexDirection:"column", alignItems:"center", gap:"0.5rem",
              padding:"1.2rem 1rem",
              background: todayLog.morning ? "var(--sage)" : "rgba(255,255,255,0.8)",
              border:`2px solid ${todayLog.morning ? "var(--sage)" : "var(--warm-200)"}`,
              borderRadius:16, cursor:"pointer", transition:"all 0.25s"
            }}>
              <SunIcon size={30} style={{ color: todayLog.morning ? "white" : "var(--sage-deep)" }} />
              <span style={{ fontSize:"0.9rem", fontWeight:600, color: todayLog.morning ? "white" : "var(--text-soft)", fontFamily:"'Nunito',sans-serif" }}>
                Morning
              </span>
              <span style={{ fontSize:"0.75rem", color: todayLog.morning ? "rgba(255,255,255,0.85)" : "var(--text-muted)", fontFamily:"'Nunito',sans-serif" }}>
                {todayLog.morning ? "✓ Done" : "Tap to mark"}
              </span>
            </button>

            {/* Evening button */}
            <button onClick={() => toggle(now.getDate(), "evening")} style={{
              flex:1, minWidth:130,
              display:"flex", flexDirection:"column", alignItems:"center", gap:"0.5rem",
              padding:"1.2rem 1rem",
              background: todayLog.evening ? "var(--sage-deep)" : "rgba(255,255,255,0.8)",
              border:`2px solid ${todayLog.evening ? "var(--sage-deep)" : "var(--warm-200)"}`,
              borderRadius:16, cursor:"pointer", transition:"all 0.25s"
            }}>
              <MoonIcon size={30} style={{ color: todayLog.evening ? "white" : "var(--mauve-deep)" }} />
              <span style={{ fontSize:"0.9rem", fontWeight:600, color: todayLog.evening ? "white" : "var(--text-soft)", fontFamily:"'Nunito',sans-serif" }}>
                Evening
              </span>
              <span style={{ fontSize:"0.75rem", color: todayLog.evening ? "rgba(255,255,255,0.85)" : "var(--text-muted)", fontFamily:"'Nunito',sans-serif" }}>
                {todayLog.evening ? "✓ Done" : "Tap to mark"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.CheckCircle /></div>
          <div className="stat-label">Both Done</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{bothDone} days</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-card-icon"><WaterIcon /></div>
          <div className="stat-label">Total Waterings</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{totalWaterings}</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.AlertCircle /></div>
          <div className="stat-label">Missed Days</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{missed}</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.Target /></div>
          <div className="stat-label">Consistency</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{consistencyPct}%</div>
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

        {/* Legend */}
        <div className="flex gap-md" style={{ marginBottom:"1.25rem", flexWrap:"wrap" }}>
          {[
            ["Both watered", "var(--sage)"],
            ["Morning only", "var(--sage-light)"],
            ["Evening only", "var(--lavender-light)"],
            ["Missed",       "var(--warm-100)"],
          ].map(([label, bg]) => (
            <div key={label} className="flex items-center gap-sm">
              <span style={{ width:12, height:12, borderRadius:3, background:bg, border:"1px solid rgba(0,0,0,0.08)", display:"inline-block" }} />
              <span className="text-sm text-soft">{label}</span>
            </div>
          ))}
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
              const log      = logs[key] || { morning:false, evening:false };
              const isToday  = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
              const isFuture = new Date(key) > now;

              const bg = log.morning && log.evening ? "var(--sage)"
                : log.morning  ? "var(--sage-light)"
                : log.evening  ? "var(--lavender-light)"
                : "transparent";

              const textColor = log.morning && log.evening ? "white"
                : log.morning  ? "var(--sage-deep)"
                : log.evening  ? "var(--mauve-deep)"
                : isFuture     ? "var(--text-muted)"
                : "var(--text-dark)";

              return (
                <div key={day} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                  {/* Day circle */}
                  <div style={{
                    width:"100%", aspectRatio:"1",
                    display:"flex", flexDirection:"column",
                    alignItems:"center", justifyContent:"center",
                    borderRadius:"50%", background:bg, color:textColor,
                    fontSize:"0.78rem", fontWeight:500,
                    boxShadow: isToday ? "0 0 0 2px var(--sage-deep)" : "none",
                    opacity: isFuture ? 0.3 : 1,
                  }}>
                    <span>{day}</span>
                    {/* Two tiny indicator dots */}
                    {!isFuture && (
                      <div style={{ display:"flex", gap:2, marginTop:1 }}>
                        <span style={{ width:4, height:4, borderRadius:"50%", background: log.morning ? (log.morning && log.evening ? "rgba(255,255,255,0.7)" : "var(--sage)") : "var(--warm-200)" }} />
                        <span style={{ width:4, height:4, borderRadius:"50%", background: log.evening ? (log.morning && log.evening ? "rgba(255,255,255,0.7)" : "var(--mauve)") : "var(--warm-200)" }} />
                      </div>
                    )}
                  </div>

                  {/* Sun / Moon tap buttons */}
                  {!isFuture && (
                    <div style={{ display:"flex", gap:2 }}>
                      <button onClick={() => toggle(day, "morning")} title="Morning watering"
                        style={{ width:14, height:14, borderRadius:3, border:"none", cursor:"pointer", background: log.morning ? "var(--sage)" : "var(--warm-100)", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s" }}>
                        <SunIcon size={8} style={{ color: log.morning ? "white" : "var(--text-muted)" }} />
                      </button>
                      <button onClick={() => toggle(day, "evening")} title="Evening watering"
                        style={{ width:14, height:14, borderRadius:3, border:"none", cursor:"pointer", background: log.evening ? "var(--mauve)" : "var(--warm-100)", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s" }}>
                        <MoonIcon size={8} style={{ color: log.evening ? "white" : "var(--text-muted)" }} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="divider" />
        <div className="text-sm text-soft" style={{ textAlign:"center" }}>
          <SunIcon size={13} style={{ verticalAlign:"middle", marginRight:4, color:"var(--sage)" }} />
          Morning &nbsp;·&nbsp;
          <MoonIcon size={13} style={{ verticalAlign:"middle", marginRight:4, color:"var(--mauve)" }} />
          Evening — tap the small buttons under each date
        </div>
      </div>

      {/* Garden Report */}
      {totalDays > 0 && (
        <div className="card mt-lg" style={{ background:"linear-gradient(135deg,rgba(168,197,181,0.1),rgba(196,181,212,0.08))", border:"1px solid rgba(168,197,181,0.3)" }}>
          <div className="card-title" style={{ color:"var(--sage-deep)" }}>
            <LeafIcon size={17} /> Garden Report
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.6rem" }}>
            {consistencyPct === 100 && (
              <div className="flex items-center gap-sm">
                <Icon.Star size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                <span className="text-sm">Perfect! Every plant got watered on time 🌿</span>
              </div>
            )}
            {consistencyPct >= 80 && consistencyPct < 100 && (
              <div className="flex items-center gap-sm">
                <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                <span className="text-sm">Great consistency! Your garden is thriving 🌱</span>
              </div>
            )}
            {consistencyPct >= 50 && consistencyPct < 80 && (
              <div className="flex items-center gap-sm">
                <Icon.AlertCircle size={16} style={{ color:"#8a6520", flexShrink:0 }} />
                <span className="text-sm">Good effort! Try not to miss the evening waterings 🌿</span>
              </div>
            )}
            {consistencyPct < 50 && (
              <div className="flex items-center gap-sm">
                <Icon.AlertCircle size={16} style={{ color:"var(--blush-500)", flexShrink:0 }} />
                <span className="text-sm">Your plants need more attention — let's be consistent! 🌱</span>
              </div>
            )}
            <div className="flex items-center gap-sm">
              <Icon.Heart size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
              <span className="text-sm">A well-watered garden = a happy home 🏡</span>
            </div>
          </div>
        </div>
      )}


      {/* Edit / Unmark Modal */}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <LeafIcon size={16} style={{ marginRight:6, color:"var(--sage-deep)" }} />
                {(() => { try { return new Date(editModal).toLocaleDateString("en-IN", { day:"numeric", month:"long" }); } catch { return editModal; } })()}
              </div>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Watering slots</label>
              <div className="flex gap-sm">
                <button className={`chip ${logs[editModal]?.morning ? "selected" : ""}`}
                  onClick={() => { toggle(parseInt(editModal.split("-")[2]), "morning"); }}>
                  <SunIcon size={13} /> Morning
                </button>
                <button className={`chip ${logs[editModal]?.evening ? "selected" : ""}`}
                  onClick={() => { toggle(parseInt(editModal.split("-")[2]), "evening"); }}>
                  <MoonIcon size={13} /> Evening
                </button>
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"space-between", marginTop:"0.5rem" }}>
              <button className="btn btn-danger btn-sm" onClick={() => unmarkDay(editModal)}>
                <Icon.X size={14} /> Unmark Day
              </button>
              <button className="btn btn-ghost" onClick={() => setEditModal(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast success">
            <LeafIcon size={16} style={{ flexShrink:0 }} /> {toast}
          </div>
        </div>
      )}
    </div>
  );
}