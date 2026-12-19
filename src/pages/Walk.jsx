import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function WalkIcon({ size=20, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><circle cx="13" cy="4" r="1"/><path d="M7 21l2-4 3 2 2-8"/><path d="M15 21l-2-8-3 2-2-6"/><path d="M7 11l2-6 3 2 3-2 2 5"/></svg>;
}
function FireIcon({ size=16, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>;
}

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes walkCellIn {
    from { opacity:0; transform:scale(0.42); }
    60%  { transform:scale(1.22); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes walkCellPop {
    0%   { transform:scale(1); }
    22%  { transform:scale(1.4); box-shadow:0 0 0 8px rgba(106,154,132,0.22); }
    55%  { transform:scale(0.86); }
    78%  { transform:scale(1.1); }
    100% { transform:scale(1); box-shadow:0 0 0 0 rgba(106,154,132,0); }
  }
  @keyframes walkUnmarkPop {
    0%   { transform:scale(1); opacity:1; }
    40%  { transform:scale(0.68); opacity:0.4; }
    100% { transform:scale(1); opacity:1; }
  }
  @keyframes walkStatIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes walkMonthIn {
    from { opacity:0; transform:translateX(24px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes walkMonthInLeft {
    from { opacity:0; transform:translateX(-24px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes walkTodayRing {
    0%,100% { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 4px rgba(106,154,132,0.18); }
    50%      { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 7px rgba(106,154,132,0.06); }
  }
  @keyframes todayBtnPulse {
    0%,100% { box-shadow:0 4px 12px rgba(107,168,131,0.3); }
    50%      { box-shadow:0 4px 22px rgba(107,168,131,0.5), 0 0 0 4px rgba(107,168,131,0.12); }
  }
  @keyframes todayBtnPress {
    0%   { transform:scale(1); }
    30%  { transform:scale(0.93); }
    65%  { transform:scale(1.06); }
    100% { transform:scale(1); }
  }
  @keyframes fireFlicker {
    0%,100% { transform:scale(1) rotate(0deg); }
    25%      { transform:scale(1.12) rotate(-4deg); }
    50%      { transform:scale(0.92) rotate(3deg); }
    75%      { transform:scale(1.08) rotate(-2deg); }
  }
  @keyframes durationPop {
    0%   { transform:scale(1); }
    40%  { transform:scale(1.32); }
    70%  { transform:scale(0.88); }
    100% { transform:scale(1); }
  }
  @keyframes walkFooterReveal {
    from { opacity:0; transform:scale(0.85) translateY(4px); }
    to   { opacity:1; transform:scale(1) translateY(0); }
  }
  @keyframes reportFadeIn {
    from { opacity:0; transform:translateY(10px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes walkCardIn {
    from { opacity:0; transform:translateY(14px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
`;

function injectStyles() {
  if (!document.getElementById("walk-anim-styles")) {
    const s = document.createElement("style");
    s.id = "walk-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up hook ── */
function useCountUp(target, duration=750) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(()=>{
    const to=Number(target)||0;
    const start=performance.now();
    const tick=(now)=>{
      const p=Math.min((now-start)/duration,1);
      setVal(Math.round(to*(1-Math.pow(1-p,3))));
      if(p<1) raf.current=requestAnimationFrame(tick);
    };
    raf.current=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf.current);
  },[target]);
  return val;
}

export default function Walk() {
  const now = new Date();
  const [year,  setYear]   = useState(now.getFullYear());
  const [month, setMonth]  = useState(now.getMonth());
  const [logs,  setLogs]   = useState({});
  const [loading, setLoading]   = useState(true);
  const [editModal, setEditModal] = useState(null);
  const [form, setForm]         = useState({duration:30,notes:""});
  const [toast, setToast]       = useState(null);
  const [mounted, setMounted]   = useState(false);
  const [tapAnim, setTapAnim]   = useState({});
  const [navDir, setNavDir]     = useState("left");
  const [calKey, setCalKey]     = useState(0);
  const [btnPress, setBtnPress] = useState(false);
  const [durationAnim, setDurationAnim] = useState(false);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),3000); };

  const daysInMonth=new Date(year,month+1,0).getDate();
  const firstDay=new Date(year,month,1).getDay();
  const dateStr=(day)=>`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  const todayKey=dateStr(now.getDate());
  const isCurrentMonth=year===now.getFullYear()&&month===now.getMonth();

  useEffect(()=>{
    setLoading(true);
    fetch(`${API_URL}/walk?month=${month+1}&year=${year}`,{headers:{"Content-Type":"application/json"}})
      .then(r=>r.ok?r.json():[])
      .then(data=>{
        if(Array.isArray(data)){
          const map={};
          data.forEach(l=>{ const key=l.date?.split("T")[0]||l.date; if(l.walked) map[key]={id:l.id,walked:l.walked,duration:l.duration||30,notes:l.notes||""}; });
          setLogs(map);
        }
      }).catch(()=>{}).finally(()=>setLoading(false));
  },[month,year]);

  const saveLog=async(key,entry)=>{
    try{
      const res=await fetch(`${API_URL}/walk`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({date:key,walked:entry.walked,duration:entry.duration,notes:entry.notes})});
      if(res.ok){const saved=await res.json(); setLogs(prev=>({...prev,[key]:{id:saved.id,walked:saved.walked,duration:saved.duration,notes:saved.notes||""}}))}
    }catch{}
  };

  const markToday=()=>{
    const existing=logs[todayKey];
    setBtnPress(true);
    setTimeout(()=>setBtnPress(false),350);
    if(existing){
      setForm({duration:existing.duration||30,notes:existing.notes||""});
      setEditModal(todayKey);
    } else {
      // Tap animation
      setTapAnim(p=>({...p,[todayKey]:"pop"}));
      setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[todayKey];return n;}),520);
      const entry={walked:true,duration:30,notes:""};
      setLogs(prev=>({...prev,[todayKey]:entry}));
      saveLog(todayKey,entry);
      showToast("Great walk today! 🚶‍♂️");
    }
  };

  const handleDayTap=(day)=>{
    const key=dateStr(day);
    const existing=logs[key];
    if(existing){
      setForm({duration:existing.duration||30,notes:existing.notes||""});
      setEditModal(key);
    } else {
      setTapAnim(p=>({...p,[key]:"pop"}));
      setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[key];return n;}),520);
      const entry={walked:true,duration:30,notes:""};
      setLogs(prev=>({...prev,[key]:entry}));
      saveLog(key,entry);
      showToast("Walk logged!");
    }
  };

  const saveEdit=async()=>{
    const existing=logs[editModal];
    const entry={walked:existing?.walked??true,duration:Number(form.duration)||30,notes:form.notes};
    setLogs(prev=>({...prev,[editModal]:{...prev[editModal],...entry}}));
    await saveLog(editModal,entry);
    setEditModal(null);
    showToast("Updated!");
  };

  const unmarkDay=async(key)=>{
    const existing=logs[key];
    if(!existing) return;
    setTapAnim(p=>({...p,[key]:"unmark"}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[key];return n;}),400);
    const entry={...existing,walked:false};
    setLogs(prev=>({...prev,[key]:entry}));
    await saveLog(key,entry);
    setEditModal(null);
    showToast("Unmarked");
  };

  const changeDuration=(delta)=>{
    setDurationAnim(true);
    setTimeout(()=>setDurationAnim(false),350);
    setForm(p=>({...p,duration:Math.min(120,Math.max(5,p.duration+delta))}));
  };

  // Stats
  let walkedDays=0, totalMinutes=0;
  for(let d=1;d<=daysInMonth;d++){
    const log=logs[dateStr(d)];
    if(log?.walked){ walkedDays++; totalMinutes+=log.duration||30; }
  }
  const calcStreak=()=>{
    let streak=0;
    const d=new Date(now);
    while(true){
      const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      if(logs[key]?.walked){ streak++; d.setDate(d.getDate()-1); }
      else break;
    }
    return streak;
  };
  const currentStreak=calcStreak();
  const totalHours=Math.floor(totalMinutes/60);
  const remMinutes=totalMinutes%60;
  const todayLog=logs[todayKey];
  const walkedToday=todayLog?.walked;
  const daysRemaining=isCurrentMonth?daysInMonth-now.getDate():0;

  const cWalked  = useCountUp(walkedDays,    700);
  const cStreak  = useCountUp(currentStreak, 700);
  const cMinutes = useCountUp(totalMinutes,  900);
  const cDaysRem = useCountUp(daysRemaining, 600);

  const prevMonth=()=>{ setNavDir("right"); setCalKey(k=>k+1); month===0?(setMonth(11),setYear(y=>y-1)):setMonth(m=>m-1); };
  const nextMonth=()=>{ setNavDir("left");  setCalKey(k=>k+1); month===11?(setMonth(0),setYear(y=>y+1)):setMonth(m=>m+1); };

  let cellIdx=0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header" style={{animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
        <h1 className="page-title">
          <WalkIcon size={28} style={{verticalAlign:"middle",marginRight:8,color:"var(--sage-deep)"}}/>
          <em style={{fontStyle:"italic",color:"var(--sage-deep)"}}>Evening Walks</em>
        </h1>
        <p className="page-subtitle">Your daily stroll together 🌆</p>
      </div>

      {/* ── Today card ── */}
      {isCurrentMonth && (
        <div
          className="card"
          style={{
            marginBottom:"1.5rem",
            background:"linear-gradient(135deg,rgba(168,197,181,0.15),rgba(196,181,212,0.1))",
            border:`2px solid ${walkedToday?"var(--sage)":"var(--warm-200)"}`,
            transition:"border-color 0.35s ease, box-shadow 0.35s ease",
            boxShadow:walkedToday?"0 4px 20px rgba(106,154,132,0.2)":"none",
            animation:mounted?"walkCardIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.1s both":"none",
          }}
        >
          <div className="flex justify-between items-center" style={{flexWrap:"wrap",gap:"1rem"}}>
            <div>
              <div className="card-title" style={{color:walkedToday?"var(--sage-deep)":"var(--text-dark)",marginBottom:"0.25rem"}}>
                <WalkIcon size={17}/> Today — {now.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}
              </div>
              {walkedToday
                ? <div className="text-sm" style={{color:"var(--sage-deep)"}}>✓ Walked {todayLog.duration} min{todayLog.notes&&` · ${todayLog.notes}`}</div>
                : <div className="text-sm text-soft">Not logged yet — go for a walk! 🌿</div>
              }
            </div>
            <button
              onClick={markToday}
              style={{
                padding:"0.9rem 1.5rem",
                background:walkedToday?"var(--sage)":"linear-gradient(135deg,var(--sage-light),var(--sage))",
                border:"none",borderRadius:14,cursor:"pointer",
                color:walkedToday?"white":"var(--sage-deep)",
                fontFamily:"'Nunito Variable',sans-serif",fontWeight:700,fontSize:"0.9rem",
                display:"flex",alignItems:"center",gap:"0.5rem",
                boxShadow:walkedToday?"0 4px 12px rgba(107,168,131,0.3)":"none",
                animation:walkedToday
                  ? "todayBtnPulse 3s ease-in-out infinite"
                  : btnPress
                    ? "todayBtnPress 0.35s cubic-bezier(0.34,1.56,0.64,1)"
                    : "none",
                transition:"background 0.3s ease, box-shadow 0.3s ease, color 0.3s ease",
                transform:btnPress?"scale(0.93)":"scale(1)",
              }}
            >
              <WalkIcon size={18} style={{color:walkedToday?"white":"var(--sage-deep)"}}/>
              {walkedToday?"Walked ✓":"Mark Walk Done"}
            </button>
          </div>
        </div>
      )}

      {/* ── Stat Cards ── */}
      <div className="stats-grid">
        {[
          {cls:"sage",    icon:<Icon.CheckCircle/>,  label:"Walks This Month", val:cWalked,  suffix:"",     delay:"0.08s"},
          {cls:"pink",    icon:<FireIcon/>,           label:"Current Streak",   val:cStreak,  suffix:" days", delay:"0.15s"},
          {cls:"lavender",icon:<Icon.Clock/>,         label:"Time This Month",  val:null,     suffix:"",     delay:"0.22s",
            custom: totalHours>0?`${totalHours}h ${remMinutes}m`:`${cMinutes}m`},
          {cls:"mauve",   icon:<Icon.Calendar/>,      label:"Days Remaining",   val:cDaysRem, suffix:"",     delay:"0.29s"},
        ].map(({cls,icon,label,val,suffix,delay,custom})=>(
          <div key={label} className={`stat-card ${cls}`}
            style={{animation:mounted?`walkStatIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both`:"none"}}>
            <div className="stat-card-icon"
              style={{animation:label==="Current Streak"&&currentStreak>=3?"fireFlicker 1.5s ease-in-out infinite":"none"}}>
              {icon}
            </div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{fontSize:custom?"1.2rem":"1.6rem"}}>
              {custom || `${val}${suffix}`}
            </div>
          </div>
        ))}
      </div>

      {/* ── Calendar ── */}
      <div className="card" style={{animation:mounted?"walkStatIn 0.5s ease 0.35s both":"none"}}>
        {/* Month nav */}
        <div className="flex justify-between items-center" style={{marginBottom:"1.5rem"}}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
            style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}>
            <Icon.ChevronLeft size={16}/><span className="vv-sr-only">Previous month</span>
          </button>
          <h2 key={`${month}-${year}`} className="font-serif"
            style={{fontSize:"1.4rem",fontWeight:600,animation:`${navDir==="left"?"walkMonthIn":"walkMonthInLeft"} 0.35s cubic-bezier(0.34,1.56,0.64,1) both`}}>
            {MONTHS[month]} {year}
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
            style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}>
            <span className="vv-sr-only">Next month</span><Icon.ChevronRight size={16}/>
          </button>
        </div>

        {/* Legend */}
        <div className="flex gap-md" style={{marginBottom:"1rem",flexWrap:"wrap"}}>
          <div className="flex items-center gap-sm">
            <span style={{width:12,height:12,borderRadius:"50%",background:"var(--sage)",display:"inline-block"}}/>
            <span className="text-sm text-soft">Walked</span>
          </div>
          <div className="flex items-center gap-sm">
            <span style={{width:12,height:12,borderRadius:"50%",background:"var(--warm-100)",border:"1px solid var(--warm-200)",display:"inline-block"}}/>
            <span className="text-sm text-soft">Missed</span>
          </div>
          <span className="text-sm text-soft">Tap to mark · Tap again to edit</span>
        </div>

        {loading ? (
          <div style={{textAlign:"center",padding:"2rem"}}>
            <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--sage)"}}/>
          </div>
        ) : (
          <div key={calKey} className="cal-grid"
            style={{animation:`${navDir==="left"?"walkMonthIn":"walkMonthInLeft"} 0.38s cubic-bezier(0.34,1.56,0.64,1) both`}}>
            {DAYS.map(d=><div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i)=><div key={`e${i}`} className="cal-day empty"/>)}

            {Array(daysInMonth).fill(null).map((_,i)=>{
              const day=i+1, key=dateStr(day), log=logs[key];
              const isToday=isCurrentMonth&&day===now.getDate();
              const isFuture=new Date(key)>now;
              const walked=log?.walked;
              const anim=tapAnim[key];
              const ci=cellIdx++;

              let tapStyle="none";
              if(anim==="pop")    tapStyle="walkCellPop 0.5s cubic-bezier(0.34,1.56,0.64,1)";
              else if(anim==="unmark") tapStyle="walkUnmarkPop 0.35s ease";

              return (
                <button key={day}
                  className={`cal-day ${walked?"delivered":""} ${isToday?"today":""}`}
                  onClick={()=>!isFuture&&handleDayTap(day)}
                  style={{
                    cursor:isFuture?"default":"pointer",
                    position:"relative",userSelect:"none",
                    opacity:isFuture?0.28:1,
                    transition:"background 0.2s ease",
                    animation: anim
                      ? tapStyle
                      : walked
                        ? `walkCellIn 0.42s cubic-bezier(0.34,1.56,0.64,1) ${0.03+ci*0.018}s both`
                        : `fadeIn 0.3s ease ${0.02+i*0.007}s both`,
                    ...(isToday&&!anim?{
                      animationName:"walkTodayRing, walkCellIn",
                      animationDuration:"2.5s, 0.42s",
                      animationDelay:`1s, ${0.03+ci*0.018}s`,
                      animationIterationCount:"infinite, 1",
                      animationTimingFunction:"ease-in-out, cubic-bezier(0.34,1.56,0.64,1)",
                      animationFillMode:"none, both",
                    }:{}),
                  }}>
                  <span>{day}</span>
                  {walked && (
                    <span style={{position:"absolute",top:1,right:1,fontSize:"0.45rem",opacity:0.6,animation:"walkCellIn 0.3s ease both"}}>✏️</span>
                  )}
                  {walked&&log.duration&&log.duration!==30&&(
                    <span style={{position:"absolute",bottom:1,fontSize:"0.42rem",color:"var(--sage-deep)",fontWeight:700}}>
                      {log.duration}m
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider"/>
        <div style={{
          textAlign:"center",
          animation:mounted?"walkFooterReveal 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.5s both":"none",
        }}>
          <span className="text-sm text-soft">
            {walkedDays} walk{walkedDays!==1?"s":""} ·{" "}
            <strong style={{color:"var(--sage-deep)",fontFamily:"'Fraunces Variable',serif"}}>
              {totalHours>0?`${totalHours}h ${remMinutes}m`:`${totalMinutes}m`}
            </strong>
            {" "}this month
          </span>
        </div>
      </div>

      {/* ── Walk Report ── */}
      <div
        className="card mt-lg"
        style={{
          background:"linear-gradient(135deg,rgba(168,197,181,0.1),rgba(196,181,212,0.08))",
          border:"1px solid rgba(168,197,181,0.3)",
          animation:mounted?"walkCardIn 0.5s ease 0.5s both":"none",
        }}
      >
        <div className="card-title" style={{color:"var(--sage-deep)"}}>
          <FireIcon size={17} style={{animation:currentStreak>=3?"fireFlicker 1.5s ease-in-out infinite":"none"}}/> Walk Report
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:"0.6rem"}}>
          {[
            currentStreak>=7 && <div key="s7" className="flex items-center gap-sm"><Icon.Star size={16} style={{color:"var(--sage-deep)",flexShrink:0}}/><span className="text-sm">🔥 {currentStreak} day streak! You're on fire!</span></div>,
            currentStreak>=3&&currentStreak<7 && <div key="s3" className="flex items-center gap-sm"><Icon.CheckCircle size={16} style={{color:"var(--sage-deep)",flexShrink:0}}/><span className="text-sm">Keep going! {currentStreak} days in a row 💪</span></div>,
            currentStreak===0&&walkedDays>0 && <div key="s0" className="flex items-center gap-sm"><Icon.AlertCircle size={16} style={{color:"#8a6520",flexShrink:0}}/><span className="text-sm">Streak broken — let's get back out there tonight!</span></div>,
            walkedDays===0 && <div key="nw" className="flex items-center gap-sm"><WalkIcon size={16} style={{color:"var(--blush-400)",flexShrink:0}}/><span className="text-sm">No walks logged yet this month — start today!</span></div>,
            <div key="heart" className="flex items-center gap-sm"><Icon.Heart size={16} style={{color:"var(--blush-400)",flexShrink:0}}/><span className="text-sm">Evening walks together = healthier & happier 💕</span></div>,
          ].filter(Boolean).map((item,i)=>(
            <div key={i} style={{animation:mounted?`reportFadeIn 0.4s ease ${0.5+i*0.08}s both`:"none"}}>{item}</div>
          ))}
        </div>
      </div>

      {/* ── Edit Modal ── */}
      {editModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setEditModal(null)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <WalkIcon size={16} style={{marginRight:6,color:"var(--sage-deep)"}}/>
                {(()=>{ try{return new Date(editModal).toLocaleDateString("en-IN",{day:"numeric",month:"long"});}catch{return editModal;} })()}
              </div>
              <button className="modal-close" onClick={()=>setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="duration">
                  <label className="form-label">Duration (minutes)</label>
                  <div className="flex gap-sm items-center">
                    <button className="btn btn-ghost btn-sm" style={{fontSize:"1.2rem",padding:"0.3rem 0.8rem"}}
                      onClick={()=>changeDuration(-5)}>−</button>
                    <span style={{
                      fontSize:"1.6rem",fontFamily:"'Fraunces Variable',serif",
                      minWidth:48,textAlign:"center",fontWeight:600,color:"var(--sage-deep)",
                      display:"inline-block",
                      animation:durationAnim?"durationPop 0.35s cubic-bezier(0.34,1.56,0.64,1)":"none",
                    }}>
                      {form.duration}
                    </span>
                    <button className="btn btn-ghost btn-sm" style={{fontSize:"1.2rem",padding:"0.3rem 0.8rem"}}
                      onClick={()=>changeDuration(5)}>+</button>
                    <span className="text-sm text-soft">min</span>
                  </div>
                  <div className="chip-group mt-sm">
                    {[15,20,30,45,60].map(m=>(
                      <button key={m} className={`chip ${form.duration===m?"selected":""}`}
                        onClick={()=>{ setDurationAnim(true); setTimeout(()=>setDurationAnim(false),350); setForm(p=>({...p,duration:m})); }}>
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>,
                <div className="form-group" key="notes">
                  <label className="form-label">Notes (optional)</label>
                  <input className="form-input" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="e.g. 2 rounds, rainy day..."/>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"space-between",marginTop:"0.5rem"}}>
                  <button className="btn btn-danger btn-sm" onClick={()=>unmarkDay(editModal)}>
                    <Icon.X size={14}/> Unmark
                  </button>
                  <div className="flex gap-sm">
                    <button className="btn btn-ghost" onClick={()=>setEditModal(null)}>Cancel</button>
                    <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                  </div>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.08+i*0.09}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className="toast success"><WalkIcon size={16} style={{flexShrink:0}}/> {toast}</div>
        </div>
      )}
    </div>
  );
}