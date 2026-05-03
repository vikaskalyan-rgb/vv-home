import { useState, useEffect, useCallback, useRef } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR = { "Content-Type": "application/json" };
const EXCHANGE_API = "https://v6.exchangerate-api.com/v6/0e5372f5d8757f4d8c589206/latest/INR";

const CITY_EMOJIS = { "Ha Noi":"🏛️","Ha Long Bay":"⛵","Ha Long → Phu Quoc":"✈️","Phu Quoc":"🏖️","Da Nang":"🌉","Da Nang → Home":"🏠" };
const EXPENSE_CATS = ["Food & Dining","Transport","Shopping","Activities","Tips","Accommodation","Other"];
const fmtINR = (n) => `₹${Number(n||0).toLocaleString("en-IN")}`;
const fmtVND = (n) => `₦${Number(n||0).toLocaleString("vi-VN")}`;

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes tripCardIn {
    from { opacity:0; transform:translateY(24px) scale(0.94); }
    60%  { transform:translateY(-4px) scale(1.01); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes travelStatIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes travelTabIn {
    from { opacity:0; transform:translateX(-8px) scale(0.92); }
    to   { opacity:1; transform:translateX(0) scale(1); }
  }
  @keyframes tabContentIn {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes dayCardIn {
    from { opacity:0; transform:translateY(14px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes dayExpandIn {
    from { opacity:0; transform:translateY(-8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes activityCheckBounce {
    0%   { transform:scale(1); }
    25%  { transform:scale(0.72); }
    55%  { transform:scale(1.3); box-shadow:0 0 0 6px rgba(74,222,128,0.2); }
    80%  { transform:scale(0.92); }
    100% { transform:scale(1); }
  }
  @keyframes expenseRowIn {
    from { opacity:0; transform:translateX(-12px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes packItemIn {
    from { opacity:0; transform:translateX(-10px) scale(0.97); }
    to   { opacity:1; transform:translateX(0) scale(1); }
  }
  @keyframes packCheckBounce {
    0%   { transform:scale(1); }
    30%  { transform:scale(1.35); box-shadow:0 0 0 5px rgba(74,222,128,0.2); }
    60%  { transform:scale(0.88); }
    85%  { transform:scale(1.08); }
    100% { transform:scale(1); }
  }
  @keyframes countdownPulse {
    0%,100% { transform:scale(1); opacity:1; }
    50%      { transform:scale(1.04); opacity:0.9; }
  }
  @keyframes budgetBarIn {
    from { width:0%; }
  }
  @keyframes heroIn {
    from { opacity:0; transform:translateY(-16px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes liveTagPulse {
    0%,100% { box-shadow:0 0 0 0 rgba(74,222,128,0.5); }
    50%      { box-shadow:0 0 0 6px rgba(74,222,128,0); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes travelHeaderIn {
    from { opacity:0; transform:translateY(-12px); }
    to   { opacity:1; transform:translateY(0); }
  }
`;

function injectStyles() {
  if (!document.getElementById("travel-anim-styles")) {
    const s = document.createElement("style");
    s.id = "travel-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Animated budget bar ── */
function BudgetBar({ pct, color, delay="0s" }) {
  const [width, setWidth] = useState(0);
  useEffect(()=>{ const t=setTimeout(()=>setWidth(pct),100); return ()=>clearTimeout(t); },[pct]);
  return (
    <div style={{background:"rgba(255,255,255,0.15)",borderRadius:4,height:6,overflow:"hidden"}}>
      <div style={{
        width:`${width}%`,height:"100%",borderRadius:4,
        background:color,
        transition:"width 1.2s cubic-bezier(0.77,0,0.175,1)",
      }}/>
    </div>
  );
}

/* ── Countdown ── */
function Countdown({ startDate }) {
  const days = Math.max(0,Math.ceil((new Date(startDate)-new Date())/86400000));
  if(days===0) return <span style={{color:"#4ade80",fontWeight:700}}>Today! 🎉</span>;
  return <span><strong style={{fontSize:"1.1rem"}}>{days}</strong> days to go ✈️</span>;
}

/* ── 3D Trip card ── */
function TripCard({ trip, onSelect, animDelay }) {
  const cardRef = useRef(null);
  const animRef = useRef(null);
  const tilt    = useRef({x:0,y:0});
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = useCallback((e)=>{
    const el=cardRef.current; if(!el) return;
    const rect=el.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width -0.5;
    const y=(e.clientY-rect.top) /rect.height-0.5;
    const tx=-y*8, ty=x*10;
    cancelAnimationFrame(animRef.current);
    const go=()=>{
      tilt.current.x+=(tx-tilt.current.x)*0.12;
      tilt.current.y+=(ty-tilt.current.y)*0.12;
      if(el) el.style.transform=`perspective(900px) rotateX(${tilt.current.x}deg) rotateY(${tilt.current.y}deg) translateZ(6px) scale(1.01)`;
      if(Math.abs(tx-tilt.current.x)>0.05||Math.abs(ty-tilt.current.y)>0.05) animRef.current=requestAnimationFrame(go);
    };
    animRef.current=requestAnimationFrame(go);
  },[]);

  const handleMouseLeave=useCallback(()=>{
    setHovered(false);
    cancelAnimationFrame(animRef.current);
    const el=cardRef.current; if(!el) return;
    const spring=()=>{
      tilt.current.x*=0.8; tilt.current.y*=0.8;
      if(el) el.style.transform=`perspective(900px) rotateX(${tilt.current.x}deg) rotateY(${tilt.current.y}deg) scale(1)`;
      if(Math.abs(tilt.current.x)>0.05||Math.abs(tilt.current.y)>0.05) animRef.current=requestAnimationFrame(spring);
    };
    animRef.current=requestAnimationFrame(spring);
  },[]);

  useEffect(()=>()=>cancelAnimationFrame(animRef.current),[]);

  const isOngoing=new Date(trip.startDate)<=new Date()&&new Date(trip.endDate)>=new Date();

  return (
    <button
      ref={cardRef}
      onClick={()=>onSelect(trip.slug)}
      onMouseMove={handleMouseMove}
      onMouseEnter={()=>setHovered(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={e=>{ cancelAnimationFrame(animRef.current); e.currentTarget.style.transform="scale(0.97)"; }}
      onMouseUp={e=>{ e.currentTarget.style.transform=""; }}
      style={{
        border:"none",padding:0,borderRadius:24,overflow:"hidden",cursor:"pointer",
        background:"none",textAlign:"left",
        boxShadow: hovered ? "0 16px 48px rgba(0,0,0,0.18)" : "0 8px 32px rgba(0,0,0,0.12)",
        WebkitTapHighlightColor:"transparent",
        transformStyle:"preserve-3d", willChange:"transform",
        transition:"box-shadow 0.3s ease",
        animation:`tripCardIn 0.6s cubic-bezier(0.34,1.56,0.64,1) ${animDelay} both`,
      }}
    >
      <div style={{background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",padding:"2rem 1.5rem 1.5rem",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-30,right:-30,width:120,height:120,borderRadius:"50%",background:"rgba(255,255,255,0.05)"}}/>
        <div style={{position:"absolute",bottom:-50,left:-20,width:140,height:140,borderRadius:"50%",background:"rgba(255,255,255,0.03)"}}/>
        {/* Shimmer on hover */}
        {hovered && <div style={{position:"absolute",top:0,bottom:0,left:"-80%",width:"60%",background:"linear-gradient(105deg,transparent 35%,rgba(255,255,255,0.08) 50%,transparent 65%)",animation:"noteShimmer 0.7s ease forwards",pointerEvents:"none"}}/>}
        <div style={{fontSize:"3.5rem",marginBottom:"0.5rem",position:"relative",zIndex:1}}>{trip.coverEmoji}</div>
        <div style={{fontSize:"0.62rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",letterSpacing:"0.15em",marginBottom:4,position:"relative",zIndex:1}}>
          {trip.country} · {new Date(trip.startDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})} – {new Date(trip.endDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
        </div>
        <div style={{fontFamily:"'Italiana',serif",fontSize:"2rem",color:"white",lineHeight:1.1,marginBottom:4,position:"relative",zIndex:1}}>{trip.title}</div>
        <div style={{fontSize:"0.82rem",color:"rgba(255,255,255,0.7)",fontFamily:"'Nunito',sans-serif",position:"relative",zIndex:1}}>{trip.destination}</div>
        {isOngoing && <div style={{position:"absolute",top:14,right:14,background:"#4ade80",color:"#14532d",borderRadius:20,padding:"4px 12px",fontSize:"0.72rem",fontWeight:700,fontFamily:"'Nunito',sans-serif",animation:"liveTagPulse 2s ease-in-out infinite",zIndex:2}}>● LIVE</div>}
      </div>
      <div style={{background:"white",padding:"1rem 1.5rem",display:"flex",justifyContent:"space-between",alignItems:"center",transition:"background 0.2s ease",backgroundColor:hovered?"rgba(253,248,250,1)":"white"}}>
        <div style={{fontSize:"0.85rem",color:"var(--text-soft)",fontFamily:"'Nunito',sans-serif"}}>
          <Countdown startDate={trip.startDate}/>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"0.5rem"}}>
          <div style={{fontSize:"0.75rem",color:"var(--text-muted)",fontFamily:"'Nunito',sans-serif"}}>Budget: {fmtINR(trip.budgetInr)}</div>
          <span style={{color:"var(--blush-500)",fontSize:"1.1rem",transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",transform:hovered?"translateX(3px)":"translateX(0)"}}>→</span>
        </div>
      </div>
    </button>
  );
}

/* ── Trips Home ── */
function TripsHome({ onSelect }) {
  const [trips, setTrips]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  useEffect(()=>{
    fetch(`${API_URL}/travel/trips`,{headers:HDR})
      .then(r=>r.ok?r.json():[])
      .then(setTrips).catch(()=>{}). finally(()=>setLoading(false));
  },[]);

  return (
    <div style={{paddingBottom:"2rem"}}>
      <div style={{marginBottom:"1.5rem",animation:"travelHeaderIn 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
        <h1 className="page-title"><span style={{fontSize:"1.5rem",marginRight:8}}>✈️</span><em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Our Travels</em></h1>
        <p className="page-subtitle">Adventures together 🌏</p>
      </div>
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>
      ) : trips.length===0 ? (
        <div className="card"><div className="empty-state"><div className="empty-state-icon anim-float" style={{fontSize:"3rem"}}>✈️</div><div className="empty-state-text">No trips yet</div></div></div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:"1.25rem"}}>
          {trips.map((trip,i)=>(
            <TripCard key={trip.id} trip={trip} onSelect={onSelect} animDelay={`${0.1+i*0.12}s`}/>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Trip Detail ── */
function TripDetail({ slug, onBack }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]       = useState("dashboard");
  const [rate, setRate]     = useState(null);
  const [toast, setToast]   = useState(null);
  const [mounted, setMounted] = useState(false);
  const [budgetWidth, setBudgetWidth] = useState(0);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  const showToast=(m)=>{ setToast(m); setTimeout(()=>setToast(null),2500); };

  const loadData=useCallback(()=>{
    fetch(`${API_URL}/travel/trips/${slug}/full`,{headers:HDR})
      .then(r=>r.ok?r.json():null)
      .then(d=>{ if(d) setData(d); })
      .catch(()=>{}).finally(()=>setLoading(false));
  },[slug]);

  useEffect(()=>{ loadData(); },[loadData]);

  useEffect(()=>{
    fetch(EXCHANGE_API).then(r=>r.ok?r.json():null).then(d=>{ if(d?.conversion_rates?.VND) setRate(d.conversion_rates.VND); }).catch(()=>setRate(347));
  },[]);

  useEffect(()=>{
    if(data){
      const budget=Number(data.trip.budgetInr||0);
      const spent=Number(data.totalSpentInr||0);
      const pct=budget>0?Math.min(100,Math.round((spent/budget)*100)):0;
      const t=setTimeout(()=>setBudgetWidth(pct),200);
      return ()=>clearTimeout(t);
    }
  },[data]);

  if(loading) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"60vh"}}><div className="login-spinner" style={{borderTopColor:"var(--blush-400)"}}/></div>;
  if(!data) return <div className="card"><div className="empty-state-text">Trip not found</div></div>;

  const {trip,days,activities,expenses,packing,flights,documents,totalSpentInr}=data;
  const budget=Number(trip.budgetInr||0);
  const spent=Number(totalSpentInr||0);
  const remaining=budget-spent;
  const spentPct=budget>0?Math.min(100,Math.round((spent/budget)*100)):0;

  const TABS=[
    {key:"dashboard",label:"📊",full:"Dashboard"},
    {key:"itinerary",label:"🗓️",full:"Itinerary"},
    {key:"expenses", label:"💰",full:"Expenses"},
    {key:"converter",label:"💱",full:"Currency"},
    {key:"packing",  label:"🧳",full:"Packing"},
    {key:"flights",  label:"✈️",full:"Flights"},
    {key:"documents",label:"📋",full:"Docs"},
  ];

  return (
    <div style={{paddingBottom:"2rem"}}>
      {/* Green header */}
      <div style={{
        background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",
        padding:"1.25rem 1.25rem 1rem",marginBottom:"1.25rem",
        borderRadius:"0 0 24px 24px",
        animation:"travelHeaderIn 0.5s cubic-bezier(0.0,0.0,0.2,1) both",
      }}>
        <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.75rem"}}>
          <button onClick={onBack}
            style={{background:"rgba(255,255,255,0.12)",border:"1px solid rgba(255,255,255,0.2)",
              borderRadius:"50%",width:36,height:36,cursor:"pointer",color:"white",
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1rem",flexShrink:0,
              transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}
            onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.2)"}
            onMouseLeave={e=>e.currentTarget.style.background="rgba(255,255,255,0.12)"}>
            ←
          </button>
          <div style={{flex:1}}>
            <div style={{fontFamily:"'Italiana',serif",fontSize:"1.4rem",color:"white",lineHeight:1.1}}>{trip.coverEmoji} {trip.title}</div>
            <div style={{fontSize:"0.7rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif"}}>{trip.destination}</div>
          </div>
        </div>
        {/* Budget bar */}
        <div style={{background:"rgba(255,255,255,0.08)",borderRadius:12,padding:"0.75rem 1rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:"0.4rem"}}>
            <span style={{fontSize:"0.7rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif"}}>Budget {fmtINR(budget)}</span>
            <span style={{fontSize:"0.7rem",color:"rgba(255,255,255,0.7)",fontFamily:"'Nunito',sans-serif"}}>Spent {fmtINR(spent)} · {spentPct}%</span>
          </div>
          <div style={{background:"rgba(255,255,255,0.15)",borderRadius:4,height:6,overflow:"hidden"}}>
            <div style={{
              width:`${budgetWidth}%`,height:"100%",borderRadius:4,
              background:spentPct>80?"#f87171":spentPct>60?"#fbbf24":"#4ade80",
              transition:"width 1.2s cubic-bezier(0.77,0,0.175,1)",
            }}/>
          </div>
        </div>
      </div>

      {/* Tab pills */}
      <div style={{display:"flex",gap:"0.35rem",overflowX:"auto",paddingBottom:"0.25rem",marginBottom:"1.25rem",paddingLeft:"0.25rem"}}>
        {TABS.map((t,i)=>(
          <button key={t.key} onClick={()=>setTab(t.key)}
            style={{
              flexShrink:0,padding:"0.5rem 0.9rem",borderRadius:20,border:"none",cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.78rem",
              background:tab===t.key?"var(--blush-500)":"white",
              color:tab===t.key?"white":"var(--text-soft)",
              boxShadow:tab===t.key?"0 4px 12px rgba(196,77,138,0.3)":"0 2px 8px rgba(0,0,0,0.06)",
              transition:"all 0.25s cubic-bezier(0.34,1.56,0.64,1)",
              transform:tab===t.key?"scale(1.05)":"scale(1)",
              animation:mounted?`travelTabIn 0.35s cubic-bezier(0.34,1.56,0.64,1) ${0.05+i*0.04}s both`:"none",
            }}>
            {t.label} {t.full}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div key={tab} style={{animation:"tabContentIn 0.35s ease both"}}>
        {tab==="dashboard" && <DashboardTab trip={trip} days={days} activities={activities} expenses={expenses} flights={flights} budget={budget} spent={spent} remaining={remaining} spentPct={spentPct} rate={rate}/>}
        {tab==="itinerary" && <ItineraryTab days={days} activities={activities} onToggle={async(id)=>{ await fetch(`${API_URL}/travel/activities/${id}/toggle`,{method:"PATCH",headers:HDR}); loadData(); showToast("Updated ✅"); }}/>}
        {tab==="expenses"  && <ExpensesTab trip={trip} expenses={expenses} days={days} rate={rate} onAdd={async(form)=>{ await fetch(`${API_URL}/travel/expenses`,{method:"POST",headers:HDR,body:JSON.stringify(form)}); loadData(); showToast("Expense added 💰"); }} onDelete={async(id)=>{ await fetch(`${API_URL}/travel/expenses/${id}`,{method:"DELETE",headers:HDR}); loadData(); }}/>}
        {tab==="converter" && <ConverterTab rate={rate}/>}
        {tab==="packing"   && <PackingTab packing={packing} tripId={trip.id} onToggle={async(id)=>{ await fetch(`${API_URL}/travel/packing/${id}/toggle`,{method:"PATCH",headers:HDR}); loadData(); }} onAdd={async(form)=>{ await fetch(`${API_URL}/travel/packing`,{method:"POST",headers:HDR,body:JSON.stringify(form)}); loadData(); }} onDelete={async(id)=>{ await fetch(`${API_URL}/travel/packing/${id}`,{method:"DELETE",headers:HDR}); loadData(); }}/>}
        {tab==="flights"   && <FlightsTab flights={flights} onUpdate={async(id,form)=>{ await fetch(`${API_URL}/travel/flights/${id}`,{method:"PATCH",headers:HDR,body:JSON.stringify(form)}); loadData(); showToast("Flight updated ✈️"); }}/>}
        {tab==="documents" && <DocumentsTab documents={documents} tripId={trip.id} onAdd={async(form)=>{ await fetch(`${API_URL}/travel/documents`,{method:"POST",headers:HDR,body:JSON.stringify(form)}); loadData(); }} onUpdate={async(id,form)=>{ await fetch(`${API_URL}/travel/documents/${id}`,{method:"PUT",headers:HDR,body:JSON.stringify(form)}); loadData(); }}/>}
      </div>

      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}

/* ── Dashboard Tab ── */
function DashboardTab({ trip, days, activities, expenses, flights, budget, spent, remaining, spentPct, rate }) {
  const [mounted, setMounted] = useState(false);
  useEffect(()=>setMounted(true),[]);

  const daysLeft=Math.max(0,Math.ceil((new Date(trip.startDate)-new Date())/86400000));
  const tripDay=days?.find(d=>{ const s=new Date(trip.startDate); s.setDate(s.getDate()+d.dayNumber-1); return s.toDateString()===new Date().toDateString(); });
  const todayActivities=tripDay?activities?.filter(a=>a.tripDayId===tripDay.id):[];
  const completedCount=activities?.filter(a=>a.completed).length||0;
  const totalCount=activities?.length||0;
  const unbooked=flights?.filter(f=>!f.booked).length||0;
  const recentExpenses=expenses?.slice(0,5)||[];

  return (
    <div>
      {/* Countdown hero */}
      <div style={{
        background:"linear-gradient(135deg,#0f2d1f,#1a4a30)",borderRadius:20,
        padding:"1.5rem",marginBottom:"1.25rem",textAlign:"center",
        boxShadow:"0 8px 32px rgba(0,0,0,0.2)",
        animation:"heroIn 0.5s cubic-bezier(0.0,0.0,0.2,1) both",
      }}>
        <div style={{fontSize:"0.7rem",color:"rgba(255,255,255,0.55)",fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",letterSpacing:"0.15em",marginBottom:"0.5rem"}}>Vietnam Honeymoon</div>
        <div style={{
          fontFamily:"'Italiana',serif",fontSize:"3rem",color:"white",lineHeight:1,
          animation:"countdownPulse 3s ease-in-out infinite",
        }}>
          {daysLeft===0?"🎉 It's Today!":daysLeft}
        </div>
        {daysLeft>0 && <div style={{fontSize:"1rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif",marginTop:4}}>days until takeoff ✈️</div>}
        <div style={{fontSize:"0.78rem",color:"rgba(255,255,255,0.45)",fontFamily:"'Nunito',sans-serif",marginTop:8}}>
          {new Date(trip.startDate).toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
        </div>
      </div>

      {/* Stats grid */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem",marginBottom:"1.25rem"}}>
        {[
          ["💰","Budget Left",fmtINR(remaining),remaining<0?"#f87171":"#4ade80","0.1s"],
          ["✅","Activities Done",`${completedCount}/${totalCount}`,"var(--blush-400)","0.17s"],
          ["✈️","Flights to Book",unbooked>0?`${unbooked} pending`:"All booked ✅",unbooked>0?"#fbbf24":"#4ade80","0.24s"],
          ["💱","Live Rate",rate?`1 INR = ${rate?.toFixed(0)} VND`:"Loading...","var(--mauve-deep)","0.31s"],
        ].map(([icon,label,val,color,delay])=>(
          <div key={label} style={{
            background:"white",borderRadius:16,padding:"1rem",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)",
            animation:mounted?`travelStatIn 0.5s cubic-bezier(0.34,1.56,0.64,1) ${delay} both`:"none",
            transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",
          }}
          onMouseEnter={e=>e.currentTarget.style.transform="translateY(-2px)"}
          onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}>
            <div style={{fontSize:"1.3rem",marginBottom:"0.3rem"}}>{icon}</div>
            <div style={{fontSize:"0.65rem",color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:2,fontFamily:"'Nunito',sans-serif"}}>{label}</div>
            <div style={{fontWeight:700,fontSize:"0.88rem",color,fontFamily:"'Nunito',sans-serif"}}>{val}</div>
          </div>
        ))}
      </div>

      {/* Today's plan */}
      {tripDay && (
        <div style={{
          background:"white",borderRadius:16,padding:"1.1rem",marginBottom:"1.25rem",
          border:"1.5px solid var(--blush-100)",boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
          animation:mounted?"heroIn 0.5s ease 0.35s both":"none",
        }}>
          <div style={{fontSize:"0.68rem",fontWeight:700,color:"var(--blush-500)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem"}}>📍 Today — Day {tripDay.dayNumber}</div>
          <div style={{fontWeight:700,fontSize:"0.95rem",color:"var(--text-dark)",marginBottom:4}}>{tripDay.title}</div>
          <div style={{fontSize:"0.78rem",color:"var(--text-soft)",marginBottom:"0.75rem"}}>🏨 {tripDay.hotel} · 🍽️ {tripDay.meals}</div>
          {todayActivities.slice(0,4).map((a,i)=>(
            <div key={a.id} style={{
              display:"flex",alignItems:"center",gap:"0.6rem",
              fontSize:"0.82rem",color:a.completed?"var(--text-muted)":"var(--text-dark)",
              marginBottom:"0.35rem",textDecoration:a.completed?"line-through":"none",
              animation:`expenseRowIn 0.35s ease ${i*0.06}s both`,
            }}>
              <span>{a.completed?"✅":"○"}</span> {a.title}
              {a.timeSlot&&<span style={{fontSize:"0.68rem",color:"var(--text-muted)",marginLeft:"auto"}}>{a.timeSlot}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Recent expenses */}
      {recentExpenses.length>0 && (
        <div style={{
          background:"white",borderRadius:16,padding:"1.1rem",
          boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)",
          animation:mounted?"heroIn 0.5s ease 0.42s both":"none",
        }}>
          <div style={{fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.75rem"}}>Recent Expenses</div>
          {recentExpenses.map((e,i)=>(
            <div key={e.id} style={{
              display:"flex",justifyContent:"space-between",alignItems:"center",
              padding:"0.4rem 0",borderBottom:"1px solid var(--warm-50)",
              animation:`expenseRowIn 0.35s ease ${0.05+i*0.06}s both`,
            }}>
              <div>
                <div style={{fontSize:"0.85rem",fontWeight:600,color:"var(--text-dark)"}}>{e.description}</div>
                <div style={{fontSize:"0.7rem",color:"var(--text-muted)"}}>{e.person} · {e.category}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:"0.85rem",fontWeight:700,color:"var(--blush-500)"}}>{fmtINR(e.amountInr)}</div>
                <div style={{fontSize:"0.65rem",color:"var(--text-muted)"}}>{fmtVND(e.amountVnd)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Itinerary Tab ── */
function ItineraryTab({ days, activities, onToggle }) {
  const [openDay, setOpenDay]     = useState(null);
  const [checkAnim, setCheckAnim] = useState({});
  const [mounted, setMounted]     = useState(false);
  useEffect(()=>setMounted(true),[]);

  const handleToggle=(id)=>{
    setCheckAnim(p=>({...p,[id]:true}));
    setTimeout(()=>setCheckAnim(p=>{const n={...p};delete n[id];return n;}),450);
    onToggle(id);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
      {days?.map((day,di)=>{
        const dayActivities=activities?.filter(a=>a.tripDayId===day.id)||[];
        const done=dayActivities.filter(a=>a.completed).length;
        const isOpen=openDay===day.id;
        return (
          <div key={day.id} style={{
            background:"white",borderRadius:18,overflow:"hidden",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
            border:`1.5px solid ${isOpen?"var(--blush-200)":"var(--warm-100)"}`,
            transition:"border-color 0.25s ease, box-shadow 0.25s ease",
            ...(isOpen?{boxShadow:"0 6px 24px rgba(0,0,0,0.1)"}:{}),
            animation:mounted?`dayCardIn 0.45s cubic-bezier(0.34,1.56,0.64,1) ${0.08+di*0.07}s both`:"none",
          }}>
            <button onClick={()=>setOpenDay(isOpen?null:day.id)}
              style={{width:"100%",padding:"1rem 1.1rem",background:"none",border:"none",cursor:"pointer",textAlign:"left",display:"flex",alignItems:"center",gap:"0.75rem",transition:"background 0.15s ease"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(253,248,250,0.6)"}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <div style={{width:40,height:40,borderRadius:12,flexShrink:0,background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Nunito',sans-serif",fontSize:"1rem",fontWeight:800,color:"white",transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",transform:isOpen?"scale(1.08)":"scale(1)"}}>
                {day.dayNumber}
              </div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:"0.9rem",color:"var(--text-dark)",lineHeight:1.2}}>{day.title}</div>
                <div style={{fontSize:"0.7rem",color:"var(--text-soft)",marginTop:2}}>{CITY_EMOJIS[day.city]||"📍"} {day.city} · {done}/{dayActivities.length} done</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:2}}>
                {day.meals!=="Own"&&<span style={{fontSize:"0.6rem",background:"var(--sage-light)",color:"var(--sage-deep)",borderRadius:20,padding:"2px 8px",fontFamily:"'Nunito',sans-serif",fontWeight:600}}>🍽️ Incl.</span>}
                <span style={{color:"var(--text-muted)",fontSize:"0.9rem",transition:"transform 0.25s cubic-bezier(0.34,1.56,0.64,1)",transform:isOpen?"rotate(180deg)":"rotate(0deg)"}}>▼</span>
              </div>
            </button>

            {isOpen && (
              <div style={{padding:"0 1.1rem 1.1rem",borderTop:"1px solid var(--warm-100)",animation:"dayExpandIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both"}}>
                <div style={{display:"flex",gap:"0.5rem",flexWrap:"wrap",margin:"0.75rem 0"}}>
                  {day.hotel&&<span style={{fontSize:"0.72rem",background:"var(--warm-50)",color:"var(--text-soft)",borderRadius:20,padding:"3px 10px",border:"1px solid var(--warm-200)",fontFamily:"'Nunito',sans-serif"}}>🏨 {day.hotel}</span>}
                  <span style={{fontSize:"0.72rem",background:"var(--warm-50)",color:"var(--text-soft)",borderRadius:20,padding:"3px 10px",border:"1px solid var(--warm-200)",fontFamily:"'Nunito',sans-serif"}}>🍽️ {day.meals}</span>
                </div>
                <p style={{fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.6,marginBottom:"1rem"}}>{day.description}</p>
                <div style={{fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem"}}>Checklist</div>
                <div style={{display:"flex",flexDirection:"column",gap:"0.5rem"}}>
                  {dayActivities.map((a,ai)=>(
                    <button key={a.id} onClick={()=>handleToggle(a.id)}
                      style={{
                        display:"flex",alignItems:"flex-start",gap:"0.65rem",
                        padding:"0.6rem 0.75rem",borderRadius:12,border:"none",cursor:"pointer",
                        textAlign:"left",width:"100%",
                        background:a.completed?"rgba(74,222,128,0.08)":"var(--warm-50)",
                        transition:"background 0.2s ease",
                        animation:`dayExpandIn 0.3s ease ${ai*0.05}s both`,
                      }}
                      onMouseEnter={e=>e.currentTarget.style.background=a.completed?"rgba(74,222,128,0.12)":"var(--warm-100)"}
                      onMouseLeave={e=>e.currentTarget.style.background=a.completed?"rgba(74,222,128,0.08)":"var(--warm-50)"}>
                      <div style={{
                        width:20,height:20,borderRadius:"50%",flexShrink:0,
                        border:`2px solid ${a.completed?"#4ade80":"var(--warm-300)"}`,
                        background:a.completed?"#4ade80":"transparent",
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:"0.65rem",color:"white",marginTop:1,
                        transition:"background 0.2s ease, border-color 0.2s ease",
                        animation:checkAnim[a.id]?"activityCheckBounce 0.45s cubic-bezier(0.34,1.56,0.64,1)":"none",
                      }}>
                        {a.completed?"✓":""}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{fontSize:"0.88rem",fontWeight:700,color:a.completed?"#aaa":"#1a1a1a",textDecoration:a.completed?"line-through":"none",transition:"color 0.2s ease"}}>{a.title}</div>
                        {a.description&&<div style={{fontSize:"0.75rem",color:a.completed?"#bbb":"#555",marginTop:2,lineHeight:1.4}}>{a.description}</div>}
                      </div>
                      {a.timeSlot&&<span style={{fontSize:"0.65rem",color:"var(--text-muted)",background:"var(--warm-100)",borderRadius:6,padding:"2px 6px",flexShrink:0,fontFamily:"'Nunito',sans-serif",fontWeight:600}}>{a.timeSlot}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Expenses Tab ── */
function ExpensesTab({ trip, expenses, days, rate, onAdd, onDelete }) {
  const [modal, setModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(()=>setMounted(true),[]);
  const [form, setForm] = useState({
    tripId:trip.id,dayNumber:"",person:"Vikas",description:"",
    amountVnd:"",amountInrInput:"",inputCurrency:"VND",
    category:"Food & Dining",date:new Date().toISOString().split("T")[0],
    exchangeRate:rate||347
  });

  const total=expenses?.reduce((s,e)=>s+Number(e.amountInr||0),0)||0;
  const vikasTotal=expenses?.filter(e=>e.person==="Vikas").reduce((s,e)=>s+Number(e.amountInr||0),0)||0;
  const varshaTotal=expenses?.filter(e=>e.person==="Varsha").reduce((s,e)=>s+Number(e.amountInr||0),0)||0;

  return (
    <div>
      <div style={{background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",borderRadius:20,padding:"1.25rem",marginBottom:"1.25rem",color:"white",animation:"heroIn 0.5s ease both"}}>
        <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.6)",textTransform:"uppercase",letterSpacing:"0.15em",fontFamily:"'Nunito',sans-serif",marginBottom:4}}>Total Spent</div>
        <div style={{fontFamily:"'Italiana',serif",fontSize:"2.5rem"}}>{fmtINR(total)}</div>
        <div style={{display:"flex",gap:"1.5rem",marginTop:"0.75rem"}}>
          {[["Vikas",vikasTotal],["Varsha",varshaTotal]].map(([name,amt])=>(
            <div key={name}>
              <div style={{fontSize:"0.6rem",color:"rgba(255,255,255,0.55)",fontFamily:"'Nunito',sans-serif"}}>{name}</div>
              <div style={{fontSize:"0.95rem",fontWeight:700,fontFamily:"'Nunito',sans-serif"}}>{fmtINR(amt)}</div>
            </div>
          ))}
        </div>
      </div>

      <button onClick={()=>{ setForm(p=>({...p,exchangeRate:rate||347,tripId:trip.id})); setModal(true); }}
        style={{width:"100%",padding:"0.85rem",background:"var(--blush-500)",border:"none",borderRadius:14,color:"white",fontWeight:700,fontSize:"0.9rem",cursor:"pointer",fontFamily:"'Nunito',sans-serif",marginBottom:"1rem",boxShadow:"0 4px 16px rgba(196,77,138,0.3)",transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}
        onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-1px)"; e.currentTarget.style.boxShadow="0 6px 22px rgba(196,77,138,0.4)"; }}
        onMouseLeave={e=>{ e.currentTarget.style.transform="translateY(0)"; e.currentTarget.style.boxShadow="0 4px 16px rgba(196,77,138,0.3)"; }}>
        + Add Expense in VND
      </button>

      <div style={{display:"flex",flexDirection:"column",gap:"0.6rem"}}>
        {expenses?.map((e,i)=>(
          <div key={e.id} style={{
            background:"white",borderRadius:14,padding:"0.85rem 1rem",
            display:"flex",alignItems:"center",gap:"0.75rem",
            boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:"1px solid var(--warm-100)",
            animation:mounted?`expenseRowIn 0.38s ease ${i*0.05}s both`:"none",
            transition:"background 0.15s ease",
          }}
          onMouseEnter={e2=>e2.currentTarget.style.background="rgba(253,248,250,0.6)"}
          onMouseLeave={e2=>e2.currentTarget.style.background="white"}>
            <div style={{width:38,height:38,borderRadius:12,flexShrink:0,background:"var(--blush-50)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.1rem"}}>
              {e.category==="Food & Dining"?"🍜":e.category==="Transport"?"🚌":e.category==="Shopping"?"🛍️":e.category==="Activities"?"🎡":e.category==="Tips"?"💵":"💳"}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:600,fontSize:"0.88rem",color:"var(--text-dark)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{e.description}</div>
              <div style={{fontSize:"0.7rem",color:"var(--text-muted)"}}>{e.person} · Day {e.dayNumber||"?"} · {e.category}</div>
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div style={{fontWeight:700,color:"var(--blush-500)",fontSize:"0.92rem"}}>{fmtINR(e.amountInr)}</div>
              <div style={{fontSize:"0.65rem",color:"var(--text-muted)"}}>{Number(e.amountVnd).toLocaleString()} ₫</div>
            </div>
            <button onClick={()=>onDelete(e.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--text-muted)",fontSize:"0.8rem",padding:"0 4px",transition:"color 0.15s ease",opacity:0.5}}
              onMouseEnter={e2=>e2.currentTarget.style.opacity="1"}
              onMouseLeave={e2=>e2.currentTarget.style.opacity="0.5"}>🗑️</button>
          </div>
        ))}
        {(!expenses||expenses.length===0)&&(
          <div className="card" style={{textAlign:"center",padding:"2rem"}}>
            <div style={{fontSize:"2rem",marginBottom:"0.5rem"}}>💰</div>
            <div className="empty-state-text">No expenses yet</div>
            <div className="empty-state-sub">Tap + Add to log your first spend in Vietnam</div>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><div className="modal-title">💰 Add Expense</div><button className="modal-close" onClick={()=>setModal(false)}>✕</button></div>
            <div className="modal-body">
              {[
                <div className="form-row" key="pers">
                  <div className="form-group"><label className="form-label">Person</label><select className="form-select" value={form.person} onChange={e=>setForm(p=>({...p,person:e.target.value}))}><option>Vikas</option><option>Varsha</option></select></div>
                  <div className="form-group"><label className="form-label">Day</label><select className="form-select" value={form.dayNumber} onChange={e=>setForm(p=>({...p,dayNumber:e.target.value}))}><option value="">Select day</option>{days?.map(d=><option key={d.id} value={d.dayNumber}>Day {d.dayNumber} – {d.city}</option>)}</select></div>
                </div>,
                <div className="form-group" key="desc"><label className="form-label">Description</label><input className="form-input" value={form.description} autoFocus onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="e.g. Pho at Old Quarter"/></div>,
                <div className="form-group" key="cur">
                  <label className="form-label">Enter amount in</label>
                  <div style={{display:"flex",gap:"0.5rem",marginBottom:"0.75rem"}}>
                    {["VND","INR"].map(cur=>(
                      <button key={cur} onClick={()=>setForm(p=>({...p,inputCurrency:cur,amountVnd:"",amountInrInput:""}))}
                        style={{flex:1,padding:"0.6rem",borderRadius:12,border:"none",cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.88rem",background:form.inputCurrency===cur?"var(--blush-500)":"var(--warm-50)",color:form.inputCurrency===cur?"white":"var(--text-dark)",boxShadow:form.inputCurrency===cur?"0 4px 12px rgba(196,77,138,0.3)":"none",transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}>
                        {cur==="VND"?"🇻🇳 VND (₫)":"🇮🇳 INR (₹)"}
                      </button>
                    ))}
                  </div>
                  {form.inputCurrency==="VND"?(
                    <div>
                      <input type="number" className="form-input" value={form.amountVnd} onChange={e=>setForm(p=>({...p,amountVnd:e.target.value}))} placeholder="e.g. 150000"/>
                      {form.amountVnd&&form.exchangeRate&&<div style={{fontSize:"0.78rem",color:"var(--sage-deep)",marginTop:4,fontWeight:700,padding:"0.4rem 0.75rem",background:"rgba(74,222,128,0.08)",borderRadius:8}}>≈ {fmtINR((Number(form.amountVnd)/Number(form.exchangeRate)).toFixed(2))} INR</div>}
                    </div>
                  ):(
                    <div>
                      <input type="number" className="form-input" value={form.amountInrInput} onChange={e=>{ const inr=e.target.value; const vnd=inr?(Number(inr)*Number(form.exchangeRate)).toFixed(0):""; setForm(p=>({...p,amountInrInput:inr,amountVnd:vnd})); }} placeholder="e.g. 500"/>
                      {form.amountInrInput&&form.exchangeRate&&<div style={{fontSize:"0.78rem",color:"var(--sage-deep)",marginTop:4,fontWeight:700,padding:"0.4rem 0.75rem",background:"rgba(74,222,128,0.08)",borderRadius:8}}>≈ {Number(form.amountVnd).toLocaleString()} ₫ VND</div>}
                    </div>
                  )}
                </div>,
                <div className="form-group" key="rate"><label className="form-label" style={{display:"flex",justifyContent:"space-between"}}><span>Exchange Rate</span>{rate&&<span style={{color:"var(--sage-deep)",fontWeight:700,fontSize:"0.72rem"}}>Live: {rate.toFixed(0)}</span>}</label><input type="number" className="form-input" value={form.exchangeRate} onChange={e=>setForm(p=>({...p,exchangeRate:e.target.value}))}/></div>,
                <div className="form-group" key="cat"><label className="form-label">Category</label><select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>{EXPENSE_CATS.map(c=><option key={c}>{c}</option>)}</select></div>,
                <div className="form-group" key="date"><label className="form-label">Date</label><input type="date" className="form-input" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/></div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"0.75rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" disabled={!form.description||!form.amountVnd} onClick={()=>{ onAdd({...form,exchangeRate:Number(form.exchangeRate),amountVnd:Number(form.amountVnd)}); setModal(false); }}>Save</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.06}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Currency Converter ── */
function ConverterTab({ rate }) {
  const [inr, setInr] = useState("");
  const [vnd, setVnd] = useState("");
  const r=rate||347;

  return (
    <div>
      <div style={{background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",borderRadius:20,padding:"1.5rem",marginBottom:"1.25rem",textAlign:"center",color:"white",animation:"heroIn 0.5s ease both"}}>
        <div style={{fontSize:"0.65rem",color:"rgba(255,255,255,0.6)",textTransform:"uppercase",letterSpacing:"0.15em",marginBottom:8,fontFamily:"'Nunito',sans-serif"}}>Live Exchange Rate</div>
        <div style={{fontFamily:"'Nunito',sans-serif",fontSize:"1.9rem",fontWeight:800,letterSpacing:"-0.5px"}}>1 INR = {r.toFixed(2)} VND</div>
        <div style={{fontSize:"0.72rem",color:"rgba(255,255,255,0.5)",marginTop:4,fontFamily:"'Nunito',sans-serif"}}>{rate?"Live rate from ExchangeRate-API":"Using fallback rate"}</div>
      </div>
      <div className="card">
        <div className="form-group"><label className="form-label">Indian Rupees (₹ INR)</label>
          <input type="number" className="form-input" value={inr} placeholder="Enter INR" onChange={e=>{ setInr(e.target.value); setVnd(e.target.value?(Number(e.target.value)*r).toFixed(0):""); }} style={{fontSize:"1.1rem",fontWeight:600}}/></div>
        <div style={{textAlign:"center",fontSize:"1.5rem",margin:"0.5rem 0",color:"var(--blush-400)",transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",cursor:"default"}}
          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.2) rotate(180deg)"}
          onMouseLeave={e=>e.currentTarget.style.transform="scale(1) rotate(0deg)"}>⇅</div>
        <div className="form-group"><label className="form-label">Vietnamese Dong (₫ VND)</label>
          <input type="number" className="form-input" value={vnd} placeholder="Enter VND" onChange={e=>{ setVnd(e.target.value); setInr(e.target.value?(Number(e.target.value)/r).toFixed(2):""); }} style={{fontSize:"1.1rem",fontWeight:600}}/></div>
        {inr&&vnd&&(
          <div style={{background:"var(--warm-50)",borderRadius:12,padding:"1rem",textAlign:"center",marginTop:"0.5rem",animation:"heroIn 0.3s ease both"}}>
            <div style={{fontSize:"0.82rem",color:"var(--text-soft)",marginBottom:4}}>₹{Number(inr).toLocaleString("en-IN")} = {Number(vnd).toLocaleString("vi-VN")} ₫</div>
            <div style={{fontSize:"0.72rem",color:"var(--text-muted)"}}>Quick ref: ₹100 = {(100*r).toFixed(0)} ₫ · ₹500 = {(500*r).toFixed(0)} ₫ · ₹1000 = {(1000*r).toFixed(0)} ₫</div>
          </div>
        )}
        <div style={{marginTop:"1.25rem",borderTop:"1px solid var(--warm-100)",paddingTop:"1rem"}}>
          <div style={{fontSize:"0.7rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.75rem"}}>Quick Reference</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem"}}>
            {[100,200,500,1000,2000,5000].map((amt,i)=>(
              <div key={amt} style={{background:"var(--warm-50)",borderRadius:10,padding:"0.6rem 0.75rem",display:"flex",justifyContent:"space-between",animation:`travelStatIn 0.35s ease ${i*0.04}s both`,transition:"all 0.15s ease",cursor:"default"}}
                onMouseEnter={e=>{ e.currentTarget.style.background="var(--blush-50)"; e.currentTarget.style.transform="scale(1.02)"; }}
                onMouseLeave={e=>{ e.currentTarget.style.background="var(--warm-50)"; e.currentTarget.style.transform="scale(1)"; }}>
                <span style={{fontSize:"0.82rem",fontWeight:600,color:"var(--text-dark)"}}>₹{amt}</span>
                <span style={{fontSize:"0.78rem",color:"var(--blush-500)",fontWeight:600}}>{(amt*r).toFixed(0)} ₫</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Packing Tab ── */
function PackingTab({ packing, tripId, onToggle, onAdd, onDelete }) {
  const [newItem, setNewItem] = useState("");
  const [newCat, setNewCat]   = useState("General");
  const [checkAnim, setCheckAnim] = useState({});
  const [mounted, setMounted]     = useState(false);
  useEffect(()=>setMounted(true),[]);

  const categories=[...new Set(packing?.map(p=>p.category)||[])];
  const packed=packing?.filter(p=>p.packed).length||0;
  const total=packing?.length||0;

  const handleToggle=(id)=>{
    setCheckAnim(p=>({...p,[id]:true}));
    setTimeout(()=>setCheckAnim(p=>{const n={...p};delete n[id];return n;}),450);
    onToggle(id);
  };

  let packIdx=0;

  return (
    <div>
      <div style={{background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",borderRadius:16,padding:"1rem 1.25rem",marginBottom:"1.25rem",color:"white",display:"flex",justifyContent:"space-between",alignItems:"center",animation:"heroIn 0.5s ease both"}}>
        <div>
          <div style={{fontFamily:"'Italiana',serif",fontSize:"1.5rem"}}>{packed}/{total}</div>
          <div style={{fontSize:"0.7rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif"}}>items packed</div>
        </div>
        <div style={{width:70,height:70,position:"relative"}}>
          <svg viewBox="0 0 70 70" style={{transform:"rotate(-90deg)"}}>
            <circle cx="35" cy="35" r="28" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="6"/>
            <circle cx="35" cy="35" r="28" fill="none" stroke="#4ade80" strokeWidth="6"
              strokeDasharray={`${total>0?(packed/total)*175.9:0} 175.9`}
              strokeLinecap="round" style={{transition:"stroke-dasharray 1s cubic-bezier(0.77,0,0.175,1)"}}/>
          </svg>
          <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.78rem",fontWeight:700,color:"white"}}>
            {total>0?Math.round((packed/total)*100):0}%
          </div>
        </div>
      </div>

      <div style={{display:"flex",gap:"0.5rem",marginBottom:"1rem"}}>
        <input className="form-input" value={newItem} onChange={e=>setNewItem(e.target.value)}
          onKeyDown={e=>{ if(e.key==="Enter"&&newItem.trim()){ onAdd({tripId,item:newItem.trim(),category:newCat}); setNewItem(""); }}}
          placeholder="Add item..." style={{flex:1}}/>
        <select className="form-select" value={newCat} onChange={e=>setNewCat(e.target.value)} style={{width:120}}>
          {["Documents","Clothing","Toiletries","Electronics","Accessories","Money","General"].map(c=><option key={c}>{c}</option>)}
        </select>
        <button onClick={()=>{ if(newItem.trim()){ onAdd({tripId,item:newItem.trim(),category:newCat}); setNewItem(""); }}}
          className="btn btn-primary btn-sm" style={{flexShrink:0}}>+ Add</button>
      </div>

      {categories.map((cat,ci)=>(
        <div key={cat} style={{marginBottom:"1.25rem"}}>
          <div style={{fontSize:"0.7rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.5rem",animation:mounted?`travelTabIn 0.35s ease ${ci*0.06}s both`:"none"}}>{cat}</div>
          <div style={{display:"flex",flexDirection:"column",gap:"0.4rem"}}>
            {packing?.filter(p=>p.category===cat).map(p=>{
              const delay=`${0.04+(packIdx++)*0.035}s`;
              return (
                <div key={p.id} style={{
                  display:"flex",alignItems:"center",gap:"0.75rem",
                  padding:"0.65rem 0.9rem",borderRadius:12,
                  background:p.packed?"rgba(74,222,128,0.06)":"white",
                  border:`1px solid ${p.packed?"rgba(74,222,128,0.2)":"var(--warm-100)"}`,
                  boxShadow:"0 1px 4px rgba(0,0,0,0.04)",
                  animation:mounted?`packItemIn 0.35s ease ${delay} both`:"none",
                  transition:"background 0.2s ease, border-color 0.2s ease",
                }}>
                  <button onClick={()=>handleToggle(p.id)}
                    style={{
                      width:22,height:22,borderRadius:"50%",flexShrink:0,border:"none",cursor:"pointer",
                      background:p.packed?"#4ade80":"transparent",
                      border:`2px solid ${p.packed?"#4ade80":"var(--warm-300)"}`,
                      display:"flex",alignItems:"center",justifyContent:"center",
                      color:"white",fontSize:"0.65rem",
                      transition:"background 0.2s ease, border-color 0.2s ease",
                      animation:checkAnim[p.id]?"packCheckBounce 0.45s cubic-bezier(0.34,1.56,0.64,1)":"none",
                    }}>
                    {p.packed?"✓":""}
                  </button>
                  <span style={{flex:1,fontSize:"0.88rem",color:p.packed?"var(--text-muted)":"var(--text-dark)",textDecoration:p.packed?"line-through":"none",transition:"color 0.2s ease"}}>{p.item}</span>
                  <button onClick={()=>onDelete(p.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--text-muted)",fontSize:"0.8rem",opacity:0.4,transition:"opacity 0.15s"}}
                    onMouseEnter={e=>e.currentTarget.style.opacity="0.8"}
                    onMouseLeave={e=>e.currentTarget.style.opacity="0.4"}>✕</button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Flights Tab ── */
function FlightsTab({ flights, onUpdate }) {
  const [editId, setEditId] = useState(null);
  const [form, setForm]     = useState({});
  const [mounted, setMounted] = useState(false);
  useEffect(()=>setMounted(true),[]);

  return (
    <div>
      <div style={{fontSize:"0.78rem",color:"var(--text-soft)",marginBottom:"1rem",padding:"0.75rem",background:"rgba(196,77,138,0.06)",borderRadius:10,border:"1px solid rgba(196,77,138,0.15)",fontFamily:"'Nunito',sans-serif"}}>
        ✈️ Book flights and update details below. Tap any flight to edit.
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
        {flights?.map((f,i)=>(
          <div key={f.id} style={{
            background:"white",borderRadius:16,overflow:"hidden",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
            border:`1.5px solid ${f.booked?"rgba(74,222,128,0.3)":"var(--warm-100)"}`,
            animation:mounted?`dayCardIn 0.45s ease ${0.08+i*0.08}s both`:"none",
            transition:"transform 0.2s ease, box-shadow 0.2s ease",
          }}
          onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="0 6px 20px rgba(0,0,0,0.1)"; }}
          onMouseLeave={e=>{ e.currentTarget.style.transform="translateY(0)"; e.currentTarget.style.boxShadow="0 2px 12px rgba(0,0,0,0.06)"; }}>
            <div style={{padding:"1rem",display:"flex",alignItems:"center",gap:"0.75rem"}}>
              <div style={{fontSize:"1.5rem"}}>✈️</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:"0.9rem",color:"var(--text-dark)"}}>{f.leg}</div>
                <div style={{fontSize:"0.72rem",color:"var(--text-muted)"}}>{f.flightNumber||"Flight not booked yet"} · {f.notes}</div>
                {f.departureTime&&<div style={{fontSize:"0.75rem",color:"var(--text-soft)",marginTop:2}}>Dep: {f.departureTime} → Arr: {f.arrivalTime||"TBD"}</div>}
              </div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                <span style={{fontSize:"0.7rem",fontWeight:700,borderRadius:20,padding:"3px 10px",background:f.booked?"rgba(74,222,128,0.12)":"rgba(251,191,36,0.12)",color:f.booked?"#16a34a":"#b45309"}}>
                  {f.booked?"✅ Booked":"⏳ Pending"}
                </span>
                <button onClick={()=>{ setEditId(f.id); setForm({flightNumber:f.flightNumber||"",departureTime:f.departureTime||"",arrivalTime:f.arrivalTime||"",booked:f.booked,notes:f.notes||""}); }}
                  style={{fontSize:"0.72rem",padding:"3px 10px",borderRadius:8,border:"1px solid var(--warm-200)",background:"var(--warm-50)",cursor:"pointer",color:"var(--text-soft)",transition:"all 0.15s"}}
                  onMouseEnter={e=>{ e.currentTarget.style.background="var(--blush-50)"; e.currentTarget.style.color="var(--blush-500)"; }}
                  onMouseLeave={e=>{ e.currentTarget.style.background="var(--warm-50)"; e.currentTarget.style.color="var(--text-soft)"; }}>Edit</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editId && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setEditId(null)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><div className="modal-title">✈️ Update Flight</div><button className="modal-close" onClick={()=>setEditId(null)}>✕</button></div>
            <div className="modal-body">
              {[
                <div className="form-group" key="fn"><label className="form-label">Flight Number</label><input className="form-input" value={form.flightNumber} onChange={e=>setForm(p=>({...p,flightNumber:e.target.value}))} placeholder="e.g. VN 123"/></div>,
                <div className="form-row" key="times">
                  <div className="form-group"><label className="form-label">Departure</label><input className="form-input" value={form.departureTime} onChange={e=>setForm(p=>({...p,departureTime:e.target.value}))} placeholder="e.g. 10:30"/></div>
                  <div className="form-group"><label className="form-label">Arrival</label><input className="form-input" value={form.arrivalTime} onChange={e=>setForm(p=>({...p,arrivalTime:e.target.value}))} placeholder="e.g. 12:45"/></div>
                </div>,
                <div className="form-group" key="notes"><label className="form-label">Notes</label><input className="form-input" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Any notes..."/></div>,
                <div className="flex items-center gap-sm" key="booked" style={{marginBottom:"1rem"}}><input type="checkbox" id="booked" checked={form.booked} onChange={e=>setForm(p=>({...p,booked:e.target.checked}))} style={{cursor:"pointer"}}/><label htmlFor="booked" style={{fontSize:"0.88rem",fontWeight:600,cursor:"pointer"}}>Mark as Booked ✅</label></div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end"}}>
                  <button className="btn btn-ghost" onClick={()=>setEditId(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={()=>{ onUpdate(editId,form); setEditId(null); }}>Save</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Documents Tab ── */
function DocumentsTab({ documents, tripId, onAdd, onUpdate }) {
  const [modal, setModal]   = useState(false);
  const [editDoc, setEditDoc] = useState(null);
  const [form, setForm]     = useState({tripId,title:"",content:"",type:"general"});
  const [mounted, setMounted] = useState(false);
  useEffect(()=>setMounted(true),[]);
  const DOC_ICONS={package:"📦",tips:"💵",emergency:"🆘",general:"📄"};

  return (
    <div>
      <button onClick={()=>{ setEditDoc(null); setForm({tripId,title:"",content:"",type:"general"}); setModal(true); }}
        style={{width:"100%",padding:"0.85rem",background:"var(--blush-500)",border:"none",borderRadius:14,color:"white",fontWeight:700,fontSize:"0.9rem",cursor:"pointer",fontFamily:"'Nunito',sans-serif",marginBottom:"1rem",transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}
        onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-1px)"; e.currentTarget.style.boxShadow="0 6px 22px rgba(196,77,138,0.4)"; }}
        onMouseLeave={e=>{ e.currentTarget.style.transform="translateY(0)"; e.currentTarget.style.boxShadow="none"; }}>
        + Add Document
      </button>
      <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
        {documents?.map((d,i)=>(
          <div key={d.id} style={{
            background:"white",borderRadius:16,padding:"1.1rem",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)",
            animation:mounted?`dayCardIn 0.45s ease ${0.08+i*0.08}s both`:"none",
            transition:"transform 0.2s ease",
          }}
          onMouseEnter={e=>e.currentTarget.style.transform="translateY(-1px)"}
          onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}>
            <div style={{display:"flex",alignItems:"center",gap:"0.6rem",marginBottom:"0.6rem"}}>
              <span style={{fontSize:"1.2rem"}}>{DOC_ICONS[d.type]||"📄"}</span>
              <span style={{fontWeight:700,fontSize:"0.92rem",flex:1}}>{d.title}</span>
              <button onClick={()=>{ setEditDoc(d); setForm({tripId,title:d.title,content:d.content,type:d.type}); setModal(true); }}
                style={{fontSize:"0.72rem",padding:"3px 10px",borderRadius:8,border:"1px solid var(--warm-200)",background:"var(--warm-50)",cursor:"pointer",color:"var(--text-soft)",transition:"all 0.15s"}}
                onMouseEnter={e=>{ e.currentTarget.style.background="var(--blush-50)"; e.currentTarget.style.color="var(--blush-500)"; }}
                onMouseLeave={e=>{ e.currentTarget.style.background="var(--warm-50)"; e.currentTarget.style.color="var(--text-soft)"; }}>Edit</button>
            </div>
            <div style={{fontSize:"0.8rem",color:"var(--text-soft)",lineHeight:1.6,whiteSpace:"pre-line"}}>{d.content}</div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><div className="modal-title">{editDoc?"Edit Document":"Add Document"}</div><button className="modal-close" onClick={()=>setModal(false)}>✕</button></div>
            <div className="modal-body">
              {[
                <div className="form-group" key="title"><label className="form-label">Title</label><input className="form-input" value={form.title} autoFocus onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="e.g. Hotel Details"/></div>,
                <div className="form-group" key="type"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}><option value="general">General</option><option value="package">Package</option><option value="emergency">Emergency</option><option value="tips">Tips</option></select></div>,
                <div className="form-group" key="content"><label className="form-label">Content</label><textarea className="form-input" value={form.content} rows={6} style={{resize:"none"}} onChange={e=>setForm(p=>({...p,content:e.target.value}))} placeholder="Notes, details, contacts..."/></div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"0.75rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" disabled={!form.title} onClick={()=>{ editDoc?onUpdate(editDoc.id,form):onAdd(form); setModal(false); }}>Save</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main ── */
export default function Travel() {
  const [selectedSlug, setSelectedSlug] = useState(null);
  if(selectedSlug) return <TripDetail slug={selectedSlug} onBack={()=>setSelectedSlug(null)}/>;
  return <TripsHome onSelect={setSelectedSlug}/>;
}