import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL   = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS      = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS    = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HDR       = { "Content-Type": "application/json" };
const WASH_DAYS = [2, 6]; // Tuesday=2, Saturday=6

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes cellPopIn {
    from { opacity:0; transform:scale(0.45); }
    60%  { transform:scale(1.18); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes presentPop {
    0%   { transform:scale(1); }
    25%  { transform:scale(1.32); box-shadow:0 0 0 6px rgba(106,154,132,0.25); }
    55%  { transform:scale(0.88); }
    80%  { transform:scale(1.08); }
    100% { transform:scale(1); }
  }
  @keyframes absentPulse {
    0%   { transform:scale(1); }
    20%  { transform:scale(1.22); box-shadow:0 0 0 6px rgba(236,89,148,0.25); }
    50%  { transform:scale(0.92); }
    75%  { transform:scale(1.06); }
    100% { transform:scale(1); }
  }
  @keyframes clearPop {
    0%   { transform:scale(1); }
    30%  { transform:scale(0.72); opacity:0.6; }
    100% { transform:scale(1); opacity:1; }
  }
  @keyframes monthSlideLeft {
    from { opacity:0; transform:translateX(28px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes monthSlideRight {
    from { opacity:0; transform:translateX(-28px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes statIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0)    scale(1); }
  }
  @keyframes calHeaderIn {
    from { opacity:0; transform:translateY(-10px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes todayRing {
    0%,100% { box-shadow:0 0 0 2px var(--sage), 0 0 0 4px rgba(106,154,132,0.15); }
    50%      { box-shadow:0 0 0 2px var(--sage), 0 0 0 7px rgba(106,154,132,0.08); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(50px) scale(0.97); }
    to   { opacity:1; transform:translateY(0)    scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes salaryReveal {
    from { opacity:0; transform:scale(0.8) translateY(4px); }
    to   { opacity:1; transform:scale(1)   translateY(0); }
  }
`;

function injectStyles() {
  if (!document.getElementById("carwash-anim-styles")) {
    const s = document.createElement("style");
    s.id = "carwash-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up hook ── */
function useCountUp(target, duration = 750, trigger = true) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    if (!trigger) return;
    const start = performance.now();
    const to = Number(target) || 0;
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, trigger]);
  return val;
}

export default function CarWash() {
  const now    = new Date();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [logs, setLogs]   = useState({});
  const [wage, setWage]   = useState(() => Number(localStorage.getItem("vv_carwash_wage") || 200));
  const [settingsModal, setSettingsModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast]     = useState(null);
  const [mounted, setMounted] = useState(false);
  const [tapAnim, setTapAnim] = useState({}); // { dateKey: "present"|"absent"|"clear" }
  const [navDir, setNavDir]   = useState("left"); // for month slide direction
  const [calKey, setCalKey]   = useState(0);      // force re-mount calendar on month change

  useEffect(() => { injectStyles(); setMounted(true); }, []);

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

    // Trigger tap animation
    const animType = next === "present" ? "present" : next === "absent" ? "absent" : "clear";
    setTapAnim(p => ({ ...p, [key]: animType }));
    setTimeout(() => setTapAnim(p => { const n={...p}; delete n[key]; return n; }), 500);

    if (next) {
      try { await fetch(`${API_URL}/carwash`, { method:"POST", headers:HDR, body:JSON.stringify({ date:key, status:next }) }); } catch {}
      setLogs(p => ({ ...p, [key]: next }));
      showToast(next === "present" ? "✅ Marked present!" : "❌ Marked absent");
    } else {
      try { await fetch(`${API_URL}/carwash`, { method:"DELETE", headers:HDR, body:JSON.stringify({ date:key }) }); } catch {}
      setLogs(p => { const n={...p}; delete n[key]; return n; });
      showToast("Cleared");
    }
  };

  // Month navigation with direction tracking
  const prev = () => {
    setNavDir("right");
    setCalKey(k => k + 1);
    month === 0 ? (setMonth(11), setYear(y=>y-1)) : setMonth(m=>m-1);
  };
  const next = () => {
    setNavDir("left");
    setCalKey(k => k + 1);
    month === 11 ? (setMonth(0), setYear(y=>y+1)) : setMonth(m=>m+1);
  };

  // Stats
  let present=0, absent=0, totalWashDays=0;
  for (let d=1; d<=daysInMonth; d++) {
    if (!isWashDay(d)) continue;
    if (new Date(year,month,d) > now && year===now.getFullYear() && month===now.getMonth()) continue;
    totalWashDays++;
    const v = logs[ds(d)];
    if (v==="present") present++;
    if (v==="absent")  absent++;
  }

  const salary = present * wage;
  const cPresent = useCountUp(present, 700, mounted);
  const cAbsent  = useCountUp(absent,  700, mounted);
  const cTotal   = useCountUp(totalWashDays, 700, mounted);
  const cSalary  = useCountUp(salary, 900, mounted);

  // Calculate per-cell animation delay — only wash days get staggered
  const washDayOrder = {};
  let washIdx = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    if (isWashDay(d)) washDayOrder[d] = washIdx++;
  }

  return (
    <div>
      {/* ── Header ── */}
      <div
        className="page-header flex justify-between items-center"
        style={{ flexWrap:"wrap", gap:"0.75rem" }}
      >
        <div>
          <h1 className="page-title">
            <Icon.Car size={26} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Car Wash</em>
          </h1>
          <p className="page-subtitle">Tuesday & Saturday · Tap to mark</p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => setSettingsModal(true)}
          style={{ animation: mounted ? "dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.3s both" : "none" }}
        >
          <Icon.Settings size={14} /> Settings
        </button>
      </div>

      {/* ── Stat Cards — stagger + count-up ── */}
      <div className="stats-grid">
        {[
          { cls:"sage",     icon:<Icon.CheckCircle />, label:"Present",    val:cPresent, suffix:"",   delay:"0.05s" },
          { cls:"pink",     icon:<Icon.X />,           label:"Absent",     val:cAbsent,  suffix:"",   delay:"0.12s" },
          { cls:"lavender", icon:<Icon.Calendar />,    label:"Total Days", val:cTotal,   suffix:"",   delay:"0.19s" },
          { cls:"mauve",    icon:<Icon.IndianRupee />, label:"Salary",     val:cSalary,  prefix:"₹", delay:"0.26s" },
        ].map(({ cls, icon, label, val, prefix, suffix, delay }) => (
          <div
            key={label}
            className={`stat-card ${cls}`}
            style={{ animation: mounted ? `statIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both` : "none" }}
          >
            <div className="stat-card-icon">{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ fontSize: label === "Salary" ? "1.4rem" : "1.6rem" }}>
              {prefix}{val.toLocaleString("en-IN")}{suffix}
            </div>
          </div>
        ))}
      </div>

      {/* ── Calendar Card ── */}
      <div
        className="card reveal"
        style={{ animation: mounted ? "statIn 0.55s cubic-bezier(0.34,1.56,0.64,1) 0.3s both" : "none" }}
      >
        {/* Month nav */}
        <div
          className="flex justify-between items-center"
          style={{ marginBottom:"1.5rem", animation:"calHeaderIn 0.4s ease 0.35s both" }}
        >
          <button
            className="btn btn-ghost btn-sm"
            onClick={prev}
            style={{ transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)" }}
            onMouseDown={e => e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e => e.currentTarget.style.transform="scale(1)"}
          >
            <Icon.ChevronLeft size={16} /><span className="vv-sr-only">Previous month</span>
          </button>

          <h2
            key={`${month}-${year}`}
            className="font-serif"
            style={{
              fontSize:"1.4rem", fontWeight:600,
              animation:`${navDir === "left" ? "monthSlideLeft" : "monthSlideRight"} 0.35s cubic-bezier(0.34,1.56,0.64,1) both`,
            }}
          >
            {MONTHS[month]} {year}
          </h2>

          <button
            className="btn btn-ghost btn-sm"
            onClick={next}
            style={{ transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)" }}
            onMouseDown={e => e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e => e.currentTarget.style.transform="scale(1)"}
          >
            <span className="vv-sr-only">Next month</span><Icon.ChevronRight size={16} />
          </button>
        </div>

        {/* Legend */}
        <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
          {[
            ["var(--sage)","solid","Present"],
            ["rgba(236,89,148,0.2)","solid","Absent"],
            ["var(--blush-50)","dashed","Wash day"],
          ].map(([bg,border,label]) => (
            <div key={label} className="flex items-center gap-sm">
              <span style={{ width:12,height:12,borderRadius:"50%",background:bg,border:`1.5px ${border} var(--blush-300)`,display:"inline-block" }} />
              <span className="text-sm text-soft">{label}</span>
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        {loading ? (
          <div style={{ textAlign:"center", padding:"2rem" }}>
            <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          </div>
        ) : (
          <div
            key={calKey}
            className="cal-grid"
            style={{
              animation:`${navDir === "left" ? "monthSlideLeft" : "monthSlideRight"} 0.38s cubic-bezier(0.34,1.56,0.64,1) both`,
            }}
          >
            {/* Day headers */}
            {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}

            {/* Empty cells */}
            {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} className="cal-day empty" />)}

            {/* Day cells */}
            {Array(daysInMonth).fill(null).map((_,i) => {
              const day      = i + 1;
              const key      = ds(day);
              const val      = logs[key];
              const washDay  = isWashDay(day);
              const isToday  = year===now.getFullYear() && month===now.getMonth() && day===now.getDate();
              const future   = new Date(year,month,day) > now;
              const anim     = tapAnim[key];
              const wIdx     = washDayOrder[day] ?? 0;

              // Colours
              let bg="transparent", border="transparent", color="var(--text-muted)", fw=400;
              if (val==="present")       { bg="var(--sage)"; border="var(--sage)"; color="white"; fw=700; }
              else if (val==="absent")   { bg="rgba(236,89,148,0.15)"; border="var(--blush-200)"; color="var(--blush-500)"; fw=600; }
              else if (washDay&&!future) { border="var(--blush-300)"; color="var(--blush-400)"; fw=600; }
              else if (washDay&&future)  { border="var(--blush-200)"; }
              if (isToday)               { border="var(--sage)"; }

              // Tap animation override
              let tapStyle = {};
              if (anim === "present") tapStyle = { animation:"presentPop 0.45s cubic-bezier(0.34,1.56,0.64,1)" };
              else if (anim === "absent") tapStyle = { animation:"absentPulse 0.4s cubic-bezier(0.34,1.56,0.64,1)" };
              else if (anim === "clear")  tapStyle = { animation:"clearPop 0.35s ease" };

              return (
                <button
                  key={day}
                  onClick={() => tap(day)}
                  style={{
                    aspectRatio:"1",
                    borderRadius:"50%",
                    border:`2px solid ${border}`,
                    background: bg,
                    color,
                    cursor: washDay ? "pointer" : "default",
                    fontSize:"0.78rem",
                    fontWeight: fw,
                    position:"relative",
                    display:"flex",
                    alignItems:"center",
                    justifyContent:"center",
                    opacity: !washDay ? 0.32 : 1,
                    transition:"background 0.2s ease, border-color 0.2s ease, color 0.2s ease",
                    // Sequential fill-in for wash days, simple fade for others
                    animation: anim
                      ? tapStyle.animation
                      : washDay
                        ? `cellPopIn 0.42s cubic-bezier(0.34,1.56,0.64,1) ${0.04 + wIdx * 0.055}s both`
                        : `fadeIn 0.3s ease ${0.02 + i * 0.005}s both`,
                    // Today pulse ring via boxShadow
                    ...(isToday && !anim
                      ? { animation:`todayRing 2.5s ease-in-out infinite, cellPopIn 0.42s cubic-bezier(0.34,1.56,0.64,1) ${0.04 + wIdx * 0.055}s both` }
                      : {}),
                  }}
                >
                  {day}
                  {/* Present checkmark badge */}
                  {val === "present" && (
                    <span style={{
                      position:"absolute", bottom:-2, right:-2,
                      width:13, height:13,
                      background:"var(--sage-deep)",
                      borderRadius:"50%",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      animation:"cellPopIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
                    }}>
                      <svg width="7" height="7" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider" />

        {/* Salary summary */}
        <div
          style={{
            textAlign:"center",
            animation: mounted ? "salaryReveal 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.5s both" : "none",
          }}
        >
          <div className="text-sm text-soft">
            ₹{wage}/wash · {present} wash{present !== 1 ? "es" : ""} ={" "}
            <strong style={{ color:"var(--blush-500)", fontFamily:"'Fraunces Variable',serif", fontSize:"1.05rem" }}>
              ₹{salary.toLocaleString("en-IN")}
            </strong>
          </div>
        </div>
      </div>

      {/* ── Settings Modal ── */}
      {settingsModal && (
        <div className="modal-overlay" style={{ animation:"overlayIn 0.2s ease both" }} onClick={() => setSettingsModal(false)}>
          <div
            className="modal"
            style={{ animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title">Car Wash Settings</div>
              <button className="modal-close" onClick={() => setSettingsModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="wage">
                  <label className="form-label">Wage per Wash (₹)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={wage}
                    onChange={e => setWage(Number(e.target.value))}
                    autoFocus
                  />
                </div>,
                <div className="form-group" key="days">
                  <label className="form-label">Wash Days</label>
                  <div style={{ padding:"0.75rem", background:"var(--warm-50)", borderRadius:10, fontSize:"0.9rem", color:"var(--text-soft)" }}>
                    Tuesday & Saturday (fixed)
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{ justifyContent:"flex-end", marginTop:"0.5rem" }}>
                  <button className="btn btn-ghost" onClick={() => setSettingsModal(false)}>Cancel</button>
                  <button
                    className="btn btn-primary"
                    onClick={() => { localStorage.setItem("vv_carwash_wage", wage); setSettingsModal(false); showToast("Saved!"); }}
                  >
                    Save
                  </button>
                </div>,
              ].map((field, i) => (
                <div key={i} style={{ animation:`formFieldIn 0.35s ease ${0.08 + i * 0.07}s both` }}>
                  {field}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div>
        </div>
      )}
    </div>
  );
}