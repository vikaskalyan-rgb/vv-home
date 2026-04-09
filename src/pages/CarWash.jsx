import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL  = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS     = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS   = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HDR      = { "Content-Type": "application/json" };
const WASH_DAYS = [2, 6]; // Tuesday=2, Saturday=6

export default function CarWash() {
  const now = new Date();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [logs, setLogs]   = useState({});
  const [wage, setWage]   = useState(() => Number(localStorage.getItem("vv_carwash_wage") || 200));
  const [settingsModal, setSettingsModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/carwash?month=${month+1}&year=${year}`, { headers: HDR })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => { map[l.date?.split("T")[0] || l.date] = l.status; });
          setLogs(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month, year]);

  const daysInMonth = new Date(year, month+1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const ds = (d) => `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const isWashDay = (d) => WASH_DAYS.includes(new Date(year, month, d).getDay());

  const tap = async (day) => {
    if (!isWashDay(day)) return;
    const key = ds(day);
    const current = logs[key];
    let next = !current ? "present" : current === "present" ? "absent" : null;

    if (next) {
      try { await fetch(`${API_URL}/carwash`, { method:"POST", headers:HDR, body:JSON.stringify({ date:key, status:next }) }); } catch {}
      setLogs(p => ({ ...p, [key]: next }));
      showToast(next === "present" ? "Marked present!" : "Marked absent");
    } else {
      try { await fetch(`${API_URL}/carwash`, { method:"DELETE", headers:HDR, body:JSON.stringify({ date:key }) }); } catch {}
      setLogs(p => { const n={...p}; delete n[key]; return n; });
      showToast("Cleared");
    }
  };

  let present=0, absent=0, totalWashDays=0;
  for (let d=1; d<=daysInMonth; d++) {
    if (!isWashDay(d)) continue;
    if (new Date(year,month,d) > now && year===now.getFullYear() && month===now.getMonth()) continue;
    totalWashDays++;
    const v = logs[ds(d)];
    if (v==="present") present++;
    if (v==="absent")  absent++;
  }

  const prev = () => month===0 ? (setMonth(11),setYear(y=>y-1)) : setMonth(m=>m-1);
  const next = () => month===11 ? (setMonth(0),setYear(y=>y+1)) : setMonth(m=>m+1);

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Car size={26} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Car Wash</em>
          </h1>
          <p className="page-subtitle">Tuesday & Saturday · Tap to mark</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setSettingsModal(true)}><Icon.Settings size={14} /> Settings</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card sage"><div className="stat-card-icon"><Icon.CheckCircle /></div><div className="stat-label">Present</div><div className="stat-value" style={{ fontSize:"1.6rem" }}>{present}</div></div>
        <div className="stat-card pink"><div className="stat-card-icon"><Icon.X /></div><div className="stat-label">Absent</div><div className="stat-value" style={{ fontSize:"1.6rem" }}>{absent}</div></div>
        <div className="stat-card lavender"><div className="stat-card-icon"><Icon.Calendar /></div><div className="stat-label">Total Days</div><div className="stat-value" style={{ fontSize:"1.6rem" }}>{totalWashDays}</div></div>
        <div className="stat-card mauve"><div className="stat-card-icon"><Icon.IndianRupee /></div><div className="stat-label">Salary</div><div className="stat-value" style={{ fontSize:"1.4rem" }}>₹{present*wage}</div></div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prev}><Icon.ChevronLeft size={16} /> Prev</button>
          <h2 className="font-serif" style={{ fontSize:"1.4rem", fontWeight:600 }}>{MONTHS[month]} {year}</h2>
          <button className="btn btn-ghost btn-sm" onClick={next}>Next <Icon.ChevronRight size={16} /></button>
        </div>
        <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
          {[["var(--sage)","solid","Present"],["rgba(236,89,148,0.2)","solid","Absent"],["var(--blush-50)","dashed","Wash day"]].map(([bg,border,label])=>(
            <div key={label} className="flex items-center gap-sm">
              <span style={{ width:12,height:12,borderRadius:"50%",background:bg,border:`1.5px ${border} var(--blush-300)`,display:"inline-block" }} />
              <span className="text-sm text-soft">{label}</span>
            </div>
          ))}
        </div>
        {loading ? (
          <div style={{ textAlign:"center", padding:"2rem" }}><div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} /></div>
        ) : (
          <div className="cal-grid">
            {DAYS.map(d=><div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i)=><div key={`e${i}`} className="cal-day empty"/>)}
            {Array(daysInMonth).fill(null).map((_,i)=>{
              const day=i+1, key=ds(day), val=logs[key];
              const washDay=isWashDay(day);
              const isToday=year===now.getFullYear()&&month===now.getMonth()&&day===now.getDate();
              const future=new Date(year,month,day)>now;
              let bg="transparent",border="transparent",color="var(--text-muted)",fw=400;
              if (val==="present") { bg="var(--sage)"; border="var(--sage)"; color="white"; fw=700; }
              else if (val==="absent") { bg="rgba(236,89,148,0.15)"; border="var(--blush-200)"; color="var(--blush-500)"; fw=600; }
              else if (washDay&&!future) { border="var(--blush-300)"; color="var(--blush-400)"; fw=600; }
              else if (washDay&&future) { border="var(--blush-200)"; }
              if (isToday) border="var(--sage)";
              return (
                <button key={day} onClick={()=>tap(day)} style={{
                  aspectRatio:"1", borderRadius:"50%",
                  border:`2px solid ${border}`, background:bg, color,
                  cursor:washDay?"pointer":"default",
                  fontSize:"0.78rem", fontWeight:fw,
                  transition:"all 0.2s", position:"relative",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  opacity:!washDay?0.35:1
                }}>
                  {day}
                </button>
              );
            })}
          </div>
        )}
        <div className="divider" />
        <div className="text-sm text-soft" style={{ textAlign:"center" }}>
          ₹{wage}/wash · {present} washes = <strong>₹{present*wage}</strong>
        </div>
      </div>

      {settingsModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Car Wash Settings</div>
              <button className="modal-close" onClick={() => setSettingsModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Wage per Wash (₹)</label>
                <input type="number" className="form-input" value={wage} onChange={e => setWage(Number(e.target.value))} autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Wash Days</label>
                <div style={{ padding:"0.75rem", background:"var(--warm-50)", borderRadius:10, fontSize:"0.9rem", color:"var(--text-soft)" }}>Tuesday & Saturday (fixed)</div>
              </div>
              <div className="flex gap-sm" style={{ justifyContent:"flex-end", marginTop:"0.5rem" }}>
                <button className="btn btn-ghost" onClick={() => setSettingsModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={() => { localStorage.setItem("vv_carwash_wage", wage); setSettingsModal(false); showToast("Saved!"); }}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div></div>}
    </div>
  );
}