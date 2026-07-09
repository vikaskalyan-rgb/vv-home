import { useState, useEffect, useCallback, useRef } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR = { "Content-Type": "application/json" };
const EXCHANGE_API = "https://v6.exchangerate-api.com/v6/0e5372f5d8757f4d8c589206/latest/INR";

const CITY_EMOJIS = { "Phu Quoc":"🏖️","Da Nang":"🌉","Da Nang → Home":"🏠","Bengaluru → Phu Quoc":"✈️","Phu Quoc → Da Nang":"✈️" };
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
  @keyframes outfitIn { from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);} }
  @keyframes appDl { 0%{transform:scale(1);}40%{transform:scale(1.18);}70%{transform:scale(0.9);}100%{transform:scale(1);} }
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
        {tab==="packing"   && <PackingTab tripId={trip.id} trip={trip} days={days}/>}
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

/* ══════════════════════════════════════════════════════════════
   PACKING TAB — API-driven, generic per tripId
   ══════════════════════════════════════════════════════════════ */

const CHECKLIST_DATA = {
  "Travel Documents":["Passport (valid 6+ months)","Vietnam eVisa printout (hard copy — mandatory)","All 3 flight e-tickets printed","Hotel booking confirmations","Travel insurance policy","Pickyourtrail itinerary printed","Passport-size photos × 4 each","Pan Card / Aadhaar (for boarding)","Emergency contact card"],
  "Clothes — Vikas":["4 × dry-fit/polo tees","2 × linen shirts (smart casual)","1 × light jacket/cardigan (Ba Na Hills!)","3 × shorts (1 swim shorts)","2 × trousers/chinos","1 × rash guard (island day)","7 × underwear + socks","1 pair sneakers","1 pair flip flops","1 pair loafers/slip-ons (Hoi An)"],
  "Clothes — Varsha":["3 × dresses (floral, midi, maxi)","2 × tops + palazzo/pants","1 × co-ord set (casual/night market)","1 × light jacket (Ba Na Hills!)","1 × swimsuit + sarong/cover-up","1 × stole/dupatta (temples/caves)","7 × innerwear","1 pair comfortable sneakers","1 pair sandals","1 pair flip flops (beach/pool)"],
  "Toiletries & Grooming":["Sunscreen SPF 50+ (very important!)","Mosquito repellent (cream/spray)","Toothbrush + toothpaste","Shampoo + conditioner (travel size)","Face wash + moisturiser","Deodorant × 2","Lip balm (sun/wind)","Feminine hygiene products (Varsha)","Razor + shaving gel (Vikas)","Hair ties / clips (Varsha)","Compact mirror","Makeup essentials (Varsha)"],
  "Medicines & First Aid":["Dolo 650 / Paracetamol","Imodium / ORS (travel tummy)","Avomine (motion sickness — boat days!)","Antacid (Gelusil/Eno)","Antihistamine (Cetirizine)","Band-aids + antiseptic cream","Personal prescription medicines","Thermometer (small digital)","Eye drops (dust/pool)"],
  "Electronics & Accessories":["Phone + charger (both phones)","Power bank (10,000+ mAh)","Universal travel adapter","Earphones/AirPods","Camera + extra SD card","Waterproof phone pouch (island day!)","Vietnam SIM (buy at PQC airport)","Selfie stick / mini tripod","Charging cables (USB-C/Lightning)"],
  "Money & Payments":["USD cash (~$150 per person for tips/emergencies)","Forex card or international debit card","Inform your bank of international travel","Notify Niyo/HDFC travel card before travel","Keep small VND cash for local vendors"],
  "Bags & Luggage":["1 check-in trolley bag (≤20 kg each)","1 cabin bag / backpack (≤7 kg each)","Small waterproof day bag (island/rain)","Zip-lock bags × 5 (wet clothes, snacks)","Luggage lock × 2","Luggage tags with contact info"],
  "Miscellaneous":["Compact umbrella / rain poncho","Sunglasses × 2 (both of you)","Cap/hat (beach + safari days)","Snacks for flights (biscuits, nuts)","Reusable water bottle","Neck pillow (long KL layover!)","Wet wipes + hand sanitiser","Tissues / tissue paper rolls","Safety pins × 10","Pen × 2 (immigration forms)"],
};
const CAT_ICONS_MAP = {"Travel Documents":"📋","Clothes — Vikas":"👕","Clothes — Varsha":"👗","Toiletries & Grooming":"🧴","Medicines & First Aid":"💊","Electronics & Accessories":"📱","Money & Payments":"💳","Bags & Luggage":"🧳","Miscellaneous":"✨"};

/* ── Weight Tracker (local only — just a calculator) ── */
function WeightTracker() {
  const [vikas,  setVikas]  = useState("");
  const [varsha, setVarsha] = useState("");
  return (
    <div style={{background:"white",borderRadius:16,padding:"1rem",marginBottom:"1rem",border:"1px solid var(--warm-100)"}}>
      <div style={{fontWeight:700,fontSize:"0.88rem",marginBottom:"0.25rem"}}>⚖️ Bag Weight Tracker</div>
      <div style={{fontSize:"0.72rem",color:"var(--text-muted)",marginBottom:"0.75rem"}}>Check-in limit: 20 kg · Cabin: 7 kg each</div>
      {[["Vikas",vikas,setVikas,"var(--blush-400)"],["Varsha",varsha,setVarsha,"var(--mauve-deep)"]].map(([name,val,set,col])=>{
        const pct=Math.min(100,(Number(val)/20)*100);
        const c=pct>90?"#f87171":pct>75?"#fbbf24":col;
        return (
          <div key={name} style={{marginBottom:"0.75rem"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:"0.3rem"}}>
              <span style={{fontSize:"0.8rem",fontWeight:600}}>{name}</span>
              <span style={{fontSize:"0.78rem",color:c,fontWeight:700}}>{val?`${val} / 20 kg`:"Enter weight"}</span>
            </div>
            <div style={{display:"flex",gap:"0.6rem",alignItems:"center"}}>
              <div style={{flex:1,height:6,background:"var(--warm-100)",borderRadius:4,overflow:"hidden"}}>
                <div style={{width:`${pct}%`,height:"100%",background:c,borderRadius:4,transition:"width 0.8s ease"}}/>
              </div>
              <input type="number" min="0" max="30" step="0.1" value={val} onChange={e=>set(e.target.value)}
                placeholder="kg" style={{width:56,padding:"0.25rem 0.4rem",borderRadius:8,border:"1px solid var(--warm-200)",fontFamily:"'Nunito',sans-serif",fontSize:"0.8rem",textAlign:"center"}}/>
            </div>
            {Number(val)>20&&<div style={{fontSize:"0.7rem",color:"#f87171",marginTop:3}}>⚠️ Over! Remove {(Number(val)-20).toFixed(1)} kg</div>}
          </div>
        );
      })}
    </div>
  );
}

/* ── Checklist sub-tab — API driven ── */
function ChecklistSubTab({tripId}) {
  const [items,     setItems]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [checkAnim, setCheckAnim] = useState({});
  const [openCats,  setOpenCats]  = useState({});

  const BASE = `${API_URL}/travel/trips/${tripId}/packing/checklist`;

  useEffect(()=>{
    fetch(BASE,{headers:HDR}).then(r=>r.ok?r.json():[]).then(data=>{
      setItems(data);
      // open all cats by default
      const cats=[...new Set(data.map(i=>i.category))];
      const o={}; cats.forEach(c=>{o[c]=true;}); setOpenCats(o);
    }).catch(()=>{}).finally(()=>setLoading(false));
  },[tripId]);

  const toggle=async(item)=>{
    setCheckAnim(p=>({...p,[item.id]:true}));
    setTimeout(()=>setCheckAnim(p=>{const n={...p};delete n[item.id];return n;}),450);
    // Optimistic
    setItems(prev=>prev.map(i=>i.id===item.id?{...i,checked:!i.checked}:i));
    try{ await fetch(`${BASE}/${item.id}/toggle`,{method:"PATCH",headers:HDR}); }
    catch{ setItems(prev=>prev.map(i=>i.id===item.id?{...i,checked:!i.checked}:i)); }
  };

  if(loading) return <div style={{textAlign:"center",padding:"2rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>;

  // Group by category preserving insertion order
  const cats=[...new Set(items.map(i=>i.category))];
  const grouped=cats.reduce((acc,cat)=>{ acc[cat]=items.filter(i=>i.category===cat); return acc; },{});
  const total=items.length;
  const done=items.filter(i=>i.checked).length;
  const pct=total>0?Math.round((done/total)*100):0;

  return (
    <div>
      <div style={{background:"white",borderRadius:16,padding:"1rem",marginBottom:"1rem",border:"1px solid var(--warm-100)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem"}}>
          <div style={{fontWeight:700,fontSize:"0.88rem"}}>✅ Overall Progress</div>
          <span style={{fontFamily:"'Bodoni Moda',serif",fontSize:"1.1rem",color:"var(--blush-500)",fontWeight:700}}>{pct}%</span>
        </div>
        <div style={{height:7,background:"var(--warm-100)",borderRadius:4,overflow:"hidden",marginBottom:"0.4rem"}}>
          <div style={{width:`${pct}%`,height:"100%",background:"var(--blush-400)",borderRadius:4,transition:"width 0.8s ease"}}/>
        </div>
        <div style={{fontSize:"0.72rem",color:"var(--text-muted)"}}>{done} of {total} items packed</div>
      </div>

      <WeightTracker/>

      {Object.entries(grouped).map(([cat,catItems],ci)=>{
        const catDone=catItems.filter(i=>i.checked).length;
        const isOpen=openCats[cat]!==false;
        return (
          <div key={cat} style={{marginBottom:"0.6rem",animation:`dayCardIn 0.4s ease ${ci*0.04}s both`}}>
            <button onClick={()=>setOpenCats(p=>({...p,[cat]:!isOpen}))} style={{
              width:"100%",background:"white",border:`1.5px solid ${isOpen?"var(--blush-200)":"var(--warm-100)"}`,
              borderRadius:isOpen?"12px 12px 0 0":12,padding:"0.8rem 1rem",cursor:"pointer",
              textAlign:"left",display:"flex",alignItems:"center",gap:"0.65rem",transition:"all 0.2s ease",
            }}>
              <span style={{fontSize:"1.1rem"}}>{CAT_ICONS_MAP[cat]||"📦"}</span>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:"0.85rem",color:"var(--text-dark)"}}>{cat}</div>
                <div style={{fontSize:"0.68rem",color:"var(--text-soft)"}}>{catDone}/{catItems.length} packed</div>
              </div>
              <div style={{width:34,height:34,position:"relative",flexShrink:0}}>
                <svg viewBox="0 0 34 34" style={{transform:"rotate(-90deg)"}}>
                  <circle cx="17" cy="17" r="13" fill="none" stroke="var(--warm-100)" strokeWidth="3"/>
                  <circle cx="17" cy="17" r="13" fill="none"
                    stroke={catDone===catItems.length?"var(--sage)":"var(--blush-300)"} strokeWidth="3"
                    strokeDasharray={`${catItems.length>0?(catDone/catItems.length)*81.68:0} 81.68`}
                    strokeLinecap="round" style={{transition:"stroke-dasharray 0.6s ease"}}/>
                </svg>
                <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.52rem",fontWeight:700,color:"var(--text-dark)"}}>
                  {catItems.length>0?Math.round((catDone/catItems.length)*100):0}%
                </div>
              </div>
              <span style={{color:"var(--text-muted)",fontSize:"0.82rem",transition:"transform 0.25s ease",transform:isOpen?"rotate(180deg)":"rotate(0)",flexShrink:0}}>▼</span>
            </button>
            {isOpen&&(
              <div style={{background:"white",border:"1.5px solid var(--blush-200)",borderTop:"none",borderRadius:"0 0 12px 12px",padding:"0.4rem 1rem 0.6rem"}}>
                {catItems.map((item,ii)=>(
                  <button key={item.id} onClick={()=>toggle(item)} style={{
                    width:"100%",display:"flex",alignItems:"center",gap:"0.6rem",
                    padding:"0.48rem 0.4rem",background:"none",border:"none",cursor:"pointer",textAlign:"left",
                    borderBottom:ii<catItems.length-1?"1px solid var(--warm-50)":"none",
                  }}>
                    <div style={{
                      width:19,height:19,borderRadius:"50%",flexShrink:0,
                      border:`2px solid ${item.checked?"#4ade80":"var(--warm-300)"}`,
                      background:item.checked?"#4ade80":"transparent",
                      display:"flex",alignItems:"center",justifyContent:"center",
                      color:"white",fontSize:"0.6rem",transition:"all 0.2s ease",
                      animation:checkAnim[item.id]?"packCheckBounce 0.45s cubic-bezier(0.34,1.56,0.64,1)":"none",
                    }}>{item.checked?"✓":""}</div>
                    <span style={{fontSize:"0.8rem",flex:1,lineHeight:1.4,color:item.checked?"var(--text-muted)":"var(--text-dark)",textDecoration:item.checked?"line-through":"none",transition:"all 0.2s ease"}}>{item.item}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Outfit sub-tab — API driven ── */
function OutfitSubTab({tripId, person, days}) {
  const [outfits,  setOutfits]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [adding,   setAdding]   = useState(null); // {dayNum, section}
  const [newText,  setNewText]  = useState("");
  const [openDay,  setOpenDay]  = useState(days?.[0]?.dayNumber||1);
  const [saving,   setSaving]   = useState(false);

  const BASE = `${API_URL}/travel/trips/${tripId}/packing/outfits`;
  const color = person==="Vikas"?"var(--blush-500)":"var(--mauve-deep)";

  useEffect(()=>{
    fetch(`${BASE}?person=${person}`,{headers:HDR})
      .then(r=>r.ok?r.json():[]).then(setOutfits).catch(()=>[])
      .finally(()=>setLoading(false));
  },[tripId,person]);

  const addOutfit=async()=>{
    if(!newText.trim()||!adding||saving) return;
    setSaving(true);
    try{
      const res=await fetch(BASE,{method:"POST",headers:HDR,body:JSON.stringify({
        person, dayNumber:adding.dayNum, section:adding.section, outfit:newText.trim()
      })});
      const saved=await res.json();
      setOutfits(prev=>[...prev,saved]);
    }catch{}
    setNewText(""); setAdding(null); setSaving(false);
  };

  const removeOutfit=async(id)=>{
    setOutfits(prev=>prev.filter(o=>o.id!==id));
    try{ await fetch(`${BASE}/${id}`,{method:"DELETE",headers:HDR}); }catch{}
  };

  const getOutfits=(dayNum,section)=>outfits.filter(o=>o.dayNumber===dayNum&&o.section===section);
  const total=outfits.length;

  if(loading) return <div style={{textAlign:"center",padding:"2rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>;

  return (
    <div>
      <div style={{background:color+"18",border:`1px solid ${color}30`,borderRadius:14,padding:"0.85rem 1rem",marginBottom:"1rem",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontWeight:700,fontSize:"0.95rem",color}}>{person==="Vikas"?"👔":"👗"} {person}'s Outfits</div>
          <div style={{fontSize:"0.72rem",color:"var(--text-muted)"}}>{days?.length||0} days · {total} outfit{total!==1?"s":""} planned</div>
        </div>
        <div style={{fontFamily:"'Bodoni Moda',serif",fontSize:"2.2rem",color,opacity:0.25}}>{total}</div>
      </div>

      {(days||[]).map((day,di)=>{
        const isOpen=openDay===day.dayNumber;
        const inside=getOutfits(day.dayNumber,"inside");
        const outside=getOutfits(day.dayNumber,"outside");
        const dayTotal=inside.length+outside.length;
        // Format date from startDate + dayNumber
        return (
          <div key={day.id||day.dayNumber} style={{marginBottom:"0.5rem",animation:`dayCardIn 0.4s ease ${di*0.04}s both`}}>
            <button onClick={()=>setOpenDay(isOpen?null:day.dayNumber)} style={{
              width:"100%",background:"white",border:`1.5px solid ${isOpen?color+"60":"var(--warm-100)"}`,
              borderRadius:isOpen?"12px 12px 0 0":12,padding:"0.75rem 1rem",cursor:"pointer",
              textAlign:"left",display:"flex",alignItems:"center",gap:"0.65rem",transition:"all 0.2s ease",
            }}>
              <div style={{width:34,height:34,borderRadius:9,flexShrink:0,background:isOpen?color:"var(--warm-50)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.82rem",fontWeight:800,color:isOpen?"white":"var(--text-dark)",transition:"all 0.2s"}}>
                {day.dayNumber}
              </div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:"0.85rem",color:"var(--text-dark)"}}>Day {day.dayNumber} · {day.title}</div>
                <div style={{fontSize:"0.68rem",color:"var(--text-soft)"}}>{day.city} · {dayTotal>0?`${dayTotal} outfit${dayTotal!==1?"s":""}`:"Nothing planned yet"}</div>
              </div>
              <span style={{color:"var(--text-muted)",fontSize:"0.82rem",transition:"transform 0.25s ease",transform:isOpen?"rotate(180deg)":"rotate(0)",flexShrink:0}}>▼</span>
            </button>

            {isOpen&&(
              <div style={{background:"white",border:`1.5px solid ${color}60`,borderTop:"none",borderRadius:"0 0 12px 12px",padding:"0.75rem 1rem",animation:"outfitIn 0.3s ease both"}}>
                {[{s:"inside",label:"🏨 Inside Hotel",sub:"Loungewear, PJs, room outfit"},{s:"outside",label:"🌴 Outside Hotel",sub:"Activities, sightseeing, dining"}].map(({s,label,sub})=>{
                  const sectionItems=getOutfits(day.dayNumber,s);
                  const isAdding=adding?.dayNum===day.dayNumber&&adding?.section===s;
                  return (
                    <div key={s} style={{marginBottom:"0.75rem"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.4rem"}}>
                        <div>
                          <div style={{fontSize:"0.78rem",fontWeight:700,color}}>{label}</div>
                          <div style={{fontSize:"0.62rem",color:"var(--text-muted)"}}>{sub}</div>
                        </div>
                        <button onClick={()=>{setAdding({dayNum:day.dayNumber,section:s});setNewText("");}}
                          style={{background:color+"18",border:"none",borderRadius:7,padding:"0.2rem 0.55rem",cursor:"pointer",color,fontSize:"0.7rem",fontWeight:700,fontFamily:"'Nunito',sans-serif"}}>
                          + Add
                        </button>
                      </div>
                      {sectionItems.length===0&&!isAdding&&(
                        <div style={{fontSize:"0.72rem",color:"var(--text-muted)",fontStyle:"italic",padding:"0.2rem 0"}}>No outfit yet</div>
                      )}
                      {sectionItems.map(o=>(
                        <div key={o.id} style={{display:"flex",alignItems:"center",gap:"0.5rem",padding:"0.38rem 0.6rem",borderRadius:8,background:"var(--warm-50)",marginBottom:"0.28rem",animation:"outfitIn 0.25s ease both"}}>
                          <span style={{fontSize:"0.85rem",flexShrink:0}}>{person==="Vikas"?"👔":"👗"}</span>
                          <span style={{flex:1,fontSize:"0.8rem",color:"var(--text-dark)"}}>{o.outfit}</span>
                          <button onClick={()=>removeOutfit(o.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--text-muted)",fontSize:"0.72rem",opacity:0.45,transition:"opacity 0.15s"}}
                            onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>✕</button>
                        </div>
                      ))}
                      {isAdding&&(
                        <div style={{display:"flex",gap:"0.35rem",marginTop:"0.25rem",animation:"outfitIn 0.22s ease both"}}>
                          <input autoFocus className="form-input" style={{flex:1,padding:"0.38rem 0.6rem",fontSize:"0.8rem"}}
                            placeholder={person==="Vikas"?"e.g. Blue linen shirt + chinos":"e.g. Floral midi dress"}
                            value={newText} onChange={e=>setNewText(e.target.value)}
                            onKeyDown={e=>{if(e.key==="Enter")addOutfit();if(e.key==="Escape")setAdding(null);}}/>
                          <button onClick={addOutfit} disabled={saving} className="btn btn-primary btn-sm" style={{flexShrink:0}}>✓</button>
                          <button onClick={()=>setAdding(null)} className="btn btn-ghost btn-sm" style={{flexShrink:0}}>✕</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Apps sub-tab — API driven ── */
function AppsSubTab({tripId}) {
  const [apps,    setApps]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [anim,    setAnim]    = useState(null);

  const BASE = `${API_URL}/travel/trips/${tripId}/packing/apps`;

  useEffect(()=>{
    fetch(BASE,{headers:HDR}).then(r=>r.ok?r.json():[]).then(setApps).catch(()=>[]).finally(()=>setLoading(false));
  },[tripId]);

  const toggle=async(app)=>{
    setAnim(app.id); setTimeout(()=>setAnim(null),400);
    setApps(prev=>prev.map(a=>a.id===app.id?{...a,downloaded:!a.downloaded}:a));
    try{ await fetch(`${BASE}/${app.id}/toggle`,{method:"PATCH",headers:HDR}); }
    catch{ setApps(prev=>prev.map(a=>a.id===app.id?{...a,downloaded:!a.downloaded}:a)); }
  };

  if(loading) return <div style={{textAlign:"center",padding:"2rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>;

  const dlCount=apps.filter(a=>a.downloaded).length;

  // App metadata for display (icon + desc) — keyed by name
  const APP_META = {
    "Grab":             {icon:"🚗",  desc:"Taxi & food delivery. Essential everywhere!",          priority:true},
    "Google Maps":      {icon:"🗺️",  desc:"Download offline maps before flying",                 priority:true},
    "Google Translate": {icon:"🌐",  desc:"Download local language offline",                     priority:true},
    "AirAsia / VietJet":{icon:"✈️",  desc:"Check-in and boarding pass access",                   priority:true},
    "eVisa Portal":     {icon:"🛂",  desc:"Screenshot your approved eVisa and save offline",     priority:true},
    "XE Currency":      {icon:"💱",  desc:"Real-time currency conversion",                       priority:false},
    "Klook":            {icon:"🎡",  desc:"Backup option to book activities on the go",          priority:false},
    "WhatsApp":         {icon:"💬",  desc:"Keep your travel agent's number saved",               priority:false},
  };

  const priorityApps=apps.filter(a=>APP_META[a.appName]?.priority!==false);
  const goodApps=apps.filter(a=>APP_META[a.appName]?.priority===false);

  return (
    <div>
      <div style={{background:"white",borderRadius:14,padding:"0.9rem 1rem",marginBottom:"1rem",border:"1px solid var(--warm-100)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.5rem"}}>
          <div style={{fontWeight:700,fontSize:"0.88rem"}}>📲 App Downloads</div>
          <span style={{fontSize:"0.78rem",fontWeight:700,color:"var(--sage-deep)"}}>{dlCount}/{apps.length} done</span>
        </div>
        <div style={{height:6,background:"var(--warm-100)",borderRadius:4,overflow:"hidden"}}>
          <div style={{width:`${apps.length>0?(dlCount/apps.length)*100:0}%`,height:"100%",background:"var(--sage)",borderRadius:4,transition:"width 0.6s ease"}}/>
        </div>
        <div style={{fontSize:"0.7rem",color:"var(--text-muted)",marginTop:"0.4rem"}}>Download all before flying — some need offline setup!</div>
      </div>

      {priorityApps.length>0&&<div style={{fontSize:"0.65rem",fontWeight:700,color:"var(--blush-500)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.4rem"}}>🔴 Must Have</div>}
      {priorityApps.map((app,i)=>{ const m=APP_META[app.appName]||{icon:"📱",desc:""}; return (
        <div key={app.id} style={{display:"flex",alignItems:"center",gap:"0.65rem",padding:"0.7rem 0.9rem",marginBottom:"0.4rem",background:app.downloaded?"rgba(74,222,128,0.06)":"white",border:`1px solid ${app.downloaded?"rgba(74,222,128,0.25)":"var(--warm-100)"}`,borderRadius:13,transition:"all 0.2s ease",animation:`packItemIn 0.35s ease ${i*0.05}s both`}}>
          <span style={{fontSize:"1.3rem",flexShrink:0}}>{m.icon}</span>
          <div style={{flex:1}}>
            <div style={{fontSize:"0.85rem",fontWeight:700,color:app.downloaded?"var(--text-muted)":"var(--text-dark)",textDecoration:app.downloaded?"line-through":"none"}}>{app.appName}</div>
            <div style={{fontSize:"0.68rem",color:"var(--text-muted)",lineHeight:1.4}}>{m.desc}</div>
          </div>
          <button onClick={()=>toggle(app)} style={{width:26,height:26,borderRadius:"50%",border:"none",cursor:"pointer",background:app.downloaded?"var(--sage)":"var(--warm-100)",color:app.downloaded?"white":"var(--text-muted)",fontSize:"0.68rem",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s",animation:anim===app.id?"appDl 0.4s cubic-bezier(0.34,1.56,0.64,1)":"none"}}>
            {app.downloaded?"✓":"↓"}
          </button>
        </div>
      );})}

      {goodApps.length>0&&<div style={{fontSize:"0.65rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",margin:"0.75rem 0 0.4rem"}}>🟡 Good to Have</div>}
      {goodApps.map((app,i)=>{ const m=APP_META[app.appName]||{icon:"📱",desc:""}; return (
        <div key={app.id} style={{display:"flex",alignItems:"center",gap:"0.65rem",padding:"0.7rem 0.9rem",marginBottom:"0.4rem",background:app.downloaded?"rgba(74,222,128,0.06)":"white",border:`1px solid ${app.downloaded?"rgba(74,222,128,0.25)":"var(--warm-100)"}`,borderRadius:13,transition:"all 0.2s ease",animation:`packItemIn 0.35s ease ${(i+5)*0.05}s both`}}>
          <span style={{fontSize:"1.3rem",flexShrink:0}}>{m.icon}</span>
          <div style={{flex:1}}>
            <div style={{fontSize:"0.85rem",fontWeight:700,color:app.downloaded?"var(--text-muted)":"var(--text-dark)",textDecoration:app.downloaded?"line-through":"none"}}>{app.appName}</div>
            <div style={{fontSize:"0.68rem",color:"var(--text-muted)",lineHeight:1.4}}>{m.desc}</div>
          </div>
          <button onClick={()=>toggle(app)} style={{width:26,height:26,borderRadius:"50%",border:"none",cursor:"pointer",background:app.downloaded?"var(--sage)":"var(--warm-100)",color:app.downloaded?"white":"var(--text-muted)",fontSize:"0.68rem",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s",animation:anim===app.id?"appDl 0.4s cubic-bezier(0.34,1.56,0.64,1)":"none"}}>
            {app.downloaded?"✓":"↓"}
          </button>
        </div>
      );})}
    </div>
  );
}

/* ── Tips sub-tab — generic travel tips ── */
function TipsSubTab({trip}) {
  const tips=[
    ["💵","Tip well for good service — check local tipping norms before flying"],
    ["🛂","Keep visa printout + passport ready at immigration at all times"],
    ["🚿","Tap water may not be drinkable — buy bottled water everywhere"],
    ["🥾","Remove shoes at temples, religious sites & some restaurants"],
    ["📸","Ask before photographing locals — always a good practice"],
    ["🤝","Bargain at local markets — start at 40–50% of quoted price"],
    ["🌙","Night markets are best visited 6–11 PM — great street food!"],
    ["💊","Take motion sickness tablets 30 min BEFORE any boat rides"],
    ["🔋","Keep power bank fully charged every night — long activity days"],
    ["💳","Inform your bank of travel dates to avoid card blocks abroad"],
  ];
  return (
    <div>
      {trip&&(
        <div style={{background:"linear-gradient(135deg,rgba(168,197,181,0.12),rgba(196,181,212,0.08))",border:"1px solid rgba(168,197,181,0.3)",borderRadius:16,padding:"1rem",marginBottom:"1rem"}}>
          <div style={{fontWeight:700,fontSize:"0.88rem",color:"var(--sage-deep)",marginBottom:"0.5rem"}}>🗺️ {trip.title}</div>
          <div style={{fontSize:"0.8rem",color:"var(--text-soft)"}}>{trip.destination}</div>
          <div style={{fontSize:"0.72rem",color:"var(--text-muted)",marginTop:"0.25rem"}}>
            {new Date(trip.startDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})} →{" "}
            {new Date(trip.endDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
          </div>
        </div>
      )}
      <div style={{background:"white",borderRadius:16,padding:"1rem",border:"1px solid var(--warm-100)"}}>
        <div style={{fontWeight:700,fontSize:"0.88rem",marginBottom:"0.75rem"}}>💡 General Travel Tips</div>
        {tips.map(([icon,tip],i)=>(
          <div key={i} style={{display:"flex",gap:"0.55rem",alignItems:"flex-start",padding:"0.45rem 0",borderBottom:i<tips.length-1?"1px solid var(--warm-50)":"none"}}>
            <span style={{fontSize:"0.92rem",flexShrink:0,marginTop:1}}>{icon}</span>
            <span style={{fontSize:"0.8rem",color:"var(--text-soft)",lineHeight:1.5}}>{tip}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main PackingTab — receives tripId + days from TripDetail ── */
function PackingTab({ tripId, trip, days }) {
  const [packTab, setPackTab] = useState("checklist");
  const [mounted, setMounted] = useState(false);
  useEffect(()=>setMounted(true),[]);

  const PACK_TABS=[
    {key:"checklist", label:"✅ Checklist"},
    {key:"vikas",     label:"👔 Vikas"},
    {key:"varsha",    label:"👗 Varsha"},
    {key:"apps",      label:"📲 Apps"},
    {key:"tips",      label:"💡 Tips"},
  ];

  return (
    <div>
      {/* Sub-tabs */}
      <div style={{display:"flex",gap:"0.3rem",overflowX:"auto",paddingBottom:"0.25rem",marginBottom:"1rem"}}>
        {PACK_TABS.map((t,i)=>(
          <button key={t.key} onClick={()=>setPackTab(t.key)} style={{
            flexShrink:0,padding:"0.42rem 0.8rem",borderRadius:18,border:"none",cursor:"pointer",
            fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.74rem",
            background:packTab===t.key?"var(--blush-500)":"var(--warm-50)",
            color:packTab===t.key?"white":"var(--text-soft)",
            boxShadow:packTab===t.key?"0 3px 10px rgba(196,77,138,0.28)":"none",
            transition:"all 0.22s cubic-bezier(0.34,1.56,0.64,1)",
            transform:packTab===t.key?"scale(1.04)":"scale(1)",
            animation:mounted?`travelTabIn 0.35s ease ${i*0.04}s both`:"none",
          }}>{t.label}</button>
        ))}
      </div>

      {/* Sub-tab content — all receive tripId, fully API driven */}
      <div key={`${tripId}-${packTab}`} style={{animation:"tabContentIn 0.3s ease both"}}>
        {packTab==="checklist" && <ChecklistSubTab tripId={tripId}/>}
        {packTab==="vikas"     && <OutfitSubTab tripId={tripId} person="Vikas"  days={days}/>}
        {packTab==="varsha"    && <OutfitSubTab tripId={tripId} person="Varsha" days={days}/>}
        {packTab==="apps"      && <AppsSubTab   tripId={tripId}/>}
        {packTab==="tips"      && <TipsSubTab   trip={trip}/>}
      </div>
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