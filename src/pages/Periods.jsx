import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS   = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS     = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const SYMPTOMS = ["Cramps","Headache","Bloating","Fatigue","Mood swings","Back pain","Nausea","Spotting"];
const FLOWS    = ["Light","Medium","Heavy"];
const MOODS    = ["😊 Happy","😐 Neutral","😔 Sad","😤 Irritable","😌 Calm","😴 Tired"];

const TABLET_TYPES = {
  postpone: {
    label:   "Postpone Period",
    emoji:   "⏩",
    color:   "var(--mauve)",
    bg:      "rgba(196,181,212,0.12)",
    border:  "rgba(196,181,212,0.4)",
    desc:    "Delay period start date",
    example: "e.g. Primolut-N, Norethisterone",
  },
  induce: {
    label:   "Induce Period",
    emoji:   "⏪",
    color:   "var(--blush-500)",
    bg:      "rgba(236,89,148,0.08)",
    border:  "rgba(236,89,148,0.25)",
    desc:    "Bring period on earlier",
    example: "e.g. Primolut-N (low dose)",
  },
};

function PillIcon({ size = 20, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/>
      <path d="m8.5 8.5 7 7"/>
    </svg>
  );
}

function today() { return new Date().toISOString().split("T")[0]; }
function fmtDate(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }); }
  catch { return d; }
}
function daysBetween(a, b) {
  try { return Math.round((new Date(b) - new Date(a)) / (1000*60*60*24)); }
  catch { return 0; }
}

export default function Periods() {
  const now = new Date();
  const [year, setYear]         = useState(now.getFullYear());
  const [month, setMonth]       = useState(now.getMonth());
  const [logs, setLogs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null);
  const [form, setForm]         = useState({ flow:"Medium", symptoms:[], mood:"", notes:"" });
  const [toast, setToast]       = useState(null);

  // Tablet tracking state
  const [tablets, setTablets]         = useState([]);
  const [tabletModal, setTabletModal] = useState(false);
  const [activeTab, setActiveTab]     = useState("periods"); // "periods" | "tablets"
  const [tabletForm, setTabletForm]   = useState({
    type: "postpone", medicine: "", dosage: "",
    startDate: today(), endDate: "", notes: "", status: "ongoing"
  });

  
  // Lock body scroll when any modal is open
  useEffect(() => {
    const anyOpen = !!modal || !!tabletModal;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [modal, tabletModal]);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  // Load period logs
  useEffect(() => {
    fetch(`${API_URL}/periods`, { headers: { "Content-Type": "application/json" } })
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

  // Load tablet logs
  useEffect(() => {
    fetch(`${API_URL}/health/tablets`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data)) setTablets(data); })
      .catch(() => {});
  }, []);

  const safeLogs    = Array.isArray(logs) ? logs : [];
  const safeTablets = Array.isArray(tablets) ? tablets : [];
  const periodDatesSet = new Set(safeLogs.map(l => l.date));

  // Period calendar logic
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();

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
        await fetch(`${API_URL}/periods/${existing.id}`, { method:"PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
        setLogs(prev => prev.map(l => l.date === modal ? { ...l, ...payload, symptoms: form.symptoms } : l));
      } else {
        const res = await fetch(`${API_URL}/periods`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
        const saved = res.ok ? await res.json() : null;
        setLogs(prev => [...prev, saved ? { ...saved, date: saved.date?.split("T")[0] || modal, symptoms: form.symptoms } : { ...payload, id: Date.now() }]);
      }
    } catch {
      const existing = safeLogs.find(l => l.date === modal);
      if (existing) setLogs(prev => prev.map(l => l.date === modal ? { ...l, ...payload } : l));
      else setLogs(prev => [...prev, { ...payload, id: Date.now() }]);
    }
    setModal(null);
    showToast("Logged!");
  };

  const removeLog = async (log) => {
    try { await fetch(`${API_URL}/periods/${log.id}`, { method:"DELETE", headers:{"Content-Type":"application/json"} }); }
    catch {}
    setLogs(prev => prev.filter(l => l.date !== log.date));
  };

  // Tablet CRUD
  const saveTablet = async () => {
    if (!tabletForm.startDate) return;
    const payload = { ...tabletForm };
    try {
      const res = await fetch(`${API_URL}/health/tablets`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
      const saved = res.ok ? await res.json() : null;
      setTablets(prev => [saved || { ...payload, id: Date.now() }, ...prev]);
    } catch {
      setTablets(prev => [{ ...payload, id: Date.now() }, ...prev]);
    }
    setTabletModal(false);
    setTabletForm({ type:"postpone", medicine:"", dosage:"", startDate:today(), endDate:"", notes:"", status:"ongoing" });
    showToast("Tablet course logged! 💊");
  };

  const deleteTablet = async (id) => {
    try { await fetch(`${API_URL}/health/tablets/${id}`, { method:"DELETE", headers:{"Content-Type":"application/json"} }); }
    catch {}
    setTablets(prev => prev.filter(t => t.id !== id));
    showToast("Removed");
  };

  const markTabletDone = async (t) => {
    const updated = { ...t, status:"completed" };
    try { await fetch(`${API_URL}/health/tablets/${t.id}`, { method:"PUT", headers:{"Content-Type":"application/json"}, body: JSON.stringify(updated) }); }
    catch {}
    setTablets(prev => prev.map(x => x.id === t.id ? updated : x));
    showToast("Marked complete!");
  };

  // Cycle stats
  const avgCycle = safeLogs.length > 1 ? (() => {
    const sorted = [...safeLogs].sort((a,b) => new Date(a.date) - new Date(b.date));
    const diffs  = sorted.slice(1).map((l,i) => { try { return (new Date(l.date) - new Date(sorted[i].date)) / (1000*60*60*24); } catch { return 28; } });
    return Math.round(diffs.reduce((a,b) => a+b, 0) / diffs.length);
  })() : 28;

  let nextPredicted = null;
  if (safeLogs.length > 0) {
    const sorted = [...safeLogs].sort((a,b) => new Date(b.date) - new Date(a.date));
    try { const last = new Date(sorted[0].date); last.setDate(last.getDate() + avgCycle); nextPredicted = last; } catch {}
  }

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  const ongoingTablets = safeTablets.filter(t => t.status === "ongoing");
  const pastTablets    = safeTablets.filter(t => t.status === "completed");

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Flower size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Varsha's Health</em>
          </h1>
          <p className="page-subtitle">Period tracking & medication log 💕</p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-sm mb-lg" style={{ background:"var(--warm-50)", padding:"0.35rem", borderRadius:14, width:"fit-content" }}>
        <button onClick={() => setActiveTab("periods")} style={{
          padding:"0.55rem 1.2rem", borderRadius:10, border:"none", cursor:"pointer",
          fontFamily:"'Nunito',sans-serif", fontWeight:600, fontSize:"0.88rem",
          background: activeTab === "periods" ? "white" : "transparent",
          color: activeTab === "periods" ? "var(--blush-500)" : "var(--text-soft)",
          boxShadow: activeTab === "periods" ? "0 2px 8px rgba(196,31,96,0.1)" : "none",
          transition:"all 0.2s", display:"flex", alignItems:"center", gap:"0.4rem"
        }}>
          <Icon.Flower size={15} /> Periods
        </button>
        <button onClick={() => setActiveTab("tablets")} style={{
          padding:"0.55rem 1.2rem", borderRadius:10, border:"none", cursor:"pointer",
          fontFamily:"'Nunito',sans-serif", fontWeight:600, fontSize:"0.88rem",
          background: activeTab === "tablets" ? "white" : "transparent",
          color: activeTab === "tablets" ? "var(--mauve-deep)" : "var(--text-soft)",
          boxShadow: activeTab === "tablets" ? "0 2px 8px rgba(196,181,212,0.2)" : "none",
          transition:"all 0.2s", display:"flex", alignItems:"center", gap:"0.4rem",
          position:"relative"
        }}>
          <PillIcon size={15} /> Tablets
          {ongoingTablets.length > 0 && (
            <span style={{ position:"absolute", top:-4, right:-4, width:16, height:16, borderRadius:"50%", background:"var(--blush-500)", color:"white", fontSize:"0.6rem", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>
              {ongoingTablets.length}
            </span>
          )}
        </button>
      </div>

      {/* ══════════════ PERIODS TAB ══════════════ */}
      {activeTab === "periods" && (
        <>
          <div className="stats-grid">
            <div className="stat-card pink">
              <div className="stat-card-icon"><Icon.Clock /></div>
              <div className="stat-label">Avg Cycle</div>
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
                {nextPredicted ? nextPredicted.toLocaleDateString("en-IN", { day:"numeric", month:"short" }) : "Log more"}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
              <button className="btn btn-ghost btn-sm" onClick={prevMonth}><Icon.ChevronLeft size={16} /> Prev</button>
              <h2 className="font-serif" style={{ fontSize:"1.4rem", fontWeight:600 }}>{MONTHS[month]} {year}</h2>
              <button className="btn btn-ghost btn-sm" onClick={nextMonth}>Next <Icon.ChevronRight size={16} /></button>
            </div>

            <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
              <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"var(--blush-200)",display:"inline-block" }} /><span className="text-sm text-soft">Period day</span></div>
              <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"rgba(212,168,83,0.3)",display:"inline-block" }} /><span className="text-sm text-soft">Fertile window</span></div>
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
                      style={{ position:"relative", userSelect:"none" }}>
                      {day}
                      {isPeriod && <span style={{ position:"absolute", top:1, right:1, fontSize:"0.45rem", opacity:0.7 }}>✏️</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {safeLogs.length > 0 && (
            <div className="card mt-lg">
              <div className="card-title"><Icon.Calendar /> Log History</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                {[...safeLogs].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 8).map((log, i) => (
                  <div key={i} className="flex justify-between items-center"
                    style={{ padding:"0.75rem", background:"rgba(236,89,148,0.04)", borderRadius:12, cursor:"pointer" }}
                    onClick={() => openDay(parseInt(log.date?.split("-")[2]))}>
                    <div>
                      <div className="text-sm fw-600">{fmtDate(log.date)}</div>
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
        </>
      )}

      {/* ══════════════ TABLETS TAB ══════════════ */}
      {activeTab === "tablets" && (
        <>
          {/* Ongoing alert banner */}
          {ongoingTablets.length > 0 && (
            <div style={{ marginBottom:"1.5rem" }}>
              {ongoingTablets.map(t => {
                const info   = TABLET_TYPES[t.type] || TABLET_TYPES.postpone;
                const days   = t.endDate ? daysBetween(today(), t.endDate) : null;
                return (
                  <div key={t.id} style={{ background:info.bg, border:`1.5px solid ${info.border}`, borderRadius:16, padding:"1rem 1.25rem", marginBottom:"0.75rem" }}>
                    <div className="flex justify-between items-start" style={{ flexWrap:"wrap", gap:"0.5rem" }}>
                      <div className="flex items-center gap-sm">
                        <span style={{ fontSize:"1.4rem" }}>{info.emoji}</span>
                        <div>
                          <div style={{ fontWeight:700, fontSize:"0.95rem", color:info.color }}>{info.label}</div>
                          <div className="text-sm text-soft">{t.medicine || "Tablet"}{t.dosage ? ` · ${t.dosage}` : ""}</div>
                        </div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div className="text-sm fw-600" style={{ color:info.color }}>
                          {days !== null ? (days > 0 ? `${days} days left` : days === 0 ? "Ends today" : "Course ended") : "Ongoing"}
                        </div>
                        <div className="text-sm text-soft">
                          {fmtDate(t.startDate)}{t.endDate ? ` → ${fmtDate(t.endDate)}` : ""}
                        </div>
                      </div>
                    </div>
                    {t.notes && <div className="text-sm text-soft mt-sm" style={{ marginTop:"0.5rem" }}>📝 {t.notes}</div>}
                    <div className="flex gap-sm" style={{ marginTop:"0.75rem" }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => markTabletDone(t)}>
                        <Icon.CheckCircle size={13} /> Mark Complete
                      </button>
                      <button className="btn btn-icon btn-danger btn-sm" onClick={() => deleteTablet(t.id)}>
                        <Icon.Trash size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Type cards */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"1rem", marginBottom:"1.5rem" }}>
            {Object.entries(TABLET_TYPES).map(([key, info]) => (
              <button key={key} onClick={() => { setTabletForm(f => ({ ...f, type:key })); setTabletModal(true); }}
                style={{
                  padding:"1.25rem 1rem", borderRadius:16, border:`1.5px solid ${info.border}`,
                  background:info.bg, cursor:"pointer", textAlign:"left",
                  fontFamily:"'Nunito',sans-serif", transition:"all 0.2s"
                }}>
                <div style={{ fontSize:"1.8rem", marginBottom:"0.4rem" }}>{info.emoji}</div>
                <div style={{ fontWeight:700, fontSize:"0.9rem", color:info.color, marginBottom:"0.25rem" }}>{info.label}</div>
                <div className="text-sm text-soft">{info.desc}</div>
                <div style={{ fontSize:"0.72rem", color:info.color, marginTop:"0.4rem", opacity:0.7 }}>{info.example}</div>
              </button>
            ))}
          </div>

          {/* Add button */}
          <button className="btn btn-primary full-width" style={{ marginBottom:"1.5rem" }} onClick={() => setTabletModal(true)}>
            <PillIcon size={15} /> Log Tablet Course
          </button>

          {/* History */}
          {safeTablets.length > 0 && (
            <div className="card">
              <div className="card-title"><PillIcon size={17} /> Tablet History</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                {[...safeTablets].sort((a,b) => new Date(b.startDate) - new Date(a.startDate)).map((t, i) => {
                  const info = TABLET_TYPES[t.type] || TABLET_TYPES.postpone;
                  const duration = t.endDate ? `${daysBetween(t.startDate, t.endDate)} days` : "Ongoing";
                  return (
                    <div key={i} style={{ padding:"0.9rem", background:"var(--warm-50)", borderRadius:14, border:"1px solid var(--warm-100)" }}>
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-sm">
                          <span style={{ fontSize:"1.2rem" }}>{info.emoji}</span>
                          <div>
                            <div className="text-sm fw-600" style={{ color:info.color }}>{info.label}</div>
                            <div className="text-sm text-soft">
                              {t.medicine || "Tablet"}{t.dosage ? ` · ${t.dosage}` : ""} · {duration}
                            </div>
                            <div className="text-sm text-soft">
                              {fmtDate(t.startDate)}{t.endDate ? ` → ${fmtDate(t.endDate)}` : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-sm">
                          <span className={`badge ${t.status === "ongoing" ? "badge-pink" : "badge-sage"}`}>
                            {t.status === "ongoing" ? "Ongoing" : "Done"}
                          </span>
                          <button className="btn btn-icon btn-danger btn-sm" onClick={() => deleteTablet(t.id)}>
                            <Icon.Trash size={13} />
                          </button>
                        </div>
                      </div>
                      {t.notes && <div className="text-sm text-soft" style={{ marginTop:"0.4rem" }}>📝 {t.notes}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {safeTablets.length === 0 && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon"><PillIcon size={32} /></div>
                <div className="empty-state-text">No tablet courses logged</div>
                <div className="empty-state-sub">Tap a card above to log a course</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ══════════════ PERIOD LOG MODAL ══════════════ */}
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
                    onClick={() => setForm(p => ({ ...p, flow:f }))}>{f}</button>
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
                      ...p, symptoms: Array.isArray(p.symptoms)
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
                    onClick={() => setForm(p => ({ ...p, mood:m }))}>{m}</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes:e.target.value }))}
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

      {/* ══════════════ TABLET LOG MODAL ══════════════ */}
      {tabletModal && (
        <div className="modal-overlay" onClick={() => setTabletModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:500 }}>
            <div className="modal-header">
              <div className="modal-title"><PillIcon size={18} style={{ marginRight:6, color:"var(--mauve-deep)" }} /> Log Tablet Course</div>
              <button className="modal-close" onClick={() => setTabletModal(false)}>✕</button>
            </div>

            {/* Type selector */}
            <div className="form-group">
              <label className="form-label">Type</label>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.75rem" }}>
                {Object.entries(TABLET_TYPES).map(([key, info]) => (
                  <button key={key}
                    onClick={() => setTabletForm(f => ({ ...f, type:key }))}
                    style={{
                      padding:"0.8rem", borderRadius:12, cursor:"pointer",
                      border:`2px solid ${tabletForm.type === key ? info.color : "var(--warm-200)"}`,
                      background: tabletForm.type === key ? info.bg : "var(--warm-50)",
                      fontFamily:"'Nunito',sans-serif", textAlign:"center", transition:"all 0.2s"
                    }}>
                    <div style={{ fontSize:"1.4rem" }}>{info.emoji}</div>
                    <div style={{ fontSize:"0.82rem", fontWeight:700, color: tabletForm.type === key ? info.color : "var(--text-soft)", marginTop:"0.25rem" }}>
                      {info.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Medicine Name</label>
                <input className="form-input" value={tabletForm.medicine}
                  onChange={e => setTabletForm(f => ({ ...f, medicine:e.target.value }))}
                  placeholder="e.g. Primolut-N" />
              </div>
              <div className="form-group">
                <label className="form-label">Dosage</label>
                <input className="form-input" value={tabletForm.dosage}
                  onChange={e => setTabletForm(f => ({ ...f, dosage:e.target.value }))}
                  placeholder="e.g. 5mg twice daily" />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={tabletForm.startDate}
                  onChange={e => setTabletForm(f => ({ ...f, startDate:e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={tabletForm.endDate}
                  onChange={e => setTabletForm(f => ({ ...f, endDate:e.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <div className="flex gap-sm">
                <button className={`chip ${tabletForm.status === "ongoing" ? "selected" : ""}`}
                  onClick={() => setTabletForm(f => ({ ...f, status:"ongoing" }))}>Ongoing</button>
                <button className={`chip ${tabletForm.status === "completed" ? "selected" : ""}`}
                  onClick={() => setTabletForm(f => ({ ...f, status:"completed" }))}>Completed</button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={tabletForm.notes}
                onChange={e => setTabletForm(f => ({ ...f, notes:e.target.value }))}
                placeholder="Doctor's instructions, reason, side effects..." rows={2} />
            </div>

            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setTabletModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveTablet}>
                <PillIcon size={14} /> Log Course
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