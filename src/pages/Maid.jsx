import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HDR     = { "Content-Type": "application/json" };

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes maidCellIn {
    from { opacity:0; transform:scale(0.42); }
    60%  { transform:scale(1.2); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes maidPresentPop {
    0%   { transform:scale(1); }
    22%  { transform:scale(1.38); box-shadow:0 0 0 8px rgba(106,154,132,0.22); }
    55%  { transform:scale(0.86); }
    78%  { transform:scale(1.1); }
    100% { transform:scale(1); box-shadow:0 0 0 0 rgba(106,154,132,0); }
  }
  @keyframes maidAbsentPop {
    0%   { transform:scale(1); }
    22%  { transform:scale(1.28); box-shadow:0 0 0 7px rgba(236,89,148,0.22); }
    55%  { transform:scale(0.9); }
    78%  { transform:scale(1.08); }
    100% { transform:scale(1); box-shadow:0 0 0 0 rgba(236,89,148,0); }
  }
  @keyframes maidClearPop {
    0%   { transform:scale(1); opacity:1; }
    40%  { transform:scale(0.68); opacity:0.5; }
    100% { transform:scale(1); opacity:1; }
  }
  @keyframes maidStatIn {
    from { opacity:0; transform:translateY(18px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes maidMonthIn {
    from { opacity:0; transform:translateX(26px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes maidMonthInLeft {
    from { opacity:0; transform:translateX(-26px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes maidTodayRing {
    0%,100% { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 4px rgba(106,154,132,0.18); }
    50%      { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 7px rgba(106,154,132,0.07); }
  }
  @keyframes maidSalaryReveal {
    from { opacity:0; transform:scale(0.82) translateY(5px); }
    to   { opacity:1; transform:scale(1) translateY(0); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
`;

function injectStyles() {
  if (!document.getElementById("maid-anim-styles")) {
    const s = document.createElement("style");
    s.id = "maid-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up hook ── */
function useCountUp(target, duration=750) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(()=>{
    const to = Number(target)||0;
    const start = performance.now();
    const tick = (now)=>{
      const p = Math.min((now-start)/duration,1);
      setVal(Math.round(to*(1-Math.pow(1-p,3))));
      if(p<1) raf.current=requestAnimationFrame(tick);
    };
    raf.current=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf.current);
  },[target]);
  return val;
}

export default function Maid() {
  const now = new Date();
  const [year,  setYear]    = useState(now.getFullYear());
  const [month, setMonth]   = useState(now.getMonth());
  const [logs,  setLogs]    = useState({});
  const [settings, setSettings] = useState({ dailyWage:150 });
  const [settingsModal, setSettingsModal] = useState(false);
  const [editModal, setEditModal]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState(null);
  const [mounted, setMounted]   = useState(false);
  const [tapAnim, setTapAnim]   = useState({}); // { dateKey: "present"|"absent"|"clear" }
  const [navDir, setNavDir]     = useState("left");
  const [calKey, setCalKey]     = useState(0);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),3000); };

  useEffect(()=>{
    fetch(`${API_URL}/maid/settings`,{headers:HDR})
      .then(r=>r.ok?r.json():null)
      .then(d=>{ if(d) setSettings({dailyWage:d.dailyWage||150}); })
      .catch(()=>{});
  },[]);

  useEffect(()=>{
    setLoading(true);
    fetch(`${API_URL}/maid?month=${month+1}&year=${year}`,{headers:HDR})
      .then(r=>r.ok?r.json():[])
      .then(data=>{
        if(Array.isArray(data)){
          const map={};
          data.forEach(l=>{ map[l.date?.split("T")[0]||l.date]=Boolean(l.present); });
          setLogs(map);
        }
      })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[month,year]);

  const daysInMonth = new Date(year,month+1,0).getDate();
  const firstDay    = new Date(year,month,1).getDay();
  const ds=(d)=>`${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;

  const saveLog=async(key,present)=>{
    try{ await fetch(`${API_URL}/maid`,{method:"POST",headers:HDR,body:JSON.stringify({date:key,present})}); }catch{}
  };

  const tap=(day)=>{
    const key=ds(day);
    if(!(key in logs)){
      // First tap → mark present with pop
      setTapAnim(p=>({...p,[key]:"present"}));
      setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[key];return n;}),500);
      setLogs(p=>({...p,[key]:true}));
      saveLog(key,true);
      showToast("Maid came! ✅");
    } else {
      setEditModal({day,key,present:logs[key]});
    }
  };

  const saveEdit=()=>{
    const anim=editModal.present?"present":"absent";
    setTapAnim(p=>({...p,[editModal.key]:anim}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[editModal.key];return n;}),500);
    setLogs(p=>({...p,[editModal.key]:editModal.present}));
    saveLog(editModal.key,editModal.present);
    setEditModal(null);
    showToast("Updated!");
  };

  const unmark=()=>{
    setTapAnim(p=>({...p,[editModal.key]:"clear"}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[editModal.key];return n;}),400);
    setLogs(p=>{ const n={...p}; delete n[editModal.key]; return n; });
    fetch(`${API_URL}/maid/delete`,{method:"POST",headers:HDR,body:JSON.stringify({date:editModal.key})}).catch(()=>{});
    setEditModal(null);
    showToast("Unmarked");
  };

  const saveSettings=async()=>{
    try{ await fetch(`${API_URL}/maid/settings`,{method:"PUT",headers:HDR,body:JSON.stringify({dailyWage:settings.dailyWage,offDays:""})}); }catch{}
    setSettingsModal(false); showToast("Saved!");
  };

  const prev=()=>{
    setNavDir("right"); setCalKey(k=>k+1);
    month===0?(setMonth(11),setYear(y=>y-1)):setMonth(m=>m-1);
  };
  const next=()=>{
    setNavDir("left"); setCalKey(k=>k+1);
    month===11?(setMonth(0),setYear(y=>y+1)):setMonth(m=>m+1);
  };

  let present=0, absent=0;
  for(let d=1;d<=daysInMonth;d++){
    const v=logs[ds(d)];
    if(v===true)  present++;
    if(v===false) absent++;
  }
  const salary = present * Number(settings.dailyWage||0);

  const cPresent = useCountUp(present, 700);
  const cAbsent  = useCountUp(absent,  700);
  const cDays    = useCountUp(daysInMonth, 600);
  const cSalary  = useCountUp(salary, 900);

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div>
          <h1 className="page-title">
            <Icon.Broom size={28} style={{verticalAlign:"middle",marginRight:8,color:"var(--blush-400)"}}/>
            <em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Maid Attendance</em>
          </h1>
          <p className="page-subtitle">Tap to mark · Tap again to edit</p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={()=>setSettingsModal(true)}
          style={{animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.3s both":"none"}}
        >
          <Icon.Settings size={14}/> Settings
        </button>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stats-grid">
        {[
          {cls:"sage",     icon:<Icon.CheckCircle/>, label:"Present",      val:cPresent, suffix:"",   delay:"0.05s"},
          {cls:"pink",     icon:<Icon.X/>,           label:"Absent",       val:cAbsent,  suffix:"",   delay:"0.12s"},
          {cls:"lavender", icon:<Icon.Calendar/>,    label:"Working Days", val:cDays,    suffix:"",   delay:"0.19s"},
          {cls:"mauve",    icon:<Icon.IndianRupee/>, label:"Salary",       val:cSalary,  prefix:"₹", delay:"0.26s"},
        ].map(({cls,icon,label,val,prefix,suffix,delay})=>(
          <div key={label} className={`stat-card ${cls}`}
            style={{animation:mounted?`maidStatIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both`:"none"}}>
            <div className="stat-card-icon">{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{fontSize:label==="Salary"?"1.4rem":"1.6rem"}}>
              {prefix}{val.toLocaleString("en-IN")}{suffix}
            </div>
          </div>
        ))}
      </div>

      {/* ── Calendar ── */}
      <div className="card" style={{animation:mounted?"maidStatIn 0.5s ease 0.3s both":"none"}}>
        {/* Month nav */}
        <div className="flex justify-between items-center" style={{marginBottom:"1.5rem"}}>
          <button className="btn btn-ghost btn-sm" onClick={prev}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.88)"}
            onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
            style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}>
            <Icon.ChevronLeft size={16}/><span className="vv-sr-only">Previous month</span>
          </button>
          <h2
            key={`${month}-${year}`}
            className="font-serif"
            style={{
              fontSize:"1.4rem",fontWeight:600,
              animation:`${navDir==="left"?"maidMonthIn":"maidMonthInLeft"} 0.35s cubic-bezier(0.34,1.56,0.64,1) both`,
            }}
          >
            {MONTHS[month]} {year}
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={next}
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
            <span className="text-sm text-soft">Present</span>
          </div>
          <div className="flex items-center gap-sm">
            <span style={{width:12,height:12,borderRadius:"50%",background:"var(--blush-50)",border:"1px solid var(--blush-200)",display:"inline-block"}}/>
            <span className="text-sm text-soft">Absent</span>
          </div>
        </div>

        {loading ? (
          <div style={{textAlign:"center",padding:"2rem"}}>
            <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
          </div>
        ) : (
          <div
            key={calKey}
            className="cal-grid"
            style={{animation:`${navDir==="left"?"maidMonthIn":"maidMonthInLeft"} 0.38s cubic-bezier(0.34,1.56,0.64,1) both`}}
          >
            {DAYS.map(d=><div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i)=><div key={`e${i}`} className="cal-day empty"/>)}

            {Array(daysInMonth).fill(null).map((_,i)=>{
              const day=i+1, key=ds(day), val=logs[key];
              const isToday=year===now.getFullYear()&&month===now.getMonth()&&day===now.getDate();
              const anim=tapAnim[key];

              // Border + bg + color
              const border = val===true  ? "var(--sage)"
                : val===false ? "var(--blush-200)"
                : isToday     ? "var(--sage-deep)"
                : "transparent";
              const bg = val===true  ? "var(--sage)"
                : val===false ? "rgba(236,89,148,0.15)"
                : "transparent";
              const color = val===true  ? "white"
                : val===false ? "var(--blush-500)"
                : "var(--text-dark)";
              const fw = val!==undefined ? 600 : 400;

              // Tap animation override
              let tapStyle="none";
              if (anim==="present") tapStyle="maidPresentPop 0.48s cubic-bezier(0.34,1.56,0.64,1)";
              else if (anim==="absent") tapStyle="maidAbsentPop 0.4s cubic-bezier(0.34,1.56,0.64,1)";
              else if (anim==="clear")  tapStyle="maidClearPop 0.35s ease";

              return (
                <button
                  key={day}
                  onClick={()=>tap(day)}
                  style={{
                    aspectRatio:"1", borderRadius:"50%",
                    border:`2px solid ${border}`,
                    background:bg, color, cursor:"pointer",
                    fontSize:"0.78rem", fontWeight:fw,
                    userSelect:"none", position:"relative",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    flexDirection:"column",
                    transition:"background 0.2s ease, border-color 0.2s ease, color 0.2s ease",
                    animation: anim
                      ? tapStyle
                      : `maidCellIn 0.42s cubic-bezier(0.34,1.56,0.64,1) ${0.03+i*0.018}s both`,
                    ...(isToday && !anim
                      ? {
                          animationName:"maidTodayRing, maidCellIn",
                          animationDuration:"2.5s, 0.42s",
                          animationDelay:`1s, ${0.03+i*0.018}s`,
                          animationIterationCount:"infinite, 1",
                          animationTimingFunction:"ease-in-out, cubic-bezier(0.34,1.56,0.64,1)",
                          animationFillMode:"none, both",
                        }
                      : {}),
                  }}
                >
                  {day}
                  {val!==undefined && (
                    <span style={{
                      position:"absolute", top:1, right:1,
                      fontSize:"0.38rem", opacity:0.6,
                      animation:"maidCellIn 0.3s ease both",
                    }}>✏️</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider"/>

        {/* Salary summary */}
        <div style={{
          textAlign:"center",
          animation:mounted?"maidSalaryReveal 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.5s both":"none",
        }}>
          <div className="text-sm text-soft">
            ₹{settings.dailyWage}/day · {present} × ₹{settings.dailyWage} ={" "}
            <strong style={{color:"var(--blush-500)",fontFamily:"'Fraunces Variable',serif",fontSize:"1.05rem"}}>
              ₹{salary.toLocaleString("en-IN")}
            </strong>
          </div>
        </div>
      </div>

      {/* ── Edit Modal ── */}
      {editModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setEditModal(null)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editModal.day} {MONTHS[month]}</div>
              <button className="modal-close" onClick={()=>setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="present">
                  <label className="form-label">Did maid come?</label>
                  <div className="flex gap-sm">
                    <button
                      className={`chip ${editModal.present===true?"selected":""}`}
                      onClick={()=>setEditModal(p=>({...p,present:true}))}
                      style={{flex:1,justifyContent:"center"}}
                    >
                      <Icon.CheckCircle size={14}/> Present
                    </button>
                    <button
                      className={`chip ${editModal.present===false?"selected":""}`}
                      onClick={()=>setEditModal(p=>({...p,present:false}))}
                      style={{flex:1,justifyContent:"center"}}
                    >
                      <Icon.X size={14}/> Absent
                    </button>
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"space-between",marginTop:"1rem"}}>
                  <button className="btn btn-danger btn-sm" onClick={unmark}>
                    <Icon.Trash size={14}/> Unmark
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

      {/* ── Settings Modal ── */}
      {settingsModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setSettingsModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Maid Settings</div>
              <button className="modal-close" onClick={()=>setSettingsModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="wage">
                  <label className="form-label">Daily Wage (₹)</label>
                  <input type="number" className="form-input" value={settings.dailyWage}
                    onChange={e=>setSettings(s=>({...s,dailyWage:parseFloat(e.target.value)||0}))} autoFocus/>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"1rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setSettingsModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveSettings}>Save</button>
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
          <div className="toast success"><Icon.CheckCircle size={16}/> {toast}</div>
        </div>
      )}
    </div>
  );
}