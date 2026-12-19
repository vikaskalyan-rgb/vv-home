import { localISO } from "../lib/date";
import { confirmDialog } from "../lib/ui";
import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL  = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const MONTHS   = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS     = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const SYMPTOMS = ["Cramps","Headache","Bloating","Fatigue","Mood swings","Back pain","Nausea","Spotting"];
const FLOWS    = ["Light","Medium","Heavy"];
const MOODS    = ["😊 Happy","😐 Neutral","😔 Sad","😤 Irritable","😌 Calm","😴 Tired"];

const TABLET_TYPES = {
  postpone: {
    label:"Postpone Period", emoji:"⏩",
    color:"var(--mauve)", bg:"rgba(196,181,212,0.12)",
    border:"rgba(196,181,212,0.4)", desc:"Delay period start date",
    example:"e.g. Primolut-N, Norethisterone",
  },
  induce: {
    label:"Induce Period", emoji:"⏪",
    color:"var(--blush-500)", bg:"rgba(236,89,148,0.08)",
    border:"rgba(236,89,148,0.25)", desc:"Bring period on earlier",
    example:"e.g. Primolut-N (low dose)",
  },
};

function PillIcon({ size=20, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>;
}

function today() { return localISO(); }
function fmtDate(d) { if(!d)return""; try{return new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});}catch{return d;} }
function daysBetween(a,b) { try{return Math.round((new Date(b)-new Date(a))/(1000*60*60*24));}catch{return 0;} }

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes periodCellIn {
    from { opacity:0; transform:scale(0.45); }
    60%  { transform:scale(1.2); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes periodDayPop {
    0%   { transform:scale(1); }
    20%  { transform:scale(1.38); box-shadow:0 0 0 8px rgba(236,89,148,0.22); }
    55%  { transform:scale(0.88); }
    78%  { transform:scale(1.1); }
    100% { transform:scale(1); }
  }
  @keyframes fertileCellIn {
    from { opacity:0; transform:scale(0.7); }
    to   { opacity:0.75; transform:scale(1); }
  }
  @keyframes periodStatIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes historyRowIn {
    from { opacity:0; transform:translateX(-12px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes tabletBannerIn {
    from { opacity:0; transform:translateY(-10px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes tabletCardIn {
    from { opacity:0; transform:translateY(14px) scale(0.95); }
    60%  { transform:translateY(-2px) scale(1.02); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes tabContentIn {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes periodMonthIn {
    from { opacity:0; transform:translateX(24px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes periodMonthInLeft {
    from { opacity:0; transform:translateX(-24px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes todayRingPeriod {
    0%,100% { box-shadow:0 0 0 2px var(--blush-400), 0 0 0 4px rgba(236,89,148,0.15); }
    50%      { box-shadow:0 0 0 2px var(--blush-400), 0 0 0 7px rgba(236,89,148,0.06); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes ongoingGlow {
    0%,100% { box-shadow:0 2px 12px rgba(196,31,96,0.08); }
    50%      { box-shadow:0 4px 24px rgba(196,31,96,0.18), 0 0 0 2px rgba(196,31,96,0.06); }
  }
  @keyframes pillIconSpin {
    from { transform:rotate(-20deg) scale(0.85); opacity:0; }
    to   { transform:rotate(0deg) scale(1); opacity:1; }
  }
`;

function injectStyles() {
  if (!document.getElementById("periods-anim-styles")) {
    const s = document.createElement("style");
    s.id = "periods-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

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

export default function Periods() {
  const now = new Date();
  const [year,  setYear]   = useState(now.getFullYear());
  const [month, setMonth]  = useState(now.getMonth());
  const [logs,  setLogs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]   = useState(null);
  const [form,  setForm]    = useState({flow:"Medium",symptoms:[],mood:"",notes:""});
  const [toast, setToast]   = useState(null);
  const [tablets, setTablets]         = useState([]);
  const [tabletModal, setTabletModal] = useState(false);
  const [activeTab, setActiveTab]     = useState("periods");
  const [tabletForm, setTabletForm]   = useState({type:"postpone",medicine:"",dosage:"",startDate:today(),endDate:"",notes:"",status:"ongoing"});
  const [mounted, setMounted]         = useState(false);
  const [tapAnim, setTapAnim]         = useState({});
  const [navDir,  setNavDir]          = useState("left");
  const [calKey,  setCalKey]          = useState(0);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  useEffect(()=>{
    const anyOpen=!!modal||!!tabletModal;
    document.body.style.overflow=anyOpen?"hidden":"";
    return ()=>{ document.body.style.overflow=""; };
  },[modal,tabletModal]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),3000); };

  useEffect(()=>{
    fetch(`${API_URL}/periods`,{headers:{"Content-Type":"application/json"}})
      .then(r=>r.ok?r.json():[])
      .then(data=>{
        if(Array.isArray(data)){
          const normalized=data.map(l=>({...l,date:l.date?.split("T")[0]||l.date,symptoms:typeof l.symptoms==="string"?l.symptoms.split(",").filter(Boolean):(Array.isArray(l.symptoms)?l.symptoms:[])}));
          setLogs(normalized);
        }
      }).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  useEffect(()=>{
    fetch(`${API_URL}/health/tablets`,{headers:{"Content-Type":"application/json"}})
      .then(r=>r.ok?r.json():[])
      .then(data=>{ if(Array.isArray(data)) setTablets(data); })
      .catch(()=>{});
  },[]);

  const safeLogs    = Array.isArray(logs)?logs:[];
  const safeTablets = Array.isArray(tablets)?tablets:[];
  const periodDatesSet = new Set(safeLogs.map(l=>l.date));
  const daysInMonth = new Date(year,month+1,0).getDate();
  const firstDay    = new Date(year,month,1).getDay();

  const openDay=(day)=>{
    const dateStr=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    // Tap animation
    setTapAnim(p=>({...p,[dateStr]:true}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[dateStr];return n;}),520);
    setModal(dateStr);
    const existing=safeLogs.find(l=>l.date===dateStr);
    setForm(existing?{flow:existing.flow||"Medium",symptoms:Array.isArray(existing.symptoms)?existing.symptoms:[],mood:existing.mood||"",notes:existing.notes||""}:{flow:"Medium",symptoms:[],mood:"",notes:""});
  };

  const saveLog=async()=>{
    const payload={date:modal,flow:form.flow,mood:form.mood,notes:form.notes,symptoms:form.symptoms};
    try{
      const existing=safeLogs.find(l=>l.date===modal);
      if(existing){
        await fetch(`${API_URL}/periods/${existing.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
        setLogs(prev=>prev.map(l=>l.date===modal?{...l,...payload,symptoms:form.symptoms}:l));
      } else {
        const res=await fetch(`${API_URL}/periods`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
        const saved=res.ok?await res.json():null;
        setLogs(prev=>[...prev,saved?{...saved,date:saved.date?.split("T")[0]||modal,symptoms:form.symptoms}:{...payload,id:Date.now()}]);
      }
    }catch{
      const existing=safeLogs.find(l=>l.date===modal);
      if(existing) setLogs(prev=>prev.map(l=>l.date===modal?{...l,...payload}:l));
      else setLogs(prev=>[...prev,{...payload,id:Date.now()}]);
    }
    setModal(null);
    showToast("Logged! 💕");
  };

  const removeLog=async(log)=>{
    if (!(await confirmDialog({ title:"Delete this log?", confirmLabel:"Delete", danger:true }))) return;
    try{ await fetch(`${API_URL}/periods/${log.id}`,{method:"DELETE",headers:{"Content-Type":"application/json"}}); }catch{}
    setLogs(prev=>prev.filter(l=>l.date!==log.date));
  };

  const saveTablet=async()=>{
    if(!tabletForm.startDate) return;
    const payload={...tabletForm};
    try{
      const res=await fetch(`${API_URL}/health/tablets`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const saved=res.ok?await res.json():null;
      setTablets(prev=>[saved||{...payload,id:Date.now()},...prev]);
    }catch{ setTablets(prev=>[{...payload,id:Date.now()},...prev]); }
    setTabletModal(false);
    setTabletForm({type:"postpone",medicine:"",dosage:"",startDate:today(),endDate:"",notes:"",status:"ongoing"});
    showToast("Tablet course logged! 💊");
  };

  const deleteTablet=async(id)=>{
    if (!(await confirmDialog({ title:"Delete this reminder?", confirmLabel:"Delete", danger:true }))) return;
    try{ await fetch(`${API_URL}/health/tablets/${id}`,{method:"DELETE",headers:{"Content-Type":"application/json"}}); }catch{}
    setTablets(prev=>prev.filter(t=>t.id!==id));
    showToast("Removed");
  };

  const markTabletDone=async(t)=>{
    const updated={...t,status:"completed"};
    try{ await fetch(`${API_URL}/health/tablets/${t.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(updated)}); }catch{}
    setTablets(prev=>prev.map(x=>x.id===t.id?updated:x));
    showToast("Marked complete! ✅");
  };

  const avgCycle=safeLogs.length>1?(()=>{
    const sorted=[...safeLogs].sort((a,b)=>new Date(a.date)-new Date(b.date));
    const diffs=sorted.slice(1).map((l,i)=>{ try{return(new Date(l.date)-new Date(sorted[i].date))/(1000*60*60*24);}catch{return 28;} });
    return Math.round(diffs.reduce((a,b)=>a+b,0)/diffs.length);
  })():28;

  let nextPredicted=null;
  if(safeLogs.length>0){
    const sorted=[...safeLogs].sort((a,b)=>new Date(b.date)-new Date(a.date));
    try{ const last=new Date(sorted[0].date); last.setDate(last.getDate()+avgCycle); nextPredicted=last; }catch{}
  }

  const prevMonth=()=>{ setNavDir("right"); setCalKey(k=>k+1); month===0?(setMonth(11),setYear(y=>y-1)):setMonth(m=>m-1); };
  const nextMonth=()=>{ setNavDir("left");  setCalKey(k=>k+1); month===11?(setMonth(0),setYear(y=>y+1)):setMonth(m=>m+1); };

  const ongoingTablets=safeTablets.filter(t=>t.status==="ongoing");
  const cAvgCycle=useCountUp(avgCycle,700);
  const cLogged=useCountUp(safeLogs.length,700);

  let dayIdx=0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div style={{animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
          <h1 className="page-title">
            <Icon.Flower size={28} style={{verticalAlign:"middle",marginRight:8,color:"var(--blush-400)"}}/>
            <em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Varsha's Health</em>
          </h1>
          <p className="page-subtitle">Period tracking & medication log 💕</p>
        </div>
      </div>

      {/* ── Tab switcher ── */}
      <div className="flex gap-sm mb-lg" style={{background:"var(--warm-50)",padding:"0.35rem",borderRadius:14,width:"fit-content",animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.15s both":"none"}}>
        {[
          {key:"periods",label:"Periods",Icon:()=><Icon.Flower size={15}/>,active:"var(--blush-500)"},
          {key:"tablets",label:"Tablets",Icon:()=><PillIcon size={15}/>,active:"var(--mauve-deep)"},
        ].map(({key,label,Icon:TabIcon,active})=>(
          <button key={key} onClick={()=>setActiveTab(key)} style={{
            padding:"0.55rem 1.2rem",borderRadius:10,border:"none",cursor:"pointer",
            fontFamily:"'Nunito Variable',sans-serif",fontWeight:600,fontSize:"0.88rem",
            background:activeTab===key?"white":"transparent",
            color:activeTab===key?active:"var(--text-soft)",
            boxShadow:activeTab===key?"0 2px 8px rgba(196,31,96,0.1)":"none",
            transition:"all 0.25s cubic-bezier(0.34,1.56,0.64,1)",
            display:"flex",alignItems:"center",gap:"0.4rem",position:"relative",
            transform:activeTab===key?"scale(1.02)":"scale(1)",
          }}>
            <TabIcon/> {label}
            {key==="tablets"&&ongoingTablets.length>0&&(
              <span style={{position:"absolute",top:-4,right:-4,width:16,height:16,borderRadius:"50%",background:"var(--blush-500)",color:"white",fontSize:"0.6rem",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,animation:"periodDayPop 0.5s ease both"}}>
                {ongoingTablets.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ══ PERIODS TAB ══ */}
      {activeTab==="periods" && (
        <div key="periods" style={{animation:"tabContentIn 0.35s ease both"}}>
          {/* Stat cards */}
          <div className="stats-grid">
            {[
              {cls:"pink",   icon:<Icon.Clock/>,    label:"Avg Cycle",        val:cAvgCycle, suffix:" days", delay:"0.1s"},
              {cls:"mauve",  icon:<Icon.Calendar/>,  label:"Days Logged",      val:cLogged,   suffix:"",     delay:"0.17s"},
              {cls:"sage",   icon:<Icon.Star/>,      label:"Next Period (est.)",val:null,      suffix:"",     delay:"0.24s", custom: nextPredicted?nextPredicted.toLocaleDateString("en-IN",{day:"numeric",month:"short"}):"Log more"},
            ].map(({cls,icon,label,val,suffix,delay,custom})=>(
              <div key={label} className={`stat-card ${cls}`}
                style={{animation:mounted?`periodStatIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both`:"none"}}>
                <div className="stat-card-icon">{icon}</div>
                <div className="stat-label">{label}</div>
                <div className="stat-value" style={{fontSize:custom?"1.1rem":"1.6rem"}}>
                  {custom || `${val}${suffix}`}
                </div>
              </div>
            ))}
          </div>

          {/* Calendar */}
          <div className="card" style={{animation:mounted?"periodStatIn 0.5s ease 0.3s both":"none"}}>
            {/* Month nav */}
            <div className="flex justify-between items-center" style={{marginBottom:"1.5rem"}}>
              <button className="btn btn-ghost btn-sm" onClick={prevMonth}
                onMouseDown={e=>e.currentTarget.style.transform="scale(0.88)"}
                onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
                style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}>
                <Icon.ChevronLeft size={16}/><span className="vv-sr-only">Previous month</span>
              </button>
              <h2 key={`${month}-${year}`} className="font-serif"
                style={{fontSize:"1.4rem",fontWeight:600,animation:`${navDir==="left"?"periodMonthIn":"periodMonthInLeft"} 0.35s cubic-bezier(0.34,1.56,0.64,1) both`}}>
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
              <div className="flex items-center gap-sm"><span style={{width:12,height:12,borderRadius:"50%",background:"var(--blush-200)",display:"inline-block"}}/><span className="text-sm text-soft">Period day</span></div>
              <div className="flex items-center gap-sm"><span style={{width:12,height:12,borderRadius:"50%",background:"rgba(212,168,83,0.3)",display:"inline-block"}}/><span className="text-sm text-soft">Fertile window</span></div>
            </div>

            {loading ? (
              <div style={{textAlign:"center",padding:"2rem"}}>
                <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
              </div>
            ) : (
              <div key={calKey} className="cal-grid"
                style={{animation:`${navDir==="left"?"periodMonthIn":"periodMonthInLeft"} 0.38s cubic-bezier(0.34,1.56,0.64,1) both`}}>
                {DAYS.map(d=><div key={d} className="cal-day-header">{d}</div>)}
                {Array(firstDay).fill(null).map((_,i)=><div key={`e${i}`} className="cal-day empty"/>)}
                {Array(daysInMonth).fill(null).map((_,i)=>{
                  const day=i+1;
                  const dateStr=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
                  const isPeriod=periodDatesSet.has(dateStr);
                  const isToday=year===now.getFullYear()&&month===now.getMonth()&&day===now.getDate();
                  const isFertile=!isPeriod&&safeLogs.some(l=>{
                    try{const start=new Date(l.date),fs=new Date(start),fe=new Date(start);fs.setDate(start.getDate()+10);fe.setDate(start.getDate()+16);return new Date(dateStr)>=fs&&new Date(dateStr)<=fe;}catch{return false;}
                  });
                  const anim=tapAnim[dateStr];
                  const cellIdx=dayIdx++;

                  return (
                    <button key={day}
                      className={`cal-day ${isPeriod?"period":isFertile?"maid-present":""} ${isToday?"today":""}`}
                      onClick={()=>openDay(day)}
                      style={{
                        position:"relative",userSelect:"none",
                        transition:"background 0.2s ease",
                        animation: anim
                          ? "periodDayPop 0.5s cubic-bezier(0.34,1.56,0.64,1)"
                          : isPeriod
                            ? `periodCellIn 0.42s cubic-bezier(0.34,1.56,0.64,1) ${0.03+cellIdx*0.018}s both`
                            : isFertile
                              ? `fertileCellIn 0.5s ease ${0.04+cellIdx*0.016}s both`
                              : `fadeIn 0.3s ease ${0.02+i*0.006}s both`,
                        ...(isToday&&!anim?{
                          animationName:"todayRingPeriod, periodCellIn",
                          animationDuration:"2.5s, 0.42s",
                          animationDelay:`1s, ${0.03+cellIdx*0.018}s`,
                          animationIterationCount:"infinite, 1",
                          animationTimingFunction:"ease-in-out, cubic-bezier(0.34,1.56,0.64,1)",
                          animationFillMode:"none, both",
                        }:{}),
                      }}>
                      {day}
                      {isPeriod && <span style={{position:"absolute",top:1,right:1,fontSize:"0.45rem",opacity:0.7}}>✏️</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Log history */}
          {safeLogs.length>0 && (
            <div className="card mt-lg" style={{animation:mounted?"periodStatIn 0.5s ease 0.4s both":"none"}}>
              <div className="card-title"><Icon.Calendar/> Log History</div>
              <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
                {[...safeLogs].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,8).map((log,i)=>(
                  <div key={i}
                    className="flex justify-between items-center"
                    style={{
                      padding:"0.75rem",background:"rgba(236,89,148,0.04)",borderRadius:12,cursor:"pointer",
                      animation:mounted?`historyRowIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${0.05+i*0.06}s both`:"none",
                      transition:"background 0.15s ease",
                    }}
                    onMouseEnter={e=>e.currentTarget.style.background="rgba(236,89,148,0.08)"}
                    onMouseLeave={e=>e.currentTarget.style.background="rgba(236,89,148,0.04)"}
                    onClick={()=>openDay(parseInt(log.date?.split("-")[2]))}>
                    <div>
                      <div className="text-sm fw-600">{fmtDate(log.date)}</div>
                      {Array.isArray(log.symptoms)&&log.symptoms.length>0&&(
                        <div className="text-sm text-soft">{log.symptoms.join(", ")}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-sm">
                      {log.flow&&<span className="badge badge-pink">{log.flow}</span>}
                      {log.mood&&<span style={{fontSize:"1.1rem"}}>{log.mood.split(" ")[0]}</span>}
                      <button className="btn btn-icon btn-danger btn-sm"
                        onClick={e=>{e.stopPropagation();removeLog(log);}}
                        style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}
                        onMouseEnter={e=>e.currentTarget.style.transform="scale(1.15) rotate(5deg)"}
                        onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
                        <Icon.Trash size={13}/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ TABLETS TAB ══ */}
      {activeTab==="tablets" && (
        <div key="tablets" style={{animation:"tabContentIn 0.35s ease both"}}>
          {/* Ongoing banners */}
          {ongoingTablets.length>0 && (
            <div style={{marginBottom:"1.5rem"}}>
              {ongoingTablets.map((t,i)=>{
                const info=TABLET_TYPES[t.type]||TABLET_TYPES.postpone;
                const days=t.endDate?daysBetween(today(),t.endDate):null;
                return (
                  <div key={t.id} style={{
                    background:info.bg,border:`1.5px solid ${info.border}`,borderRadius:16,
                    padding:"1rem 1.25rem",marginBottom:"0.75rem",
                    animation:`tabletBannerIn 0.45s cubic-bezier(0.34,1.56,0.64,1) ${i*0.08}s both, ongoingGlow 3s ease-in-out 0.5s infinite`,
                  }}>
                    <div className="flex justify-between items-start" style={{flexWrap:"wrap",gap:"0.5rem"}}>
                      <div className="flex items-center gap-sm">
                        <span style={{fontSize:"1.4rem",animation:"pillIconSpin 0.5s ease both"}}>{info.emoji}</span>
                        <div>
                          <div style={{fontWeight:700,fontSize:"0.95rem",color:info.color}}>{info.label}</div>
                          <div className="text-sm text-soft">{t.medicine||"Tablet"}{t.dosage?` · ${t.dosage}`:""}</div>
                        </div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div className="text-sm fw-600" style={{color:info.color}}>
                          {days!==null?(days>0?`${days} days left`:days===0?"Ends today":"Course ended"):"Ongoing"}
                        </div>
                        <div className="text-sm text-soft">{fmtDate(t.startDate)}{t.endDate?` → ${fmtDate(t.endDate)}`:""}</div>
                      </div>
                    </div>
                    {t.notes&&<div className="text-sm text-soft mt-sm" style={{marginTop:"0.5rem"}}>📝 {t.notes}</div>}
                    <div className="flex gap-sm" style={{marginTop:"0.75rem"}}>
                      <button className="btn btn-secondary btn-sm" onClick={()=>markTabletDone(t)}
                        style={{transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}>
                        <Icon.CheckCircle size={13}/> Mark Complete
                      </button>
                      <button className="btn btn-icon btn-danger btn-sm" onClick={()=>deleteTablet(t.id)}>
                        <Icon.Trash size={13}/>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Type cards */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1rem",marginBottom:"1.5rem"}}>
            {Object.entries(TABLET_TYPES).map(([key,info],i)=>(
              <button key={key}
                onClick={()=>{ setTabletForm(f=>({...f,type:key})); setTabletModal(true); }}
                style={{
                  padding:"1.25rem 1rem",borderRadius:16,
                  border:`1.5px solid ${info.border}`,background:info.bg,
                  cursor:"pointer",textAlign:"left",
                  fontFamily:"'Nunito Variable',sans-serif",
                  transition:"all 0.25s cubic-bezier(0.34,1.56,0.64,1)",
                  animation:mounted?`tabletCardIn 0.5s cubic-bezier(0.34,1.56,0.64,1) ${0.1+i*0.1}s both`:"none",
                }}
                onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-3px) scale(1.01)"; e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,0.1)"; }}
                onMouseLeave={e=>{ e.currentTarget.style.transform="translateY(0) scale(1)"; e.currentTarget.style.boxShadow="none"; }}
                onMouseDown={e=>e.currentTarget.style.transform="scale(0.97)"}
                onMouseUp={e=>e.currentTarget.style.transform="translateY(-3px) scale(1.01)"}
              >
                <div style={{fontSize:"1.8rem",marginBottom:"0.4rem"}}>{info.emoji}</div>
                <div style={{fontWeight:700,fontSize:"0.9rem",color:info.color,marginBottom:"0.25rem"}}>{info.label}</div>
                <div className="text-sm text-soft">{info.desc}</div>
                <div style={{fontSize:"0.72rem",color:info.color,marginTop:"0.4rem",opacity:0.7}}>{info.example}</div>
              </button>
            ))}
          </div>

          <button
            className="btn btn-primary full-width"
            style={{marginBottom:"1.5rem",animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.3s both":"none"}}
            onClick={()=>setTabletModal(true)}
          >
            <PillIcon size={15}/> Log Tablet Course
          </button>

          {/* History */}
          {safeTablets.length>0 && (
            <div className="card" style={{animation:mounted?"periodStatIn 0.5s ease 0.35s both":"none"}}>
              <div className="card-title"><PillIcon size={17}/> Tablet History</div>
              <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
                {[...safeTablets].sort((a,b)=>new Date(b.startDate)-new Date(a.startDate)).map((t,i)=>{
                  const info=TABLET_TYPES[t.type]||TABLET_TYPES.postpone;
                  const duration=t.endDate?`${daysBetween(t.startDate,t.endDate)} days`:"Ongoing";
                  return (
                    <div key={i} style={{
                      padding:"0.9rem",background:"var(--warm-50)",borderRadius:14,border:"1px solid var(--warm-100)",
                      animation:mounted?`historyRowIn 0.38s ease ${0.05+i*0.06}s both`:"none",
                      transition:"background 0.15s ease",
                    }}
                    onMouseEnter={e=>e.currentTarget.style.background="var(--warm-100)"}
                    onMouseLeave={e=>e.currentTarget.style.background="var(--warm-50)"}>
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-sm">
                          <span style={{fontSize:"1.2rem"}}>{info.emoji}</span>
                          <div>
                            <div className="text-sm fw-600" style={{color:info.color}}>{info.label}</div>
                            <div className="text-sm text-soft">{t.medicine||"Tablet"}{t.dosage?` · ${t.dosage}`:""} · {duration}</div>
                            <div className="text-sm text-soft">{fmtDate(t.startDate)}{t.endDate?` → ${fmtDate(t.endDate)}`:""}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-sm">
                          <span className={`badge ${t.status==="ongoing"?"badge-pink":"badge-sage"}`}>
                            {t.status==="ongoing"?"Ongoing":"Done"}
                          </span>
                          <button className="btn btn-icon btn-danger btn-sm" onClick={()=>deleteTablet(t.id)}>
                            <Icon.Trash size={13}/>
                          </button>
                        </div>
                      </div>
                      {t.notes&&<div className="text-sm text-soft" style={{marginTop:"0.4rem"}}>📝 {t.notes}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {safeTablets.length===0 && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon anim-float"><PillIcon size={32}/></div>
                <div className="empty-state-text">No tablet courses logged</div>
                <div className="empty-state-sub">Tap a card above to log a course</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ PERIOD LOG MODAL ══ */}
      {modal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setModal(null)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both",maxWidth:520}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <Icon.Flower size={18} style={{color:"var(--blush-400)",marginRight:6}}/>
                {periodDatesSet.has(modal)?"Edit — ":"Log — "}
                {(()=>{ try{return new Date(modal).toLocaleDateString("en-IN",{day:"numeric",month:"long"});}catch{return modal;} })()}
              </div>
              <button className="modal-close" onClick={()=>setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="flow">
                  <label className="form-label">Flow</label>
                  <div className="chip-group">
                    {FLOWS.map(f=><button key={f} className={`chip ${form.flow===f?"selected":""}`} onClick={()=>setForm(p=>({...p,flow:f}))}>{f}</button>)}
                  </div>
                </div>,
                <div className="form-group" key="symptoms">
                  <label className="form-label">Symptoms</label>
                  <div className="chip-group">
                    {SYMPTOMS.map(s=>(
                      <button key={s} className={`chip ${Array.isArray(form.symptoms)&&form.symptoms.includes(s)?"selected":""}`}
                        onClick={()=>setForm(p=>({...p,symptoms:Array.isArray(p.symptoms)?p.symptoms.includes(s)?p.symptoms.filter(x=>x!==s):[...p.symptoms,s]:[s]}))}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>,
                <div className="form-group" key="mood">
                  <label className="form-label">Mood</label>
                  <div className="chip-group">
                    {MOODS.map(m=><button key={m} className={`chip ${form.mood===m?"selected":""}`} onClick={()=>setForm(p=>({...p,mood:m}))}>{m}</button>)}
                  </div>
                </div>,
                <div className="form-group" key="notes">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Any other notes..."/>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveLog}><Icon.Flower size={14}/> Save</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══ TABLET MODAL ══ */}
      {tabletModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setTabletModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both",maxWidth:500}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title"><PillIcon size={18} style={{marginRight:6,color:"var(--mauve-deep)"}}/> Log Tablet Course</div>
              <button className="modal-close" onClick={()=>setTabletModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="type">
                  <label className="form-label">Type</label>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem"}}>
                    {Object.entries(TABLET_TYPES).map(([key,info])=>(
                      <button key={key} onClick={()=>setTabletForm(f=>({...f,type:key}))}
                        style={{padding:"0.8rem",borderRadius:12,cursor:"pointer",border:`2px solid ${tabletForm.type===key?info.color:"var(--warm-200)"}`,background:tabletForm.type===key?info.bg:"var(--warm-50)",fontFamily:"'Nunito Variable',sans-serif",textAlign:"center",transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)",transform:tabletForm.type===key?"scale(1.03)":"scale(1)"}}>
                        <div style={{fontSize:"1.4rem"}}>{info.emoji}</div>
                        <div style={{fontSize:"0.82rem",fontWeight:700,color:tabletForm.type===key?info.color:"var(--text-soft)",marginTop:"0.25rem"}}>{info.label}</div>
                      </button>
                    ))}
                  </div>
                </div>,
                <div className="form-row" key="medose">
                  <div className="form-group">
                    <label className="form-label">Medicine Name</label>
                    <input className="form-input" value={tabletForm.medicine} onChange={e=>setTabletForm(f=>({...f,medicine:e.target.value}))} placeholder="e.g. Primolut-N"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage</label>
                    <input className="form-input" value={tabletForm.dosage} onChange={e=>setTabletForm(f=>({...f,dosage:e.target.value}))} placeholder="e.g. 5mg twice daily"/>
                  </div>
                </div>,
                <div className="form-row" key="dates">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input type="date" className="form-input" value={tabletForm.startDate} onChange={e=>setTabletForm(f=>({...f,startDate:e.target.value}))}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input type="date" className="form-input" value={tabletForm.endDate} onChange={e=>setTabletForm(f=>({...f,endDate:e.target.value}))}/>
                  </div>
                </div>,
                <div className="form-group" key="status">
                  <label className="form-label">Status</label>
                  <div className="flex gap-sm">
                    <button className={`chip ${tabletForm.status==="ongoing"?"selected":""}`} onClick={()=>setTabletForm(f=>({...f,status:"ongoing"}))}>Ongoing</button>
                    <button className={`chip ${tabletForm.status==="completed"?"selected":""}`} onClick={()=>setTabletForm(f=>({...f,status:"completed"}))}>Completed</button>
                  </div>
                </div>,
                <div className="form-group" key="notes">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={tabletForm.notes} onChange={e=>setTabletForm(f=>({...f,notes:e.target.value}))} placeholder="Doctor's instructions..." rows={2}/>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end"}}>
                  <button className="btn btn-ghost" onClick={()=>setTabletModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveTablet}><PillIcon size={14}/> Log Course</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast success"><Icon.CheckCircle size={16}/> {toast}</div>
        </div>
      )}
    </div>
  );
}