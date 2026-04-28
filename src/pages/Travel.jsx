import { useState, useEffect, useCallback } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR = { "Content-Type": "application/json" };
const EXCHANGE_API = "https://v6.exchangerate-api.com/v6/0e5372f5d8757f4d8c589206/latest/INR";

const CITY_EMOJIS = { "Ha Noi":"🏛️","Ha Long Bay":"⛵","Ha Long → Phu Quoc":"✈️","Phu Quoc":"🏖️","Da Nang":"🌉","Da Nang → Home":"🏠" };
const EXPENSE_CATS = ["Food & Dining","Transport","Shopping","Activities","Tips","Accommodation","Other"];
const fmtINR = (n) => `₹${Number(n||0).toLocaleString("en-IN")}`;
const fmtVND = (n) => `₦${Number(n||0).toLocaleString("vi-VN")}`;

// ── COUNTDOWN ─────────────────────────────────────────────────
function Countdown({ startDate }) {
  const days = Math.max(0, Math.ceil((new Date(startDate) - new Date()) / 86400000));
  if (days === 0) return <span style={{ color:"#4ade80",fontWeight:700 }}>Today! 🎉</span>;
  return <span><strong style={{ fontSize:"1.1rem" }}>{days}</strong> days to go ✈️</span>;
}

// ── TRIPS HOME ────────────────────────────────────────────────
function TripsHome({ onSelect }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/travel/trips`, { headers: HDR })
      .then(r => r.ok ? r.json() : [])
      .then(setTrips).catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ paddingBottom: "2rem" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 className="page-title">
          <span style={{ fontSize: "1.5rem", marginRight: 8 }}>✈️</span>
          <em style={{ fontStyle: "italic", color: "var(--blush-500)" }}>Our Travels</em>
        </h1>
        <p className="page-subtitle">Adventures together 🌏</p>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center",padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto",borderTopColor:"var(--blush-400)" }}/>
        </div>
      ) : trips.length === 0 ? (
        <div className="card"><div className="empty-state"><div style={{fontSize:"3rem"}}>✈️</div><div className="empty-state-text">No trips yet</div></div></div>
      ) : (
        <div style={{ display:"flex",flexDirection:"column",gap:"1.25rem" }}>
          {trips.map(trip => {
            const daysLeft = Math.max(0, Math.ceil((new Date(trip.startDate) - new Date()) / 86400000));
            const isOngoing = new Date(trip.startDate) <= new Date() && new Date(trip.endDate) >= new Date();
            return (
              <button key={trip.id} onClick={() => onSelect(trip.slug)}
                style={{ border:"none",padding:0,borderRadius:24,overflow:"hidden",cursor:"pointer",
                  background:"none",textAlign:"left",
                  boxShadow:"0 8px 32px rgba(0,0,0,0.12)",
                  WebkitTapHighlightColor:"transparent" }}>
                {/* Hero */}
                <div style={{ background:`linear-gradient(135deg,#1a3a2a,#2d6a4f)`,
                  padding:"2rem 1.5rem 1.5rem",position:"relative",overflow:"hidden" }}>
                  <div style={{ position:"absolute",top:-30,right:-30,width:120,height:120,
                    borderRadius:"50%",background:"rgba(255,255,255,0.05)" }}/>
                  <div style={{ fontSize:"3.5rem",marginBottom:"0.5rem" }}>{trip.coverEmoji}</div>
                  <div style={{ fontSize:"0.62rem",color:"rgba(255,255,255,0.6)",
                    fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",
                    letterSpacing:"0.15em",marginBottom:4 }}>
                    {trip.country} · {new Date(trip.startDate).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})} – {new Date(trip.endDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
                  </div>
                  <div style={{ fontFamily:"'Italiana',serif",fontSize:"2rem",color:"white",
                    lineHeight:1.1,marginBottom:4 }}>{trip.title}</div>
                  <div style={{ fontSize:"0.82rem",color:"rgba(255,255,255,0.7)",
                    fontFamily:"'Nunito',sans-serif" }}>{trip.destination}</div>
                  {isOngoing && (
                    <div style={{ position:"absolute",top:14,right:14,background:"#4ade80",
                      color:"#14532d",borderRadius:20,padding:"4px 12px",fontSize:"0.72rem",
                      fontWeight:700,fontFamily:"'Nunito',sans-serif" }}>● LIVE</div>
                  )}
                </div>
                {/* Footer */}
                <div style={{ background:"white",padding:"1rem 1.5rem",
                  display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                  <div style={{ fontSize:"0.85rem",color:"var(--text-soft)",fontFamily:"'Nunito',sans-serif" }}>
                    <Countdown startDate={trip.startDate}/>
                  </div>
                  <div style={{ display:"flex",alignItems:"center",gap:"0.5rem" }}>
                    <div style={{ fontSize:"0.75rem",color:"var(--text-muted)",fontFamily:"'Nunito',sans-serif" }}>
                      Budget: {fmtINR(trip.budgetInr)}
                    </div>
                    <span style={{ color:"var(--blush-500)",fontSize:"1.1rem" }}>→</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── TRIP DETAIL ───────────────────────────────────────────────
function TripDetail({ slug, onBack }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]       = useState("dashboard");
  const [rate, setRate]     = useState(null);
  const [toast, setToast]   = useState(null);

  const showToast = (m) => { setToast(m); setTimeout(()=>setToast(null),2500); };

  const loadData = useCallback(() => {
    fetch(`${API_URL}/travel/trips/${slug}/full`, { headers: HDR })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => { loadData(); }, [loadData]);

  // Fetch live exchange rate
  useEffect(() => {
    fetch(EXCHANGE_API)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.conversion_rates?.VND) setRate(d.conversion_rates.VND); })
      .catch(() => setRate(347)); // fallback rate
  }, []);

  if (loading) return (
    <div style={{ display:"flex",alignItems:"center",justifyContent:"center",minHeight:"60vh" }}>
      <div className="login-spinner" style={{ borderTopColor:"var(--blush-400)" }}/>
    </div>
  );
  if (!data) return <div className="card"><div className="empty-state-text">Trip not found</div></div>;

  const { trip, days, activities, expenses, packing, flights, documents, totalSpentInr } = data;
  const budget = Number(trip.budgetInr || 0);
  const spent  = Number(totalSpentInr || 0);
  const remaining = budget - spent;
  const spentPct = budget > 0 ? Math.min(100, Math.round((spent/budget)*100)) : 0;

  const TABS = [
    { key:"dashboard", label:"📊", full:"Dashboard" },
    { key:"itinerary", label:"🗓️", full:"Itinerary" },
    { key:"expenses",  label:"💰", full:"Expenses"  },
    { key:"converter", label:"💱", full:"Currency"  },
    { key:"packing",   label:"🧳", full:"Packing"   },
    { key:"flights",   label:"✈️", full:"Flights"   },
    { key:"documents", label:"📋", full:"Docs"      },
  ];

  return (
    <div style={{ paddingBottom:"2rem" }}>
      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",
        padding:"1.25rem 1.25rem 1rem",marginBottom:"1.25rem",
        borderRadius:"0 0 24px 24px" }}>
        <div style={{ display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.75rem" }}>
          <button onClick={onBack}
            style={{ background:"rgba(255,255,255,0.12)",border:"1px solid rgba(255,255,255,0.2)",
              borderRadius:"50%",width:36,height:36,cursor:"pointer",color:"white",
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1rem",flexShrink:0 }}>
            ←
          </button>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:"'Italiana',serif",fontSize:"1.4rem",color:"white",lineHeight:1.1 }}>
              {trip.coverEmoji} {trip.title}
            </div>
            <div style={{ fontSize:"0.7rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif" }}>
              {trip.destination}
            </div>
          </div>
        </div>
        {/* Budget mini bar */}
        <div style={{ background:"rgba(255,255,255,0.08)",borderRadius:12,padding:"0.75rem 1rem" }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:"0.4rem" }}>
            <span style={{ fontSize:"0.7rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif" }}>Budget {fmtINR(budget)}</span>
            <span style={{ fontSize:"0.7rem",color:"rgba(255,255,255,0.7)",fontFamily:"'Nunito',sans-serif" }}>Spent {fmtINR(spent)} · {spentPct}%</span>
          </div>
          <div style={{ background:"rgba(255,255,255,0.15)",borderRadius:4,height:6,overflow:"hidden" }}>
            <div style={{ width:`${spentPct}%`,height:"100%",borderRadius:4,transition:"width 0.5s",
              background:spentPct>80?"#f87171":spentPct>60?"#fbbf24":"#4ade80" }}/>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex",gap:"0.35rem",overflowX:"auto",paddingBottom:"0.25rem",
        marginBottom:"1.25rem",paddingLeft:"0.25rem" }}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            style={{ flexShrink:0,padding:"0.5rem 0.9rem",borderRadius:20,border:"none",cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.78rem",transition:"all 0.2s",
              background:tab===t.key?"var(--blush-500)":"white",
              color:tab===t.key?"white":"var(--text-soft)",
              boxShadow:tab===t.key?"0 4px 12px rgba(196,77,138,0.3)":"0 2px 8px rgba(0,0,0,0.06)" }}>
            {t.label} {t.full}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab==="dashboard" && <DashboardTab trip={trip} days={days} activities={activities} expenses={expenses} flights={flights} budget={budget} spent={spent} remaining={remaining} spentPct={spentPct} rate={rate}/>}
      {tab==="itinerary" && <ItineraryTab days={days} activities={activities} onToggle={async(id)=>{ await fetch(`${API_URL}/travel/activities/${id}/toggle`,{method:"PATCH",headers:HDR}); loadData(); showToast("Updated ✅"); }}/>}
      {tab==="expenses"  && <ExpensesTab trip={trip} expenses={expenses} days={days} rate={rate} onAdd={async(form)=>{ await fetch(`${API_URL}/travel/expenses`,{method:"POST",headers:HDR,body:JSON.stringify(form)}); loadData(); showToast("Expense added 💰"); }} onDelete={async(id)=>{ await fetch(`${API_URL}/travel/expenses/${id}`,{method:"DELETE",headers:HDR}); loadData(); }}/>}
      {tab==="converter" && <ConverterTab rate={rate}/>}
      {tab==="packing"   && <PackingTab packing={packing} tripId={trip.id} onToggle={async(id)=>{ await fetch(`${API_URL}/travel/packing/${id}/toggle`,{method:"PATCH",headers:HDR}); loadData(); }} onAdd={async(form)=>{ await fetch(`${API_URL}/travel/packing`,{method:"POST",headers:HDR,body:JSON.stringify(form)}); loadData(); }} onDelete={async(id)=>{ await fetch(`${API_URL}/travel/packing/${id}`,{method:"DELETE",headers:HDR}); loadData(); }}/>}
      {tab==="flights"   && <FlightsTab flights={flights} onUpdate={async(id,form)=>{ await fetch(`${API_URL}/travel/flights/${id}`,{method:"PATCH",headers:HDR,body:JSON.stringify(form)}); loadData(); showToast("Flight updated ✈️"); }}/>}
      {tab==="documents" && <DocumentsTab documents={documents} tripId={trip.id} onAdd={async(form)=>{ await fetch(`${API_URL}/travel/documents`,{method:"POST",headers:HDR,body:JSON.stringify(form)}); loadData(); }} onUpdate={async(id,form)=>{ await fetch(`${API_URL}/travel/documents/${id}`,{method:"PUT",headers:HDR,body:JSON.stringify(form)}); loadData(); }}/>}

      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}

// ── DASHBOARD TAB ─────────────────────────────────────────────
function DashboardTab({ trip, days, activities, expenses, flights, budget, spent, remaining, spentPct, rate }) {
  const daysLeft = Math.max(0, Math.ceil((new Date(trip.startDate) - new Date()) / 86400000));
  const tripDay  = days?.find(d => {
    const s = new Date(trip.startDate);
    s.setDate(s.getDate() + d.dayNumber - 1);
    return s.toDateString() === new Date().toDateString();
  });
  const todayActivities = tripDay ? activities?.filter(a => a.tripDayId === tripDay.id) : [];
  const completedCount  = activities?.filter(a => a.completed).length || 0;
  const totalCount      = activities?.length || 0;
  const unbooked        = flights?.filter(f => !f.booked).length || 0;
  const recentExpenses  = expenses?.slice(0, 5) || [];

  return (
    <div>
      {/* Countdown hero */}
      <div style={{ background:"linear-gradient(135deg,#0f2d1f,#1a4a30)",borderRadius:20,
        padding:"1.5rem",marginBottom:"1.25rem",textAlign:"center",
        boxShadow:"0 8px 32px rgba(0,0,0,0.2)" }}>
        <div style={{ fontSize:"0.7rem",color:"rgba(255,255,255,0.55)",
          fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",
          letterSpacing:"0.15em",marginBottom:"0.5rem" }}>Vietnam Honeymoon</div>
        <div style={{ fontFamily:"'Italiana',serif",fontSize:"3rem",color:"white",lineHeight:1 }}>
          {daysLeft === 0 ? "🎉 It's Today!" : daysLeft}
        </div>
        {daysLeft > 0 && <div style={{ fontSize:"1rem",color:"rgba(255,255,255,0.6)",
          fontFamily:"'Nunito',sans-serif",marginTop:4 }}>days until takeoff ✈️</div>}
        <div style={{ fontSize:"0.78rem",color:"rgba(255,255,255,0.45)",
          fontFamily:"'Nunito',sans-serif",marginTop:8 }}>
          {new Date(trip.startDate).toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem",marginBottom:"1.25rem" }}>
        {[
          ["💰","Budget Left",fmtINR(remaining),remaining < 0 ? "#f87171" : "#4ade80"],
          ["✅","Activities Done",`${completedCount}/${totalCount}`,"var(--blush-400)"],
          ["✈️","Flights to Book",unbooked > 0 ? `${unbooked} pending` : "All booked ✅",unbooked > 0 ? "#fbbf24" : "#4ade80"],
          ["💱","Live Rate",rate ? `1 INR = ${rate?.toFixed(0)} VND` : "Loading...","var(--mauve-deep)"],
        ].map(([icon,label,val,color])=>(
          <div key={label} style={{ background:"white",borderRadius:16,padding:"1rem",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)" }}>
            <div style={{ fontSize:"1.3rem",marginBottom:"0.3rem" }}>{icon}</div>
            <div style={{ fontSize:"0.65rem",color:"var(--text-muted)",textTransform:"uppercase",
              letterSpacing:"0.08em",marginBottom:2,fontFamily:"'Nunito',sans-serif" }}>{label}</div>
            <div style={{ fontWeight:700,fontSize:"0.88rem",color,fontFamily:"'Nunito',sans-serif" }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Today's plan */}
      {tripDay && (
        <div style={{ background:"white",borderRadius:16,padding:"1.1rem",marginBottom:"1.25rem",
          border:"1.5px solid var(--blush-100)",boxShadow:"0 2px 12px rgba(0,0,0,0.06)" }}>
          <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--blush-500)",
            textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem" }}>
            📍 Today — Day {tripDay.dayNumber}
          </div>
          <div style={{ fontWeight:700,fontSize:"0.95rem",color:"var(--text-dark)",marginBottom:4 }}>{tripDay.title}</div>
          <div style={{ fontSize:"0.78rem",color:"var(--text-soft)",marginBottom:"0.75rem" }}>
            🏨 {tripDay.hotel} · 🍽️ {tripDay.meals}
          </div>
          {todayActivities.slice(0,4).map(a => (
            <div key={a.id} style={{ display:"flex",alignItems:"center",gap:"0.6rem",
              fontSize:"0.82rem",color:a.completed?"var(--text-muted)":"var(--text-dark)",
              marginBottom:"0.35rem",textDecoration:a.completed?"line-through":"none" }}>
              <span>{a.completed?"✅":"○"}</span> {a.title}
              {a.timeSlot && <span style={{ fontSize:"0.68rem",color:"var(--text-muted)",marginLeft:"auto" }}>{a.timeSlot}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Recent expenses */}
      {recentExpenses.length > 0 && (
        <div style={{ background:"white",borderRadius:16,padding:"1.1rem",
          boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)" }}>
          <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",
            textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.75rem" }}>
            Recent Expenses
          </div>
          {recentExpenses.map(e => (
            <div key={e.id} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",
              padding:"0.4rem 0",borderBottom:"1px solid var(--warm-50)" }}>
              <div>
                <div style={{ fontSize:"0.85rem",fontWeight:600,color:"var(--text-dark)" }}>{e.description}</div>
                <div style={{ fontSize:"0.7rem",color:"var(--text-muted)" }}>{e.person} · {e.category}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:"0.85rem",fontWeight:700,color:"var(--blush-500)" }}>{fmtINR(e.amountInr)}</div>
                <div style={{ fontSize:"0.65rem",color:"var(--text-muted)" }}>{fmtVND(e.amountVnd)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── ITINERARY TAB ─────────────────────────────────────────────
function ItineraryTab({ days, activities, onToggle }) {
  const [openDay, setOpenDay] = useState(null);

  return (
    <div style={{ display:"flex",flexDirection:"column",gap:"0.75rem" }}>
      {days?.map(day => {
        const dayActivities = activities?.filter(a => a.tripDayId === day.id) || [];
        const done = dayActivities.filter(a=>a.completed).length;
        const isOpen = openDay === day.id;
        return (
          <div key={day.id} style={{ background:"white",borderRadius:18,
            overflow:"hidden",boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
            border:`1.5px solid ${isOpen?"var(--blush-200)":"var(--warm-100)"}` }}>
            <button onClick={() => setOpenDay(isOpen?null:day.id)}
              style={{ width:"100%",padding:"1rem 1.1rem",background:"none",border:"none",
                cursor:"pointer",textAlign:"left",display:"flex",alignItems:"center",gap:"0.75rem" }}>
              {/* Day number badge */}
              <div style={{ width:40,height:40,borderRadius:12,flexShrink:0,
                background:`linear-gradient(135deg,#1a3a2a,#2d6a4f)`,
                display:"flex",alignItems:"center",justifyContent:"center",
                fontFamily:"'Nunito',sans-serif",fontSize:"1rem",fontWeight:800,color:"white" }}>
                {day.dayNumber}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700,fontSize:"0.9rem",color:"var(--text-dark)",lineHeight:1.2 }}>
                  {day.title}
                </div>
                <div style={{ fontSize:"0.7rem",color:"var(--text-soft)",marginTop:2 }}>
                  {CITY_EMOJIS[day.city]||"📍"} {day.city} · {done}/{dayActivities.length} done
                </div>
              </div>
              <div style={{ display:"flex",flexDirection:"column",alignItems:"flex-end",gap:2 }}>
                {day.meals !== "Own" && (
                  <span style={{ fontSize:"0.6rem",background:"var(--sage-light)",
                    color:"var(--sage-deep)",borderRadius:20,padding:"2px 8px",
                    fontFamily:"'Nunito',sans-serif",fontWeight:600 }}>🍽️ Incl.</span>
                )}
                <span style={{ color:"var(--text-muted)",fontSize:"0.9rem" }}>{isOpen?"▲":"▼"}</span>
              </div>
            </button>

            {isOpen && (
              <div style={{ padding:"0 1.1rem 1.1rem",borderTop:"1px solid var(--warm-100)" }}>
                {/* Hotel & meals */}
                <div style={{ display:"flex",gap:"0.5rem",flexWrap:"wrap",margin:"0.75rem 0" }}>
                  {day.hotel && <span style={{ fontSize:"0.72rem",background:"var(--warm-50)",
                    color:"var(--text-soft)",borderRadius:20,padding:"3px 10px",
                    border:"1px solid var(--warm-200)",fontFamily:"'Nunito',sans-serif" }}>
                    🏨 {day.hotel}
                  </span>}
                  <span style={{ fontSize:"0.72rem",background:"var(--warm-50)",
                    color:"var(--text-soft)",borderRadius:20,padding:"3px 10px",
                    border:"1px solid var(--warm-200)",fontFamily:"'Nunito',sans-serif" }}>
                    🍽️ {day.meals}
                  </span>
                </div>
                {/* Description */}
                <p style={{ fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.6,
                  marginBottom:"1rem" }}>{day.description}</p>
                {/* Activities checklist */}
                <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",
                  textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem" }}>
                  Checklist
                </div>
                <div style={{ display:"flex",flexDirection:"column",gap:"0.5rem" }}>
                  {dayActivities.map(a => (
                    <button key={a.id} onClick={() => onToggle(a.id)}
                      style={{ display:"flex",alignItems:"flex-start",gap:"0.65rem",
                        padding:"0.6rem 0.75rem",borderRadius:12,border:"none",cursor:"pointer",
                        textAlign:"left",transition:"all 0.15s",width:"100%",
                        background:a.completed?"rgba(74,222,128,0.08)":"var(--warm-50)" }}>
                      <div style={{ width:20,height:20,borderRadius:"50%",flexShrink:0,
                        border:`2px solid ${a.completed?"#4ade80":"var(--warm-300)"}`,
                        background:a.completed?"#4ade80":"transparent",
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:"0.65rem",color:"white",marginTop:1 }}>
                        {a.completed?"✓":""}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:"0.88rem",fontWeight:700,
                          color:a.completed?"#aaa":"#1a1a1a",
                          textDecoration:a.completed?"line-through":"none" }}>{a.title}</div>
                        {a.description && <div style={{ fontSize:"0.75rem",color:a.completed?"#bbb":"#555",marginTop:2,lineHeight:1.4 }}>{a.description}</div>}
                      </div>
                      {a.timeSlot && (
                        <span style={{ fontSize:"0.65rem",color:"var(--text-muted)",
                          background:"var(--warm-100)",borderRadius:6,padding:"2px 6px",
                          flexShrink:0,fontFamily:"'Nunito',sans-serif",fontWeight:600 }}>
                          {a.timeSlot}
                        </span>
                      )}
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

// ── EXPENSES TAB ──────────────────────────────────────────────
function ExpensesTab({ trip, expenses, days, rate, onAdd, onDelete }) {
  const [modal, setModal] = useState(false);
  const [form, setForm]   = useState({
    tripId: trip.id, dayNumber:"", person:"Vikas",
    description:"", amountVnd:"", amountInrInput:"",
    inputCurrency:"VND", category:"Food & Dining",
    date: new Date().toISOString().split("T")[0],
    exchangeRate: rate || 347
  });

  const total    = expenses?.reduce((s,e)=>s+Number(e.amountInr||0),0) || 0;
  const vikasTotal = expenses?.filter(e=>e.person==="Vikas").reduce((s,e)=>s+Number(e.amountInr||0),0)||0;
  const varshaTotal = expenses?.filter(e=>e.person==="Varsha").reduce((s,e)=>s+Number(e.amountInr||0),0)||0;



  return (
    <div>
      {/* Summary */}
      <div style={{ background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",borderRadius:20,
        padding:"1.25rem",marginBottom:"1.25rem",color:"white" }}>
        <div style={{ fontSize:"0.65rem",color:"rgba(255,255,255,0.6)",textTransform:"uppercase",
          letterSpacing:"0.15em",fontFamily:"'Nunito',sans-serif",marginBottom:4 }}>Total Spent</div>
        <div style={{ fontFamily:"'Italiana',serif",fontSize:"2.5rem" }}>{fmtINR(total)}</div>
        <div style={{ display:"flex",gap:"1.5rem",marginTop:"0.75rem" }}>
          {[["Vikas",vikasTotal],["Varsha",varshaTotal]].map(([name,amt])=>(
            <div key={name}>
              <div style={{ fontSize:"0.6rem",color:"rgba(255,255,255,0.55)",fontFamily:"'Nunito',sans-serif" }}>{name}</div>
              <div style={{ fontSize:"0.95rem",fontWeight:700,fontFamily:"'Nunito',sans-serif" }}>{fmtINR(amt)}</div>
            </div>
          ))}
        </div>
      </div>

      <button onClick={() => { setForm(p=>({...p,exchangeRate:rate||347,tripId:trip.id})); setModal(true); }}
        style={{ width:"100%",padding:"0.85rem",background:"var(--blush-500)",border:"none",
          borderRadius:14,color:"white",fontWeight:700,fontSize:"0.9rem",cursor:"pointer",
          fontFamily:"'Nunito',sans-serif",marginBottom:"1rem",
          boxShadow:"0 4px 16px rgba(196,77,138,0.3)" }}>
        + Add Expense in VND
      </button>

      {/* Expense list */}
      <div style={{ display:"flex",flexDirection:"column",gap:"0.6rem" }}>
        {expenses?.map(e => (
          <div key={e.id} style={{ background:"white",borderRadius:14,padding:"0.85rem 1rem",
            display:"flex",alignItems:"center",gap:"0.75rem",
            boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:"1px solid var(--warm-100)" }}>
            <div style={{ width:38,height:38,borderRadius:12,flexShrink:0,
              background:"var(--blush-50)",display:"flex",alignItems:"center",
              justifyContent:"center",fontSize:"1.1rem" }}>
              {e.category==="Food & Dining"?"🍜":e.category==="Transport"?"🚌":e.category==="Shopping"?"🛍️":e.category==="Activities"?"🎡":e.category==="Tips"?"💵":"💳"}
            </div>
            <div style={{ flex:1,minWidth:0 }}>
              <div style={{ fontWeight:600,fontSize:"0.88rem",color:"var(--text-dark)",
                overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{e.description}</div>
              <div style={{ fontSize:"0.7rem",color:"var(--text-muted)" }}>
                {e.person} · Day {e.dayNumber||"?"} · {e.category}
              </div>
            </div>
            <div style={{ textAlign:"right",flexShrink:0 }}>
              <div style={{ fontWeight:700,color:"var(--blush-500)",fontSize:"0.92rem" }}>{fmtINR(e.amountInr)}</div>
              <div style={{ fontSize:"0.65rem",color:"var(--text-muted)" }}>{Number(e.amountVnd).toLocaleString()} ₫</div>
            </div>
            <button onClick={()=>onDelete(e.id)}
              style={{ background:"none",border:"none",cursor:"pointer",color:"var(--text-muted)",
                fontSize:"0.8rem",padding:"0 4px" }}>🗑️</button>
          </div>
        ))}
        {(!expenses || expenses.length === 0) && (
          <div className="card" style={{ textAlign:"center",padding:"2rem" }}>
            <div style={{ fontSize:"2rem",marginBottom:"0.5rem" }}>💰</div>
            <div className="empty-state-text">No expenses yet</div>
            <div className="empty-state-sub">Tap + Add to log your first spend in Vietnam</div>
          </div>
        )}
      </div>

      {/* Add expense modal */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">💰 Add Expense</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Person</label>
                  <select className="form-select" value={form.person} onChange={e=>setForm(p=>({...p,person:e.target.value}))}>
                    <option>Vikas</option><option>Varsha</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Day</label>
                  <select className="form-select" value={form.dayNumber} onChange={e=>setForm(p=>({...p,dayNumber:e.target.value}))}>
                    <option value="">Select day</option>
                    {days?.map(d=><option key={d.id} value={d.dayNumber}>Day {d.dayNumber} – {d.city}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description} autoFocus
                  onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="e.g. Pho at Old Quarter" />
              </div>
              {/* Currency toggle */}
              <div className="form-group">
                <label className="form-label">Enter amount in</label>
                <div style={{ display:"flex",gap:"0.5rem",marginBottom:"0.75rem" }}>
                  {["VND","INR"].map(cur=>(
                    <button key={cur} onClick={()=>setForm(p=>({...p,inputCurrency:cur,amountVnd:"",amountInrInput:""}))}
                      style={{ flex:1,padding:"0.6rem",borderRadius:12,border:"none",cursor:"pointer",
                        fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.88rem",
                        background:form.inputCurrency===cur?"var(--blush-500)":"var(--warm-50)",
                        color:form.inputCurrency===cur?"white":"var(--text-dark)",
                        boxShadow:form.inputCurrency===cur?"0 4px 12px rgba(196,77,138,0.3)":"none",
                        transition:"all 0.2s" }}>
                      {cur==="VND"?"🇻🇳 VND (₫)":"🇮🇳 INR (₹)"}
                    </button>
                  ))}
                </div>
              </div>

              {form.inputCurrency==="VND" ? (
                <div className="form-group">
                  <label className="form-label">Amount in VND (₫)</label>
                  <input type="number" className="form-input" value={form.amountVnd}
                    onChange={e=>setForm(p=>({...p,amountVnd:e.target.value}))} placeholder="e.g. 150000"/>
                  {form.amountVnd && form.exchangeRate && (
                    <div style={{ fontSize:"0.78rem",color:"var(--sage-deep)",marginTop:4,fontWeight:700,
                      padding:"0.4rem 0.75rem",background:"rgba(74,222,128,0.08)",borderRadius:8 }}>
                      ≈ {fmtINR((Number(form.amountVnd)/Number(form.exchangeRate)).toFixed(2))} INR
                    </div>
                  )}
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Amount in INR (₹)</label>
                  <input type="number" className="form-input" value={form.amountInrInput}
                    onChange={e=>{ const inr=e.target.value; const vnd=inr?(Number(inr)*Number(form.exchangeRate)).toFixed(0):""; setForm(p=>({...p,amountInrInput:inr,amountVnd:vnd})); }}
                    placeholder="e.g. 500"/>
                  {form.amountInrInput && form.exchangeRate && (
                    <div style={{ fontSize:"0.78rem",color:"var(--sage-deep)",marginTop:4,fontWeight:700,
                      padding:"0.4rem 0.75rem",background:"rgba(74,222,128,0.08)",borderRadius:8 }}>
                      ≈ {Number(form.amountVnd).toLocaleString()} ₫ VND
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label className="form-label" style={{display:"flex",justifyContent:"space-between"}}>
                  <span>Exchange Rate (1 INR = ? VND)</span>
                  {rate && <span style={{color:"var(--sage-deep)",fontWeight:700,fontSize:"0.72rem"}}>Live: {rate.toFixed(0)}</span>}
                </label>
                <input type="number" className="form-input" value={form.exchangeRate}
                  onChange={e=>setForm(p=>({...p,exchangeRate:e.target.value}))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>
                  {EXPENSE_CATS.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={form.date}
                  onChange={e=>setForm(p=>({...p,date:e.target.value}))}/>
              </div>
              <div className="flex gap-sm" style={{justifyContent:"flex-end",marginTop:"0.75rem"}}>
                <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                <button className="btn btn-primary"
                  disabled={!form.description||!form.amountVnd}
                  onClick={()=>{ onAdd({...form,exchangeRate:Number(form.exchangeRate),amountVnd:Number(form.amountVnd)}); setModal(false); }}>
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── CURRENCY CONVERTER ────────────────────────────────────────
function ConverterTab({ rate }) {
  const [inr, setInr] = useState("");
  const [vnd, setVnd] = useState("");
  const r = rate || 347;

  return (
    <div>
      <div style={{ background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",borderRadius:20,
        padding:"1.5rem",marginBottom:"1.25rem",textAlign:"center",color:"white" }}>
        <div style={{ fontSize:"0.65rem",color:"rgba(255,255,255,0.6)",textTransform:"uppercase",
          letterSpacing:"0.15em",marginBottom:8,fontFamily:"'Nunito',sans-serif" }}>Live Exchange Rate</div>
        <div style={{ fontFamily:"'Nunito',sans-serif",fontSize:"1.9rem",fontWeight:800,letterSpacing:"-0.5px" }}>1 INR = {r.toFixed(2)} VND</div>
        <div style={{ fontSize:"0.72rem",color:"rgba(255,255,255,0.5)",marginTop:4,fontFamily:"'Nunito',sans-serif" }}>
          {rate ? "Live rate from ExchangeRate-API" : "Using fallback rate"}
        </div>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label">Indian Rupees (₹ INR)</label>
          <input type="number" className="form-input" value={inr} placeholder="Enter INR"
            onChange={e=>{ setInr(e.target.value); setVnd(e.target.value?(Number(e.target.value)*r).toFixed(0):""); }}
            style={{ fontSize:"1.1rem",fontWeight:600 }} />
        </div>
        <div style={{ textAlign:"center",fontSize:"1.5rem",margin:"0.5rem 0",color:"var(--blush-400)" }}>⇅</div>
        <div className="form-group">
          <label className="form-label">Vietnamese Dong (₫ VND)</label>
          <input type="number" className="form-input" value={vnd} placeholder="Enter VND"
            onChange={e=>{ setVnd(e.target.value); setInr(e.target.value?(Number(e.target.value)/r).toFixed(2):""); }}
            style={{ fontSize:"1.1rem",fontWeight:600 }} />
        </div>
        {inr && vnd && (
          <div style={{ background:"var(--warm-50)",borderRadius:12,padding:"1rem",textAlign:"center",marginTop:"0.5rem" }}>
            <div style={{ fontSize:"0.82rem",color:"var(--text-soft)",marginBottom:4 }}>
              ₹{Number(inr).toLocaleString("en-IN")} = {Number(vnd).toLocaleString("vi-VN")} ₫
            </div>
            <div style={{ fontSize:"0.72rem",color:"var(--text-muted)" }}>
              Quick ref: ₹100 = {(100*r).toFixed(0)} ₫ · ₹500 = {(500*r).toFixed(0)} ₫ · ₹1000 = {(1000*r).toFixed(0)} ₫
            </div>
          </div>
        )}
        {/* Quick reference */}
        <div style={{ marginTop:"1.25rem",borderTop:"1px solid var(--warm-100)",paddingTop:"1rem" }}>
          <div style={{ fontSize:"0.7rem",fontWeight:700,color:"var(--text-muted)",
            textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.75rem" }}>Quick Reference</div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem" }}>
            {[100,200,500,1000,2000,5000].map(amt=>(
              <div key={amt} style={{ background:"var(--warm-50)",borderRadius:10,
                padding:"0.6rem 0.75rem",display:"flex",justifyContent:"space-between" }}>
                <span style={{ fontSize:"0.82rem",fontWeight:600,color:"var(--text-dark)" }}>₹{amt}</span>
                <span style={{ fontSize:"0.78rem",color:"var(--blush-500)",fontWeight:600 }}>
                  {(amt*r).toFixed(0)} ₫
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── PACKING TAB ───────────────────────────────────────────────
function PackingTab({ packing, tripId, onToggle, onAdd, onDelete }) {
  const [newItem, setNewItem] = useState("");
  const [newCat, setNewCat]   = useState("General");
  const categories = [...new Set(packing?.map(p=>p.category)||[])];
  const packed = packing?.filter(p=>p.packed).length||0;
  const total  = packing?.length||0;

  return (
    <div>
      <div style={{ background:"linear-gradient(135deg,#1a3a2a,#2d6a4f)",borderRadius:16,
        padding:"1rem 1.25rem",marginBottom:"1.25rem",color:"white",
        display:"flex",justifyContent:"space-between",alignItems:"center" }}>
        <div>
          <div style={{ fontFamily:"'Italiana',serif",fontSize:"1.5rem" }}>{packed}/{total}</div>
          <div style={{ fontSize:"0.7rem",color:"rgba(255,255,255,0.6)",fontFamily:"'Nunito',sans-serif" }}>items packed</div>
        </div>
        <div style={{ width:70,height:70,position:"relative" }}>
          <svg viewBox="0 0 70 70" style={{ transform:"rotate(-90deg)" }}>
            <circle cx="35" cy="35" r="28" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="6"/>
            <circle cx="35" cy="35" r="28" fill="none" stroke="#4ade80" strokeWidth="6"
              strokeDasharray={`${total>0?(packed/total)*175.9:0} 175.9`}
              strokeLinecap="round"/>
          </svg>
          <div style={{ position:"absolute",inset:0,display:"flex",alignItems:"center",
            justifyContent:"center",fontSize:"0.78rem",fontWeight:700,color:"white" }}>
            {total>0?Math.round((packed/total)*100):0}%
          </div>
        </div>
      </div>

      {/* Add item */}
      <div style={{ display:"flex",gap:"0.5rem",marginBottom:"1rem" }}>
        <input className="form-input" value={newItem} onChange={e=>setNewItem(e.target.value)}
          onKeyDown={e=>{ if(e.key==="Enter"&&newItem.trim()){ onAdd({tripId,item:newItem.trim(),category:newCat}); setNewItem(""); }}}
          placeholder="Add item..." style={{ flex:1 }} />
        <select className="form-select" value={newCat} onChange={e=>setNewCat(e.target.value)} style={{ width:120 }}>
          {["Documents","Clothing","Toiletries","Electronics","Accessories","Money","General"].map(c=><option key={c}>{c}</option>)}
        </select>
        <button onClick={()=>{ if(newItem.trim()){ onAdd({tripId,item:newItem.trim(),category:newCat}); setNewItem(""); }}}
          className="btn btn-primary btn-sm" style={{ flexShrink:0 }}>+ Add</button>
      </div>

      {/* Group by category */}
      {categories.map(cat => (
        <div key={cat} style={{ marginBottom:"1.25rem" }}>
          <div style={{ fontSize:"0.7rem",fontWeight:700,color:"var(--text-muted)",
            textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.5rem" }}>{cat}</div>
          <div style={{ display:"flex",flexDirection:"column",gap:"0.4rem" }}>
            {packing?.filter(p=>p.category===cat).map(p=>(
              <div key={p.id} style={{ display:"flex",alignItems:"center",gap:"0.75rem",
                padding:"0.65rem 0.9rem",borderRadius:12,
                background:p.packed?"rgba(74,222,128,0.06)":"white",
                border:`1px solid ${p.packed?"rgba(74,222,128,0.2)":"var(--warm-100)"}`,
                boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
                <button onClick={()=>onToggle(p.id)}
                  style={{ width:22,height:22,borderRadius:"50%",flexShrink:0,border:"none",cursor:"pointer",
                    background:p.packed?"#4ade80":"transparent",
                    border:`2px solid ${p.packed?"#4ade80":"var(--warm-300)"}`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    color:"white",fontSize:"0.65rem" }}>
                  {p.packed?"✓":""}
                </button>
                <span style={{ flex:1,fontSize:"0.88rem",
                  color:p.packed?"var(--text-muted)":"var(--text-dark)",
                  textDecoration:p.packed?"line-through":"none" }}>{p.item}</span>
                <button onClick={()=>onDelete(p.id)}
                  style={{ background:"none",border:"none",cursor:"pointer",
                    color:"var(--text-muted)",fontSize:"0.8rem",opacity:0.5 }}>✕</button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── FLIGHTS TAB ───────────────────────────────────────────────
function FlightsTab({ flights, onUpdate }) {
  const [editId, setEditId] = useState(null);
  const [form, setForm]     = useState({});

  return (
    <div>
      <div style={{ fontSize:"0.78rem",color:"var(--text-soft)",marginBottom:"1rem",
        padding:"0.75rem",background:"rgba(196,77,138,0.06)",borderRadius:10,
        border:"1px solid rgba(196,77,138,0.15)",fontFamily:"'Nunito',sans-serif" }}>
        ✈️ Book flights and update details below. Tap any flight to edit.
      </div>
      <div style={{ display:"flex",flexDirection:"column",gap:"0.75rem" }}>
        {flights?.map(f => (
          <div key={f.id} style={{ background:"white",borderRadius:16,overflow:"hidden",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
            border:`1.5px solid ${f.booked?"rgba(74,222,128,0.3)":"var(--warm-100)"}` }}>
            <div style={{ padding:"1rem",display:"flex",alignItems:"center",gap:"0.75rem" }}>
              <div style={{ fontSize:"1.5rem" }}>✈️</div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700,fontSize:"0.9rem",color:"var(--text-dark)" }}>{f.leg}</div>
                <div style={{ fontSize:"0.72rem",color:"var(--text-muted)" }}>
                  {f.flightNumber||"Flight not booked yet"} · {f.notes}
                </div>
                {f.departureTime && <div style={{ fontSize:"0.75rem",color:"var(--text-soft)",marginTop:2 }}>
                  Dep: {f.departureTime} → Arr: {f.arrivalTime||"TBD"}
                </div>}
              </div>
              <div style={{ display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4 }}>
                <span style={{ fontSize:"0.7rem",fontWeight:700,borderRadius:20,padding:"3px 10px",
                  background:f.booked?"rgba(74,222,128,0.12)":"rgba(251,191,36,0.12)",
                  color:f.booked?"#16a34a":"#b45309" }}>
                  {f.booked?"✅ Booked":"⏳ Pending"}
                </span>
                <button onClick={()=>{ setEditId(f.id); setForm({flightNumber:f.flightNumber||"",departureTime:f.departureTime||"",arrivalTime:f.arrivalTime||"",booked:f.booked,notes:f.notes||""}); }}
                  style={{ fontSize:"0.72rem",padding:"3px 10px",borderRadius:8,
                    border:"1px solid var(--warm-200)",background:"var(--warm-50)",
                    cursor:"pointer",color:"var(--text-soft)" }}>Edit</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editId && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">✈️ Update Flight</div>
              <button className="modal-close" onClick={()=>setEditId(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Flight Number</label>
                <input className="form-input" value={form.flightNumber} onChange={e=>setForm(p=>({...p,flightNumber:e.target.value}))} placeholder="e.g. VN 123"/></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Departure</label>
                  <input className="form-input" value={form.departureTime} onChange={e=>setForm(p=>({...p,departureTime:e.target.value}))} placeholder="e.g. 10:30"/></div>
                <div className="form-group"><label className="form-label">Arrival</label>
                  <input className="form-input" value={form.arrivalTime} onChange={e=>setForm(p=>({...p,arrivalTime:e.target.value}))} placeholder="e.g. 12:45"/></div>
              </div>
              <div className="form-group"><label className="form-label">Notes</label>
                <input className="form-input" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Any notes..."/></div>
              <div className="flex items-center gap-sm" style={{ marginBottom:"1rem" }}>
                <input type="checkbox" id="booked" checked={form.booked}
                  onChange={e=>setForm(p=>({...p,booked:e.target.checked}))}/>
                <label htmlFor="booked" style={{ fontSize:"0.88rem",fontWeight:600,cursor:"pointer" }}>
                  Mark as Booked ✅
                </label>
              </div>
              <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
                <button className="btn btn-ghost" onClick={()=>setEditId(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={()=>{ onUpdate(editId,form); setEditId(null); }}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── DOCUMENTS TAB ─────────────────────────────────────────────
function DocumentsTab({ documents, tripId, onAdd, onUpdate }) {
  const [modal, setModal] = useState(false);
  const [editDoc, setEditDoc] = useState(null);
  const [form, setForm]   = useState({ tripId, title:"", content:"", type:"general" });
  const DOC_ICONS = { package:"📦", tips:"💵", emergency:"🆘", general:"📄" };

  return (
    <div>
      <button onClick={()=>{ setEditDoc(null); setForm({tripId,title:"",content:"",type:"general"}); setModal(true); }}
        style={{ width:"100%",padding:"0.85rem",background:"var(--blush-500)",border:"none",
          borderRadius:14,color:"white",fontWeight:700,fontSize:"0.9rem",cursor:"pointer",
          fontFamily:"'Nunito',sans-serif",marginBottom:"1rem" }}>
        + Add Document
      </button>
      <div style={{ display:"flex",flexDirection:"column",gap:"0.75rem" }}>
        {documents?.map(d=>(
          <div key={d.id} style={{ background:"white",borderRadius:16,padding:"1.1rem",
            boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)" }}>
            <div style={{ display:"flex",alignItems:"center",gap:"0.6rem",marginBottom:"0.6rem" }}>
              <span style={{ fontSize:"1.2rem" }}>{DOC_ICONS[d.type]||"📄"}</span>
              <span style={{ fontWeight:700,fontSize:"0.92rem",flex:1 }}>{d.title}</span>
              <button onClick={()=>{ setEditDoc(d); setForm({tripId,title:d.title,content:d.content,type:d.type}); setModal(true); }}
                style={{ fontSize:"0.72rem",padding:"3px 10px",borderRadius:8,border:"1px solid var(--warm-200)",background:"var(--warm-50)",cursor:"pointer",color:"var(--text-soft)" }}>Edit</button>
            </div>
            <div style={{ fontSize:"0.8rem",color:"var(--text-soft)",lineHeight:1.6,whiteSpace:"pre-line" }}>
              {d.content}
            </div>
          </div>
        ))}
      </div>
      {modal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editDoc?"Edit Document":"Add Document"}</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label>
                <input className="form-input" value={form.title} autoFocus onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="e.g. Hotel Details"/></div>
              <div className="form-group"><label className="form-label">Type</label>
                <select className="form-select" value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>
                  <option value="general">General</option><option value="package">Package</option>
                  <option value="emergency">Emergency</option><option value="tips">Tips</option>
                </select></div>
              <div className="form-group"><label className="form-label">Content</label>
                <textarea className="form-input" value={form.content} rows={6} style={{resize:"none"}}
                  onChange={e=>setForm(p=>({...p,content:e.target.value}))} placeholder="Notes, details, contacts..."/></div>
              <div className="flex gap-sm" style={{ justifyContent:"flex-end",marginTop:"0.75rem" }}>
                <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                <button className="btn btn-primary" disabled={!form.title}
                  onClick={()=>{ editDoc?onUpdate(editDoc.id,form):onAdd(form); setModal(false); }}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────
export default function Travel() {
  const [selectedSlug, setSelectedSlug] = useState(null);
  if (selectedSlug) return <TripDetail slug={selectedSlug} onBack={() => setSelectedSlug(null)} />;
  return <TripsHome onSelect={setSelectedSlug} />;
}
