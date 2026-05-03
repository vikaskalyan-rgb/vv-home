import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

/* ── Custom icons ── */
function LeafIcon({ size=20, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>;
}
function SunIcon({ size=16, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>;
}
function MoonIcon({ size=16, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>;
}
function WaterIcon({ size=20, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>;
}

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes gardenStatIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes gardenCellIn {
    from { opacity:0; transform:scale(0.5); }
    60%  { transform:scale(1.16); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes bothDoneSparkle {
    0%   { transform:scale(1); box-shadow:0 0 0 0 rgba(106,154,132,0.5); }
    40%  { transform:scale(1.22); box-shadow:0 0 0 8px rgba(106,154,132,0.15); }
    70%  { transform:scale(0.92); }
    100% { transform:scale(1); box-shadow:0 0 0 0 rgba(106,154,132,0); }
  }
  @keyframes sunTapPop {
    0%   { transform:scale(1); }
    30%  { transform:scale(1.45) rotate(15deg); box-shadow:0 0 0 5px rgba(168,197,181,0.3); }
    60%  { transform:scale(0.85) rotate(-5deg); }
    80%  { transform:scale(1.1); }
    100% { transform:scale(1); }
  }
  @keyframes moonTapPop {
    0%   { transform:scale(1); }
    30%  { transform:scale(1.45) rotate(-15deg); box-shadow:0 0 0 5px rgba(196,181,212,0.3); }
    60%  { transform:scale(0.85) rotate(5deg); }
    80%  { transform:scale(1.1); }
    100% { transform:scale(1); }
  }
  @keyframes todayBtnActive {
    0%   { transform:scale(1); }
    25%  { transform:scale(0.94); }
    60%  { transform:scale(1.04); }
    100% { transform:scale(1); }
  }
  @keyframes todayCardGlow {
    0%,100% { box-shadow:0 0 0 0 rgba(106,154,132,0); }
    50%      { box-shadow:0 0 0 8px rgba(106,154,132,0.12), 0 8px 32px rgba(106,154,132,0.15); }
  }
  @keyframes gardenMonthIn {
    from { opacity:0; transform:translateX(24px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes gardenMonthInLeft {
    from { opacity:0; transform:translateX(-24px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes consistencyBarGrow {
    from { width:0%; }
    to   { width:var(--target-w); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(50px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes leafFloat {
    0%,100% { transform:translateY(0) rotate(0deg); }
    33%      { transform:translateY(-5px) rotate(3deg); }
    66%      { transform:translateY(-3px) rotate(-2deg); }
  }
  @keyframes reportFadeIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes todayRingPulse {
    0%,100% { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 4px rgba(106,154,132,0.15); }
    50%      { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 7px rgba(106,154,132,0.06); }
  }
`;

function injectStyles() {
  if (!document.getElementById("garden-anim-styles")) {
    const s = document.createElement("style");
    s.id = "garden-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up hook ── */
function useCountUp(target, duration=750) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    const to = Number(target)||0;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now-start)/duration, 1);
      setVal(Math.round(to*(1-Math.pow(1-p,3))));
      if (p<1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target]);
  return val;
}

/* ── Animated consistency bar ── */
function ConsistencyBar({ pct, mounted }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!mounted) return;
    const t = setTimeout(() => setWidth(pct), 120);
    return () => clearTimeout(t);
  }, [pct, mounted]);
  return (
    <div style={{ background:"var(--warm-100)", borderRadius:6, height:8, overflow:"hidden", marginTop:"0.5rem" }}>
      <div style={{
        height:"100%", borderRadius:6,
        background:"linear-gradient(90deg,var(--sage-light),var(--sage))",
        width:`${width}%`,
        transition:"width 1.2s cubic-bezier(0.77,0,0.175,1)",
        position:"relative", overflow:"hidden",
      }}>
        <div style={{
          position:"absolute", top:0, left:"-60%", bottom:0, width:"50%",
          background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)",
          animation:"shimmerSlide 2.5s ease infinite",
        }}/>
      </div>
    </div>
  );
}

export default function Garden() {
  const now = new Date();
  const [year,  setYear]   = useState(now.getFullYear());
  const [month, setMonth]  = useState(now.getMonth());
  const [logs,  setLogs]   = useState({});
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState(null);
  const [editModal, setEditModal] = useState(null);
  const [mounted, setMounted]   = useState(false);
  const [calKey, setCalKey]     = useState(0);
  const [navDir, setNavDir]     = useState("left");
  const [tapAnim, setTapAnim]   = useState({}); // { "key-slot": true }
  const [todayTap, setTodayTap] = useState(null); // "morning"|"evening"

  useEffect(() => { injectStyles(); setMounted(true); }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null), 3000); };

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/garden?month=${month+1}&year=${year}`, { headers:{"Content-Type":"application/json"} })
      .then(r=>r.ok?r.json():[])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => {
            const key = l.date?.split("T")[0]||l.date;
            if (l.morning||l.evening) map[key]={id:l.id,morning:l.morning,evening:l.evening};
          });
          setLogs(map);
        }
      })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  }, [month, year]);

  const daysInMonth = new Date(year, month+1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const dateStr     = (day) => `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

  const toggle = async (day, slot) => {
    const key     = dateStr(day);
    const current = logs[key]||{morning:false,evening:false};
    const newVal  = !current[slot];
    const updated = {...current,[slot]:newVal};

    // Tap animations
    const animKey = `${key}-${slot}`;
    setTapAnim(p=>({...p,[animKey]:true}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[animKey];return n;}), 500);

    // Today card tap
    const isToday = year===now.getFullYear()&&month===now.getMonth()&&day===now.getDate();
    if (isToday) { setTodayTap(slot); setTimeout(()=>setTodayTap(null), 400); }

    setLogs(prev=>({...prev,[key]:updated}));

    try {
      const res = await fetch(`${API_URL}/garden`,{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({date:key,morning:updated.morning,evening:updated.evening}),
      });
      if (res.ok) {
        const saved = await res.json();
        setLogs(prev=>({...prev,[key]:{id:saved.id,morning:saved.morning,evening:saved.evening}}));
      }
    } catch {}

    showToast(newVal
      ? `${slot==="morning"?"🌅 Morning":"🌆 Evening"} watering marked!`
      : `${slot==="morning"?"Morning":"Evening"} watering unmarked`
    );
  };

  const prevMonth = () => {
    setNavDir("right"); setCalKey(k=>k+1);
    month===0 ? (setMonth(11),setYear(y=>y-1)) : setMonth(m=>m-1);
  };
  const nextMonth = () => {
    setNavDir("left"); setCalKey(k=>k+1);
    month===11 ? (setMonth(0),setYear(y=>y+1)) : setMonth(m=>m+1);
  };

  /* Stats */
  let totalDays=0, bothDone=0, morningOnly=0, eveningOnly=0, missed=0;
  for (let d=1; d<=daysInMonth; d++) {
    if (new Date(dateStr(d)) > now) continue;
    totalDays++;
    const log = logs[dateStr(d)];
    if (log?.morning&&log?.evening) bothDone++;
    else if (log?.morning)  morningOnly++;
    else if (log?.evening)  eveningOnly++;
    else                    missed++;
  }
  const totalWaterings    = bothDone*2+morningOnly+eveningOnly;
  const expectedWaterings = totalDays*2;
  const consistencyPct    = expectedWaterings>0 ? Math.round((totalWaterings/expectedWaterings)*100) : 0;

  const cBothDone  = useCountUp(bothDone,  700);
  const cTotal     = useCountUp(totalWaterings, 800);
  const cMissed    = useCountUp(missed,    700);
  const cConsist   = useCountUp(consistencyPct, 900);

  const isCurrentMonth = year===now.getFullYear()&&month===now.getMonth();
  const todayKey = dateStr(now.getDate());
  const todayLog = logs[todayKey]||{morning:false,evening:false};

  /* Calendar day index for stagger — only past days get stagger */
  let pastDayIdx = 0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header" style={{ animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both" }}>
        <h1 className="page-title">
          <LeafIcon size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--sage-deep)", animation:"leafFloat 4s ease-in-out infinite" }} />
          <em style={{ fontStyle:"italic", color:"var(--sage-deep)" }}>Garden Watering</em>
        </h1>
        <p className="page-subtitle">Twice a day keeps the plants happy 🌱</p>
      </div>

      {/* ── Today Quick Action ── */}
      {isCurrentMonth && (
        <div
          className="card"
          style={{
            marginBottom:"1.5rem",
            background:"linear-gradient(135deg,rgba(168,197,181,0.15),rgba(212,228,222,0.2))",
            border:"1px solid rgba(168,197,181,0.4)",
            animation: mounted
              ? "gardenStatIn 0.55s cubic-bezier(0.34,1.56,0.64,1) 0.05s both, todayCardGlow 4s ease-in-out 1s infinite"
              : "none",
          }}
        >
          <div className="card-title" style={{ color:"var(--sage-deep)" }}>
            <LeafIcon size={17} /> Today — {now.toLocaleDateString("en-IN",{day:"numeric",month:"long"})}
          </div>
          <div className="flex gap-md" style={{ flexWrap:"wrap" }}>
            {/* Morning */}
            <button
              onClick={()=>toggle(now.getDate(),"morning")}
              style={{
                flex:1, minWidth:130,
                display:"flex", flexDirection:"column", alignItems:"center", gap:"0.5rem",
                padding:"1.2rem 1rem",
                background: todayLog.morning ? "var(--sage)" : "rgba(255,255,255,0.85)",
                border:`2px solid ${todayLog.morning ? "var(--sage)" : "var(--warm-200)"}`,
                borderRadius:16, cursor:"pointer",
                transition:"all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
                boxShadow: todayLog.morning ? "0 6px 20px rgba(106,154,132,0.3)" : "none",
                animation: todayTap==="morning" ? "todayBtnActive 0.4s cubic-bezier(0.34,1.56,0.64,1)" : "none",
              }}
            >
              <div style={{ animation: todayTap==="morning" ? "sunTapPop 0.45s cubic-bezier(0.34,1.56,0.64,1)" : "none" }}>
                <SunIcon size={30} style={{ color: todayLog.morning ? "white" : "var(--sage-deep)" }} />
              </div>
              <span style={{ fontSize:"0.9rem", fontWeight:600, color:todayLog.morning?"white":"var(--text-soft)", fontFamily:"'Nunito',sans-serif" }}>
                Morning
              </span>
              <span style={{ fontSize:"0.75rem", color:todayLog.morning?"rgba(255,255,255,0.85)":"var(--text-muted)", fontFamily:"'Nunito',sans-serif" }}>
                {todayLog.morning ? "✓ Done" : "Tap to mark"}
              </span>
            </button>

            {/* Evening */}
            <button
              onClick={()=>toggle(now.getDate(),"evening")}
              style={{
                flex:1, minWidth:130,
                display:"flex", flexDirection:"column", alignItems:"center", gap:"0.5rem",
                padding:"1.2rem 1rem",
                background: todayLog.evening ? "var(--sage-deep)" : "rgba(255,255,255,0.85)",
                border:`2px solid ${todayLog.evening ? "var(--sage-deep)" : "var(--warm-200)"}`,
                borderRadius:16, cursor:"pointer",
                transition:"all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
                boxShadow: todayLog.evening ? "0 6px 20px rgba(58,100,80,0.3)" : "none",
                animation: todayTap==="evening" ? "todayBtnActive 0.4s cubic-bezier(0.34,1.56,0.64,1)" : "none",
              }}
            >
              <div style={{ animation: todayTap==="evening" ? "moonTapPop 0.45s cubic-bezier(0.34,1.56,0.64,1)" : "none" }}>
                <MoonIcon size={30} style={{ color:todayLog.evening?"white":"var(--mauve-deep)" }} />
              </div>
              <span style={{ fontSize:"0.9rem", fontWeight:600, color:todayLog.evening?"white":"var(--text-soft)", fontFamily:"'Nunito',sans-serif" }}>
                Evening
              </span>
              <span style={{ fontSize:"0.75rem", color:todayLog.evening?"rgba(255,255,255,0.85)":"var(--text-muted)", fontFamily:"'Nunito',sans-serif" }}>
                {todayLog.evening ? "✓ Done" : "Tap to mark"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ── Stat Cards ── */}
      <div className="stats-grid">
        {[
          { cls:"sage",     icon:<Icon.CheckCircle/>, label:"Both Done",       val:cBothDone,  suffix:" days", delay:"0.1s"  },
          { cls:"lavender", icon:<WaterIcon/>,         label:"Total Waterings", val:cTotal,     suffix:"",     delay:"0.17s" },
          { cls:"pink",     icon:<Icon.AlertCircle/>,  label:"Missed Days",     val:cMissed,    suffix:"",     delay:"0.24s" },
          { cls:"mauve",    icon:<Icon.Target/>,        label:"Consistency",     val:cConsist,   suffix:"%",    delay:"0.31s" },
        ].map(({cls,icon,label,val,suffix,delay})=>(
          <div key={label} className={`stat-card ${cls}`}
            style={{ animation: mounted ? `gardenStatIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both` : "none" }}>
            <div className="stat-card-icon">{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ fontSize:"1.6rem" }}>{val}{suffix}</div>
          </div>
        ))}
      </div>

      {/* Consistency bar */}
      <div className="card" style={{ marginBottom:"1.25rem", padding:"1rem 1.4rem", animation: mounted ? "gardenStatIn 0.45s ease 0.38s both" : "none" }}>
        <div className="flex justify-between items-center mb-sm">
          <span className="text-sm fw-600" style={{ color:"var(--sage-deep)" }}>Watering Consistency</span>
          <span className="text-sm fw-600" style={{ color:"var(--sage-deep)" }}>{consistencyPct}%</span>
        </div>
        <ConsistencyBar pct={consistencyPct} mounted={mounted} />
        <div className="text-sm text-soft" style={{ marginTop:"0.4rem" }}>
          {totalWaterings} of {expectedWaterings} expected waterings completed
        </div>
      </div>

      {/* ── Calendar ── */}
      <div className="card" style={{ animation: mounted ? "gardenStatIn 0.45s ease 0.44s both" : "none" }}>
        {/* Month nav */}
        <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
            style={{ transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)" }}>
            <Icon.ChevronLeft size={16}/> Prev
          </button>
          <h2
            key={`${month}-${year}`}
            className="font-serif"
            style={{
              fontSize:"1.4rem", fontWeight:600,
              animation:`${navDir==="left"?"gardenMonthIn":"gardenMonthInLeft"} 0.35s cubic-bezier(0.34,1.56,0.64,1) both`,
            }}
          >
            {MONTHS[month]} {year}
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
            style={{ transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)" }}>
            Next <Icon.ChevronRight size={16}/>
          </button>
        </div>

        {/* Legend */}
        <div className="flex gap-md" style={{ marginBottom:"1.25rem", flexWrap:"wrap" }}>
          {[
            ["Both watered","var(--sage)"],
            ["Morning only","var(--sage-light)"],
            ["Evening only","var(--lavender-light)"],
            ["Missed","var(--warm-100)"],
          ].map(([label,bg])=>(
            <div key={label} className="flex items-center gap-sm">
              <span style={{ width:12,height:12,borderRadius:3,background:bg,border:"1px solid rgba(0,0,0,0.08)",display:"inline-block" }}/>
              <span className="text-sm text-soft">{label}</span>
            </div>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign:"center", padding:"2rem" }}>
            <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--sage)" }}/>
          </div>
        ) : (
          <div
            key={calKey}
            className="cal-grid"
            style={{
              animation:`${navDir==="left"?"gardenMonthIn":"gardenMonthInLeft"} 0.38s cubic-bezier(0.34,1.56,0.64,1) both`,
              gridTemplateColumns:"repeat(7, minmax(0, 1fr))",
              overflow:"hidden",
            }}
          >
            {DAYS.map(d=><div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i)=><div key={`e${i}`} className="cal-day empty"/>)}

            {Array(daysInMonth).fill(null).map((_,i)=>{
              const day      = i+1;
              const key      = dateStr(day);
              const log      = logs[key]||{morning:false,evening:false};
              const isToday  = year===now.getFullYear()&&month===now.getMonth()&&day===now.getDate();
              const isFuture = new Date(key) > now;
              const bothDoneDay = log.morning&&log.evening;

              const bg = bothDoneDay        ? "var(--sage)"
                : log.morning              ? "var(--sage-light)"
                : log.evening              ? "var(--lavender-light)"
                : "transparent";

              const textColor = bothDoneDay   ? "white"
                : log.morning               ? "var(--sage-deep)"
                : log.evening               ? "var(--mauve-deep)"
                : isFuture                  ? "var(--text-muted)"
                : "var(--text-dark)";

              const mAnimKey = `${key}-morning`;
              const eAnimKey = `${key}-evening`;

              let cellDelay = "0s";
              if (!isFuture) { cellDelay = `${0.04 + (pastDayIdx++) * 0.03}s`; }

              return (
                <div key={day} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, minWidth:0, overflow:"hidden" }}>
                  {/* Day circle */}
                  <div style={{
                    width:"100%", aspectRatio:"1",
                    display:"flex", flexDirection:"column",
                    alignItems:"center", justifyContent:"center",
                    borderRadius:"50%", background:bg, color:textColor,
                    fontSize:"0.78rem", fontWeight:500,
                    boxShadow: isToday ? "0 0 0 2px var(--sage-deep)" : "none",
                    opacity: isFuture ? 0.28 : 1,
                    transition:"background 0.25s cubic-bezier(0.34,1.56,0.64,1), color 0.2s ease",
                    animation: isFuture
                      ? `fadeIn 0.25s ease ${0.02+i*0.005}s both`
                      : bothDoneDay && tapAnim[mAnimKey]
                        ? "bothDoneSparkle 0.5s cubic-bezier(0.34,1.56,0.64,1)"
                        : `gardenCellIn 0.38s cubic-bezier(0.34,1.56,0.64,1) ${cellDelay} both`,
                    ...(isToday ? { animationName:"todayRingPulse, gardenCellIn", animationDuration:"2.5s, 0.38s", animationDelay:`1s, ${cellDelay}`, animationIterationCount:"infinite, 1", animationTimingFunction:"ease-in-out, cubic-bezier(0.34,1.56,0.64,1)", animationFillMode:"none, both" } : {}),
                  }}>
                    <span>{day}</span>
                    {/* Two tiny indicator dots */}
                    {!isFuture && (
                      <div style={{ display:"flex", gap:2, marginTop:1 }}>
                        <span style={{ width:4,height:4,borderRadius:"50%",background:log.morning?(bothDoneDay?"rgba(255,255,255,0.7)":"var(--sage)"):"var(--warm-200)",transition:"background 0.2s ease" }}/>
                        <span style={{ width:4,height:4,borderRadius:"50%",background:log.evening?(bothDoneDay?"rgba(255,255,255,0.7)":"var(--mauve)"):"var(--warm-200)",transition:"background 0.2s ease" }}/>
                      </div>
                    )}
                  </div>

                  {/* Sun / Moon tap buttons */}
                  {!isFuture && (
                    <div style={{ display:"flex", gap:1, maxWidth:"100%" }}>
                      <button
                        onClick={()=>toggle(day,"morning")}
                        title="Morning watering"
                        style={{
                          width:"clamp(10px,45%,14px)", height:"clamp(10px,45%,14px)",
                          borderRadius:3, border:"none", cursor:"pointer", flexShrink:0,
                          background:log.morning?"var(--sage)":"var(--warm-100)",
                          display:"flex", alignItems:"center", justifyContent:"center",
                          transition:"all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                          animation:tapAnim[mAnimKey]?"sunTapPop 0.45s cubic-bezier(0.34,1.56,0.64,1)":"none",
                        }}
                      >
                        <SunIcon size={7} style={{ color:log.morning?"white":"var(--text-muted)" }}/>
                      </button>
                      <button
                        onClick={()=>toggle(day,"evening")}
                        title="Evening watering"
                        style={{
                          width:"clamp(10px,45%,14px)", height:"clamp(10px,45%,14px)",
                          borderRadius:3, border:"none", cursor:"pointer", flexShrink:0,
                          background:log.evening?"var(--mauve)":"var(--warm-100)",
                          display:"flex", alignItems:"center", justifyContent:"center",
                          transition:"all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                          animation:tapAnim[eAnimKey]?"moonTapPop 0.45s cubic-bezier(0.34,1.56,0.64,1)":"none",
                        }}
                      >
                        <MoonIcon size={7} style={{ color:log.evening?"white":"var(--text-muted)" }}/>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="divider"/>
        <div className="text-sm text-soft" style={{ textAlign:"center" }}>
          <SunIcon size={13} style={{ verticalAlign:"middle", marginRight:4, color:"var(--sage)" }}/>
          Morning &nbsp;·&nbsp;
          <MoonIcon size={13} style={{ verticalAlign:"middle", marginRight:4, color:"var(--mauve)" }}/>
          Evening — tap the small buttons under each date
        </div>
      </div>

      {/* ── Garden Report ── */}
      {totalDays > 0 && (
        <div
          className="card mt-lg"
          style={{
            background:"linear-gradient(135deg,rgba(168,197,181,0.1),rgba(196,181,212,0.08))",
            border:"1px solid rgba(168,197,181,0.3)",
            animation: mounted ? "reportFadeIn 0.5s ease 0.55s both" : "none",
          }}
        >
          <div className="card-title" style={{ color:"var(--sage-deep)" }}>
            <LeafIcon size={17}/> Garden Report
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.6rem" }}>
            {[
              consistencyPct===100 && <div className="flex items-center gap-sm"><Icon.Star size={16} style={{color:"var(--sage-deep)",flexShrink:0}}/><span className="text-sm">Perfect! Every plant got watered on time 🌿</span></div>,
              consistencyPct>=80&&consistencyPct<100 && <div className="flex items-center gap-sm"><Icon.CheckCircle size={16} style={{color:"var(--sage-deep)",flexShrink:0}}/><span className="text-sm">Great consistency! Your garden is thriving 🌱</span></div>,
              consistencyPct>=50&&consistencyPct<80 && <div className="flex items-center gap-sm"><Icon.AlertCircle size={16} style={{color:"#8a6520",flexShrink:0}}/><span className="text-sm">Good effort! Try not to miss the evening waterings 🌿</span></div>,
              consistencyPct<50 && <div className="flex items-center gap-sm"><Icon.AlertCircle size={16} style={{color:"var(--blush-500)",flexShrink:0}}/><span className="text-sm">Your plants need more attention — let's be consistent! 🌱</span></div>,
              <div className="flex items-center gap-sm"><Icon.Heart size={16} style={{color:"var(--blush-400)",flexShrink:0}}/><span className="text-sm">A well-watered garden = a happy home 🏡</span></div>,
            ].filter(Boolean).map((item,i)=>(
              <div key={i} style={{ animation: mounted ? `reportFadeIn 0.4s ease ${0.6+i*0.08}s both` : "none" }}>
                {item}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      {editModal && (
        <div className="modal-overlay" style={{ animation:"overlayIn 0.2s ease both" }} onClick={()=>setEditModal(null)}>
          <div className="modal" style={{ animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both" }} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <LeafIcon size={16} style={{ marginRight:6, color:"var(--sage-deep)" }}/>
                {(()=>{try{return new Date(editModal).toLocaleDateString("en-IN",{day:"numeric",month:"long"});}catch{return editModal;}})()}
              </div>
              <button className="modal-close" onClick={()=>setEditModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Watering slots</label>
              <div className="flex gap-sm">
                <button className={`chip ${logs[editModal]?.morning?"selected":""}`}
                  onClick={()=>toggle(parseInt(editModal.split("-")[2]),"morning")}>
                  <SunIcon size={13}/> Morning
                </button>
                <button className={`chip ${logs[editModal]?.evening?"selected":""}`}
                  onClick={()=>toggle(parseInt(editModal.split("-")[2]),"evening")}>
                  <MoonIcon size={13}/> Evening
                </button>
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end", marginTop:"0.5rem" }}>
              <button className="btn btn-ghost" onClick={()=>setEditModal(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className="toast success">
            <LeafIcon size={16} style={{ flexShrink:0 }}/> {toast}
          </div>
        </div>
      )}
    </div>
  );
}