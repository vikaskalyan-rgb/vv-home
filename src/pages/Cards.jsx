import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR = { "Content-Type": "application/json" };

// ── CHANGE YOUR PIN HERE ──────────────────────────────────────
<<<<<<< HEAD
const UNLOCK_PIN = "20042025";
=======
const UNLOCK_PIN = "11021209";
>>>>>>> 436767e0d18972228f696841c9c609adb6228112

const NETWORKS = ["Visa", "Mastercard", "RuPay", "Amex"];
const OWNERS   = ["Vikas", "Varsha"];
const TYPES    = ["Credit", "Debit"];

<<<<<<< HEAD
const EXPENSE_CATEGORIES = [
  "Food & Dining","Groceries","Shopping","Travel","Entertainment",
  "Fuel","Utilities","Healthcare","Education","Subscriptions","Other"
];

=======
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
const PRESET_BENEFITS = [
  { key:"lounge_domestic",   icon:"✈️",  label:"Domestic Airport Lounge" },
  { key:"lounge_intl",       icon:"🌍",  label:"International Lounge"    },
  { key:"railway_lounge",    icon:"🚂",  label:"Railway Lounge"          },
  { key:"zero_forex",        icon:"💱",  label:"Zero Forex Markup"       },
  { key:"cashback",          icon:"💰",  label:"Cashback"                },
  { key:"gold_rewards",      icon:"🥇",  label:"Gold Rewards"            },
  { key:"fuel_waiver",       icon:"⛽",  label:"Fuel Surcharge Waiver"   },
  { key:"golf",              icon:"⛳",  label:"Golf Access"             },
  { key:"movies",            icon:"🎬",  label:"Movie Benefits"          },
  { key:"dining",            icon:"🍽️",  label:"Dining Offers"           },
  { key:"rewards",           icon:"🎁",  label:"Reward Points"           },
  { key:"upi",               icon:"📱",  label:"UPI Enabled"             },
  { key:"unlimited_atm",     icon:"🏧",  label:"Unlimited ATM"           },
  { key:"travel",            icon:"🧳",  label:"Travel Benefits"         },
  { key:"insurance",         icon:"🛡️",  label:"Insurance Cover"         },
  { key:"priority_pass",     icon:"⭐",  label:"Priority Pass"           },
  { key:"concierge",         icon:"🎩",  label:"Concierge Service"       },
  { key:"emi_convert",       icon:"📊",  label:"EMI Convert"             },
  { key:"welcome_bonus",     icon:"🎉",  label:"Welcome Bonus"           },
];

const GRADIENTS = [
  ["#1a1a2e","#16213e","Midnight"],
  ["#c44d8a","#7b1d56","Blossom"],
  ["#1e3c72","#2a5298","Ocean"],
  ["#134e5e","#71b280","Forest"],
  ["#373b44","#4286f4","Sapphire"],
  ["#c94b4b","#4b134f","Crimson"],
  ["#2d6a4f","#1b4332","Emerald"],
  ["#7f5a83","#0d324d","Violet"],
  ["#f7971e","#ffd200","Sunrise"],
  ["#232526","#414345","Carbon"],
  ["#4facfe","#00f2fe","Aqua"],
  ["#a18cd1","#fbc2eb","Lavender"],
];

<<<<<<< HEAD
const fmt     = (n) => `₹${Number(n||0).toLocaleString("en-IN")}`;
const fmtDate = (d) => new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
const parseBenefits = (b) => { try { return JSON.parse(b||"[]"); } catch { return []; } };
const cycleLabel = (c) => { const [y,m]=c.split("-"); return new Date(y,m-1).toLocaleString("default",{month:"long",year:"numeric"}); };
const currentCycle = () => new Date().toISOString().substring(0,7);

// ── NETWORK LOGO ──────────────────────────────────────────────
function NetworkLogo({ network, tc }) {
  if (network==="Visa") return <span style={{fontStyle:"italic",fontWeight:900,fontSize:"1.3rem",letterSpacing:"-1px",color:tc,fontFamily:"serif"}}>VISA</span>;
  if (network==="Mastercard") return <div style={{display:"flex",alignItems:"center"}}><div style={{width:22,height:22,borderRadius:"50%",background:"#EB001B",opacity:0.9}}/><div style={{width:22,height:22,borderRadius:"50%",background:"#F79E1B",opacity:0.9,marginLeft:-8}}/></div>;
  if (network==="RuPay") return <span style={{fontWeight:900,fontSize:"0.8rem",color:tc,background:"rgba(255,255,255,0.18)",padding:"3px 8px",borderRadius:4}}>RuPay</span>;
  if (network==="Amex") return <span style={{fontWeight:900,fontSize:"0.8rem",color:"#2557D6",background:"white",padding:"3px 8px",borderRadius:4}}>AMEX</span>;
  return null;
}
=======
const fmt = (n) => n ? `₹${Number(n).toLocaleString("en-IN")}` : "";
const parseBenefits = (b) => { try { return JSON.parse(b || "[]"); } catch { return []; } };

// ── NETWORK LOGO ──────────────────────────────────────────────
function NetworkLogo({ network, tc }) {
  if (network === "Visa") return (
    <span style={{ fontStyle:"italic", fontWeight:900, fontSize:"1.3rem", letterSpacing:"-1px", color:tc, fontFamily:"serif" }}>VISA</span>
  );
  if (network === "Mastercard") return (
    <div style={{ display:"flex", alignItems:"center" }}>
      <div style={{ width:22,height:22,borderRadius:"50%",background:"#EB001B",opacity:0.9 }}/>
      <div style={{ width:22,height:22,borderRadius:"50%",background:"#F79E1B",opacity:0.9,marginLeft:-8 }}/>
    </div>
  );
  if (network === "RuPay") return (
    <span style={{ fontWeight:900,fontSize:"0.8rem",color:tc,background:"rgba(255,255,255,0.18)",padding:"3px 8px",borderRadius:4,fontFamily:"'Nunito',sans-serif" }}>RuPay</span>
  );
  if (network === "Amex") return (
    <span style={{ fontWeight:900,fontSize:"0.8rem",color:"#2557D6",background:"white",padding:"3px 8px",borderRadius:4 }}>AMEX</span>
  );
  return null;
}

// ── CARD VISUAL ───────────────────────────────────────────────
function CardVisual({ card, revealed, onRevealClick, isSelected, onClick }) {
  const [g1, g2] = GRADIENTS[Number(card.gradient) % GRADIENTS.length] || GRADIENTS[0];
  const tc  = card.textColor === "dark" ? "#1a1a1a" : "#ffffff";
  const tcs = card.textColor === "dark" ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.6)";
>>>>>>> 436767e0d18972228f696841c9c609adb6228112

// ── CARD VISUAL ───────────────────────────────────────────────
function CardVisual({ card, revealed, onRevealClick, isSelected, onClick, compact }) {
  const [g1,g2] = GRADIENTS[Number(card.gradient)%GRADIENTS.length]||GRADIENTS[0];
  const tc  = card.textColor==="dark" ? "#1a1a1a" : "#ffffff";
  const tcs = card.textColor==="dark" ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.6)";
  const maskedNum = () => {
    const num = card.cardNumberMasked||"";
    if (!num) return "•••• •••• •••• ••••";
    if (revealed) return num.replace(/(.{4})/g,"$1 ").trim();
    return `•••• •••• •••• ${num.slice(-4)}`;
  };
  return (
    <div onClick={onClick} style={{
<<<<<<< HEAD
      background:`linear-gradient(135deg,${g1},${g2})`,
      borderRadius:20, padding: compact?"1rem 1.25rem":"1.4rem 1.5rem",
      position:"relative", overflow:"hidden", cursor: onClick?"pointer":"default",
      transform: isSelected?"scale(1.02) translateY(-3px)":"scale(1)",
      transition:"all 0.35s cubic-bezier(0.34,1.56,0.64,1)",
      boxShadow: isSelected?`0 20px 50px ${g1}88,0 8px 20px rgba(0,0,0,0.28)`:"0 6px 24px rgba(0,0,0,0.18)",
      border: isSelected?"1.5px solid rgba(255,255,255,0.25)":"1.5px solid transparent",
      minHeight: compact?120:178, userSelect:"none",
    }}>
      <div style={{position:"absolute",top:-35,right:-35,width:140,height:140,borderRadius:"50%",background:"rgba(255,255,255,0.05)",pointerEvents:"none"}}/>
      <div style={{position:"absolute",bottom:-55,left:-15,width:180,height:180,borderRadius:"50%",background:"rgba(255,255,255,0.04)",pointerEvents:"none"}}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom: compact?"0.6rem":"1rem"}}>
        <div>
          <div style={{fontSize:"0.6rem",color:tcs,fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:2}}>{card.owner} · {card.type} Card</div>
          <div style={{fontSize: compact?"0.88rem":"1rem",fontWeight:700,color:tc,fontFamily:"'Nunito',sans-serif",lineHeight:1.2}}>{card.name||"Card Name"}</div>
          {!compact && <div style={{fontSize:"0.7rem",color:tcs,fontFamily:"'Nunito',sans-serif",marginTop:1}}>{card.bank}</div>}
        </div>
        <NetworkLogo network={card.network} tc={tc}/>
      </div>
      {!compact && (
        <>
          <div style={{display:"flex",alignItems:"center",gap:"0.6rem",marginBottom:"0.85rem"}}>
            <div style={{width:38,height:28,borderRadius:5,background:"linear-gradient(135deg,#d4a843,#f0c857)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
              <div style={{width:26,height:18,borderRadius:3,border:"1px solid rgba(0,0,0,0.12)",display:"grid",gridTemplateColumns:"1fr 1fr",gap:1,padding:2}}>
                {[0,1,2,3].map(i=><div key={i} style={{background:"rgba(0,0,0,0.08)",borderRadius:1}}/>)}
              </div>
            </div>
            {card.cardNumberMasked && (
              <button onClick={e=>{e.stopPropagation();onRevealClick&&onRevealClick();}}
                style={{background:"rgba(255,255,255,0.14)",border:"none",borderRadius:7,padding:"4px 10px",cursor:"pointer",fontSize:"0.65rem",color:tc,fontFamily:"'Nunito',sans-serif",fontWeight:600}}>
                {revealed?"🔓 Hide":"🔐 Reveal"}
              </button>
            )}
=======
      background: `linear-gradient(135deg, ${g1}, ${g2})`,
      borderRadius: 22, padding: "1.4rem 1.5rem",
      position: "relative", overflow: "hidden", cursor: "pointer",
      transform: isSelected ? "scale(1.02) translateY(-3px)" : "scale(1)",
      transition: "all 0.35s cubic-bezier(0.34,1.56,0.64,1)",
      boxShadow: isSelected
        ? `0 20px 50px ${g1}88, 0 8px 20px rgba(0,0,0,0.28)`
        : "0 6px 24px rgba(0,0,0,0.18)",
      border: isSelected ? "1.5px solid rgba(255,255,255,0.25)" : "1.5px solid transparent",
      minHeight: 178, userSelect: "none",
    }}>
      {/* Decorative circles */}
      <div style={{ position:"absolute",top:-35,right:-35,width:140,height:140,borderRadius:"50%",background:"rgba(255,255,255,0.05)",pointerEvents:"none" }}/>
      <div style={{ position:"absolute",bottom:-55,left:-15,width:180,height:180,borderRadius:"50%",background:"rgba(255,255,255,0.04)",pointerEvents:"none" }}/>

      {/* Top */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"1rem" }}>
        <div>
          <div style={{ fontSize:"0.6rem",color:tcs,fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:3 }}>
            {card.owner} · {card.type} Card
          </div>
          <div style={{ fontSize:"1rem",fontWeight:700,color:tc,fontFamily:"'Nunito',sans-serif",lineHeight:1.2 }}>
            {card.name || "Card Name"}
          </div>
          <div style={{ fontSize:"0.7rem",color:tcs,fontFamily:"'Nunito',sans-serif",marginTop:1 }}>
            {card.bank}
          </div>
        </div>
        <NetworkLogo network={card.network} tc={tc} />
      </div>

      {/* Chip + reveal */}
      <div style={{ display:"flex",alignItems:"center",gap:"0.6rem",marginBottom:"0.85rem" }}>
        <div style={{ width:38,height:28,borderRadius:5,background:"linear-gradient(135deg,#d4a843,#f0c857)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
          <div style={{ width:26,height:18,borderRadius:3,border:"1px solid rgba(0,0,0,0.12)",display:"grid",gridTemplateColumns:"1fr 1fr",gap:1,padding:2 }}>
            {[0,1,2,3].map(i=><div key={i} style={{ background:"rgba(0,0,0,0.08)",borderRadius:1 }}/>)}
          </div>
        </div>
        {card.cardNumberMasked && (
          <button onClick={e=>{e.stopPropagation();onRevealClick&&onRevealClick();}}
            style={{ background:"rgba(255,255,255,0.14)",border:"none",borderRadius:7,padding:"4px 10px",cursor:"pointer",fontSize:"0.65rem",color:tc,fontFamily:"'Nunito',sans-serif",fontWeight:600 }}>
            {revealed ? "🔓 Hide" : "🔐 Reveal"}
          </button>
        )}
      </div>

      {/* Card number */}
      <div style={{ fontFamily:"'Courier New',monospace",fontSize:"0.95rem",color:tc,letterSpacing:"0.15em",marginBottom:"0.65rem",fontWeight:600 }}>
        {maskedNum()}
      </div>

      {/* Bottom */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-end" }}>
        <div style={{ display:"flex",gap:"1.25rem" }}>
          {card.validFrom && (
            <div>
              <div style={{ fontSize:"0.52rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em" }}>From</div>
              <div style={{ fontSize:"0.8rem",color:tc,fontFamily:"'Courier New',monospace" }}>{revealed?card.validFrom:"••/••"}</div>
            </div>
          )}
          {card.validThru && (
            <div>
              <div style={{ fontSize:"0.52rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em" }}>Thru</div>
              <div style={{ fontSize:"0.8rem",color:tc,fontFamily:"'Courier New',monospace" }}>{revealed?card.validThru:"••/••"}</div>
            </div>
          )}
        </div>
        {card.cardLimit && (
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:"0.52rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em" }}>Limit</div>
            <div style={{ fontSize:"0.8rem",color:tc,fontFamily:"'Nunito',sans-serif",fontWeight:600 }}>{fmt(card.cardLimit)}</div>
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
          </div>
          <div style={{fontFamily:"'Courier New',monospace",fontSize:"0.95rem",color:tc,letterSpacing:"0.15em",marginBottom:"0.65rem",fontWeight:600}}>
            {maskedNum()}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
            <div style={{display:"flex",gap:"1.25rem"}}>
              {card.validFrom && <div><div style={{fontSize:"0.52rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em"}}>From</div><div style={{fontSize:"0.8rem",color:tc,fontFamily:"'Courier New',monospace"}}>{revealed?card.validFrom:"••/••"}</div></div>}
              {card.validThru && <div><div style={{fontSize:"0.52rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em"}}>Thru</div><div style={{fontSize:"0.8rem",color:tc,fontFamily:"'Courier New',monospace"}}>{revealed?card.validThru:"••/••"}</div></div>}
            </div>
            {card.cardLimit && <div style={{textAlign:"right"}}><div style={{fontSize:"0.52rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em"}}>Limit</div><div style={{fontSize:"0.8rem",color:tc,fontFamily:"'Nunito',sans-serif",fontWeight:600}}>{fmt(card.cardLimit)}</div></div>}
          </div>
        </>
      )}
      {compact && card.cardLimit && (
        <div style={{fontSize:"0.78rem",color:tcs,fontFamily:"'Nunito',sans-serif",marginTop:4}}>Limit: {fmt(card.cardLimit)}</div>
      )}
    </div>
  );
}

// ── PIN MODAL ─────────────────────────────────────────────────
<<<<<<< HEAD
function PinModal({ title="Enter PIN", subtitle="Enter your 8-digit PIN to continue", onSuccess, onClose }) {
  const [pin,setPin]=useState(""); const [error,setError]=useState(false); const [shake,setShake]=useState(false);
  const handleDigit = (d) => {
    if (pin.length>=8) return;
    const np=pin+d; setPin(np); setError(false);
    if (np.length===8) setTimeout(()=>{ if(np===UNLOCK_PIN){onSuccess();}else{setError(true);setShake(true);setTimeout(()=>{setShake(false);setPin("");},600);}},100);
  };
  return (
    <div className="modal-overlay">
      <div className="modal" style={{maxWidth:320}}>
        <div className="modal-header"><div className="modal-title">🔐 {title}</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body" style={{textAlign:"center"}}>
          <p style={{fontSize:"0.85rem",color:"var(--text-soft)",marginBottom:"1.5rem"}}>{subtitle}</p>
          <div style={{display:"flex",gap:"0.6rem",justifyContent:"center",marginBottom:"1.5rem",animation:shake?"shake 0.5s ease":"none"}}>
            {Array(8).fill(null).map((_,i)=><div key={i} style={{width:11,height:11,borderRadius:"50%",background:i<pin.length?"var(--blush-500)":"var(--warm-200)",transition:"all 0.15s",transform:i<pin.length?"scale(1.2)":"scale(1)"}}/>)}
          </div>
          {error && <div style={{color:"var(--blush-500)",fontSize:"0.82rem",marginBottom:"1rem"}}>Wrong PIN. Try again.</div>}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem",maxWidth:210,margin:"0 auto"}}>
            {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((d,i)=>(
              <button key={i} onClick={()=>d==="⌫"?setPin(p=>p.slice(0,-1)):d!==""&&handleDigit(String(d))}
                style={{height:52,borderRadius:14,border:"none",fontSize:"1.2rem",fontWeight:600,background:d==="⌫"?"var(--warm-100)":"var(--warm-50)",color:"var(--text-dark)",cursor:d===""?"default":"pointer",opacity:d===""?0:1}}>
=======
function PinModal({ onSuccess, onClose, title="Enter PIN", subtitle="Enter your 8-digit PIN to continue" }) {
  const [pin, setPin]     = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const handleDigit = (d) => {
    if (pin.length >= 8) return;
    const np = pin + d;
    setPin(np); setError(false);
    if (np.length === 8) {
      setTimeout(() => {
        if (np === UNLOCK_PIN) { onSuccess(); }
        else { setError(true); setShake(true); setTimeout(()=>{setShake(false);setPin("");},600); }
      }, 100);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth:320 }}>
        <div className="modal-header">
          <div className="modal-title">🔐 {title}</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign:"center" }}>
          <p style={{ fontSize:"0.85rem",color:"var(--text-soft)",marginBottom:"1.5rem" }}>
            {subtitle}
          </p>
          <div style={{ display:"flex",gap:"0.6rem",justifyContent:"center",marginBottom:"1.5rem",
            animation: shake?"shake 0.5s ease":"none" }}>
            {Array(8).fill(null).map((_,i)=>(
              <div key={i} style={{ width:11,height:11,borderRadius:"50%",
                background:i<pin.length?"var(--blush-500)":"var(--warm-200)",
                transition:"all 0.15s", transform:i<pin.length?"scale(1.2)":"scale(1)" }}/>
            ))}
          </div>
          {error && <div style={{ color:"var(--blush-500)",fontSize:"0.82rem",marginBottom:"1rem" }}>Wrong PIN. Try again.</div>}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem",maxWidth:210,margin:"0 auto" }}>
            {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((d,i)=>(
              <button key={i} onClick={()=>d==="⌫"?setPin(p=>p.slice(0,-1)):d!==""&&handleDigit(String(d))}
                style={{ height:52,borderRadius:14,border:"none",fontSize:"1.2rem",fontWeight:600,
                  background:d==="⌫"?"var(--warm-100)":"var(--warm-50)",
                  color:"var(--text-dark)",cursor:d===""?"default":"pointer",
                  fontFamily:"'Nunito',sans-serif",opacity:d===""?0:1 }}>
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}`}</style>
    </div>
  );
}

<<<<<<< HEAD
// ── CARD MODAL (Add/Edit) ─────────────────────────────────────
function CardModal({ editCard, onSave, onClose }) {
  const [step,setStep]=useState(1);
  const [form,setForm]=useState(editCard?{...editCard,gradient:String(editCard.gradient||"0"),benefits:editCard.benefits||"[]"}:{owner:"Vikas",type:"Credit",name:"",bank:"",network:"Visa",cardNumberMasked:"",validFrom:"",validThru:"",cardLimit:"",fee:"Lifetime Free",gradient:"0",textColor:"white",benefits:"[]",notes:""});
  const [customInput,setCustomInput]=useState("");
  const [customBenefits,setCustomBenefits]=useState([]);
  const allBenefits=[...PRESET_BENEFITS,...customBenefits];
  const selected=parseBenefits(form.benefits);
  const toggleBenefit=(key)=>{ const next=selected.includes(key)?selected.filter(b=>b!==key):[...selected,key]; setForm(p=>({...p,benefits:JSON.stringify(next)})); };
  const addCustom=()=>{ if(!customInput.trim())return; const key="custom_"+Date.now(); setCustomBenefits(p=>[...p,{key,icon:"⭐",label:customInput.trim()}]); setForm(p=>({...p,benefits:JSON.stringify([...selected,key])})); setCustomInput(""); };
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header"><div className="modal-title">{editCard?"Edit Card":["Card Details","Benefits","Review"][step-1]}</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div style={{display:"flex",gap:"0.4rem",justifyContent:"center",marginBottom:"1.25rem"}}>
            {[1,2,3].map(s=><div key={s} style={{height:5,borderRadius:3,transition:"all 0.3s",width:s===step?28:8,background:s<=step?"var(--blush-500)":"var(--warm-200)"}}/>)}
          </div>
          {step===1 && (<>
            <div style={{marginBottom:"1.25rem",transform:"scale(0.88)",transformOrigin:"top center"}}><CardVisual card={form} revealed={false} isSelected={true}/></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Owner</label><select className="form-select" value={form.owner} onChange={e=>setForm(p=>({...p,owner:e.target.value}))}>{OWNERS.map(o=><option key={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
            </div>
            <div className="form-group"><label className="form-label">Card Name</label><input className="form-input" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="e.g. HDFC Regalia" autoFocus/></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Bank</label><input className="form-input" value={form.bank} onChange={e=>setForm(p=>({...p,bank:e.target.value}))} placeholder="e.g. HDFC Bank"/></div>
              <div className="form-group"><label className="form-label">Network</label><select className="form-select" value={form.network} onChange={e=>setForm(p=>({...p,network:e.target.value}))}>{NETWORKS.map(n=><option key={n}>{n}</option>)}</select></div>
            </div>
            <div className="form-group"><label className="form-label">Card Number <span style={{color:"var(--text-muted)",fontWeight:400}}>(no CVV stored)</span></label><input className="form-input" value={form.cardNumberMasked} onChange={e=>setForm(p=>({...p,cardNumberMasked:e.target.value.replace(/\D/g,"").slice(0,16)}))} placeholder="16-digit number" inputMode="numeric"/><div style={{fontSize:"0.7rem",color:"var(--text-muted)",marginTop:3}}>Last 4 digits shown · PIN required to reveal</div></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Valid From</label><input className="form-input" value={form.validFrom} onChange={e=>setForm(p=>({...p,validFrom:e.target.value}))} placeholder="MM/YY" maxLength={5}/></div>
              <div className="form-group"><label className="form-label">Valid Thru</label><input className="form-input" value={form.validThru} onChange={e=>setForm(p=>({...p,validThru:e.target.value}))} placeholder="MM/YY" maxLength={5}/></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Limit (₹)</label><input type="number" className="form-input" value={form.cardLimit} onChange={e=>setForm(p=>({...p,cardLimit:e.target.value}))} placeholder="e.g. 100000"/></div>
              <div className="form-group"><label className="form-label">Annual Fee</label><input className="form-input" value={form.fee} onChange={e=>setForm(p=>({...p,fee:e.target.value}))} placeholder="Lifetime Free"/></div>
            </div>
            <div className="form-group"><label className="form-label">Card Color</label><div style={{display:"flex",gap:"0.5rem",flexWrap:"wrap"}}>{GRADIENTS.map(([g1,g2,name],i)=><button key={i} title={name} onClick={()=>setForm(p=>({...p,gradient:String(i)}))} style={{width:34,height:34,borderRadius:10,background:`linear-gradient(135deg,${g1},${g2})`,border:String(form.gradient)===String(i)?"3px solid var(--blush-500)":"3px solid transparent",cursor:"pointer",transition:"all 0.15s",boxShadow:String(form.gradient)===String(i)?"0 3px 10px rgba(0,0,0,0.25)":"none"}}/>)}</div></div>
            <div className="form-group"><label className="form-label">Text Color</label><div className="flex gap-sm">{[["white","⬜ Light"],["dark","⬛ Dark"]].map(([tc,label])=><button key={tc} className={`chip ${form.textColor===tc?"selected":""}`} onClick={()=>setForm(p=>({...p,textColor:tc}))}>{label}</button>)}</div></div>
          </>)}
          {step===2 && (<>
            <div style={{fontSize:"0.85rem",color:"var(--text-soft)",marginBottom:"1rem"}}>Select all benefits this card offers:</div>
            <div style={{display:"flex",flexDirection:"column",gap:"0.5rem",marginBottom:"1rem"}}>
              {allBenefits.map(b=>{ const isSel=selected.includes(b.key); return (
                <button key={b.key} onClick={()=>toggleBenefit(b.key)} style={{display:"flex",alignItems:"center",gap:"0.75rem",padding:"0.7rem 1rem",borderRadius:12,background:isSel?"var(--blush-50)":"var(--warm-50)",border:`1.5px solid ${isSel?"var(--blush-300)":"var(--warm-200)"}`,cursor:"pointer",textAlign:"left",transition:"all 0.15s",width:"100%"}}>
                  <span style={{fontSize:"1.1rem"}}>{b.icon}</span>
                  <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:600,fontSize:"0.88rem",flex:1,color:isSel?"var(--blush-500)":"var(--text-dark)"}}>{b.label}</span>
                  <div style={{width:20,height:20,borderRadius:"50%",background:isSel?"var(--blush-500)":"transparent",border:`2px solid ${isSel?"var(--blush-500)":"var(--warm-300)"}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    {isSel&&<div style={{width:8,height:8,borderRadius:"50%",background:"white"}}/>}
                  </div>
                </button>
              );})}
            </div>
            <div style={{borderTop:"1px solid var(--warm-100)",paddingTop:"1rem",marginBottom:"1rem"}}>
              <label className="form-label">Add Custom Benefit</label>
              <div className="flex gap-sm"><input className="form-input" value={customInput} onChange={e=>setCustomInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addCustom()} placeholder="e.g. Airport Transfer" style={{flex:1}}/><button className="btn btn-ghost btn-sm" onClick={addCustom}>+ Add</button></div>
            </div>
            <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Important notes..." rows={3} style={{resize:"none"}}/></div>
          </>)}
          {step===3 && (<>
            <div style={{marginBottom:"1.25rem",transform:"scale(0.88)",transformOrigin:"top center"}}><CardVisual card={form} revealed={false} isSelected={true}/></div>
            {selected.length>0&&<div style={{marginBottom:"1rem"}}><div style={{fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"0.6rem"}}>Benefits</div><div style={{display:"flex",flexWrap:"wrap",gap:"0.4rem"}}>{selected.map(b=>{const ben=PRESET_BENEFITS.find(x=>x.key===b)||{icon:"⭐",label:b};return<span key={b} style={{fontSize:"0.78rem",background:"var(--blush-50)",color:"var(--blush-500)",borderRadius:20,padding:"4px 10px",border:"1px solid var(--blush-100)"}}>{ben.icon} {ben.label}</span>;})}</div></div>}
            {form.notes&&<div style={{padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.5}}>📝 {form.notes}</div>}
          </>)}
          <div className="flex gap-sm" style={{justifyContent:"space-between",marginTop:"1.25rem"}}>
            {step>1?<button className="btn btn-ghost" onClick={()=>setStep(s=>s-1)}>← Back</button>:<button className="btn btn-ghost" onClick={onClose}>Cancel</button>}
            {step<3?<button className="btn btn-primary" onClick={()=>setStep(s=>s+1)} disabled={step===1&&!form.name}>Next →</button>:<button className="btn btn-primary" onClick={()=>onSave(form)}>💳 {editCard?"Update":"Save Card"}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── TRANSACTION MODAL ─────────────────────────────────────────
function TxnModal({ cards, editTxn, onSave, onClose }) {
  const creditCards = cards.filter(c=>c.type==="Credit");
  const [form,setForm]=useState(editTxn?{...editTxn,cardId:String(editTxn.cardId)}:{
    cardId: creditCards[0]?.id||"", owner:"Vikas", description:"",
    amount:"", category:"Food & Dining", date:new Date().toISOString().split("T")[0]
  });
  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header"><div className="modal-title">{editTxn?"Edit Transaction":"Add Transaction"}</div><button className="modal-close" onClick={onClose}>✕</button></div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Card</label>
            <select className="form-select" value={form.cardId} onChange={e=>{
              const card=cards.find(c=>String(c.id)===e.target.value);
              setForm(p=>({...p,cardId:e.target.value,owner:card?.owner||"Vikas"}));
            }}>
              {creditCards.map(c=><option key={c.id} value={c.id}>{c.owner} — {c.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="e.g. Amazon order" autoFocus/></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Amount (₹)</label><input type="number" className="form-input" value={form.amount} onChange={e=>setForm(p=>({...p,amount:e.target.value}))} placeholder="0"/></div>
            <div className="form-group"><label className="form-label">Date</label><input type="date" className="form-input" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/></div>
          </div>
          <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>{EXPENSE_CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
          <div className="flex gap-sm" style={{justifyContent:"flex-end",marginTop:"1rem"}}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={()=>onSave(form)} disabled={!form.description||!form.amount||!form.cardId}>Save</button>
=======
// ── ADD/EDIT MODAL ────────────────────────────────────────────
function CardModal({ editCard, onSave, onClose }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(editCard ? {
    ...editCard, gradient: String(editCard.gradient || "0"),
    benefits: editCard.benefits || "[]"
  } : {
    owner:"Vikas", type:"Credit", name:"", bank:"", network:"Visa",
    cardNumberMasked:"", validFrom:"", validThru:"",
    cardLimit:"", fee:"Lifetime Free", gradient:"0", textColor:"white",
    benefits:"[]", notes:""
  });
  const [customInput, setCustomInput] = useState("");
  const [customBenefits, setCustomBenefits] = useState([]);

  const allBenefits = [...PRESET_BENEFITS, ...customBenefits];
  const selected = parseBenefits(form.benefits);

  const toggleBenefit = (key) => {
    const next = selected.includes(key) ? selected.filter(b=>b!==key) : [...selected, key];
    setForm(p=>({...p, benefits: JSON.stringify(next)}));
  };

  const addCustom = () => {
    if (!customInput.trim()) return;
    const key = "custom_" + customInput.toLowerCase().replace(/\s+/g,"_") + "_" + Date.now();
    setCustomBenefits(prev => [...prev, { key, icon:"⭐", label:customInput.trim() }]);
    const next = [...selected, key];
    setForm(p=>({...p, benefits: JSON.stringify(next)}));
    setCustomInput("");
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            {editCard ? "Edit Card" : ["Card Details","Benefits","Review"][step-1]}
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {/* Step indicator */}
          <div style={{ display:"flex",gap:"0.4rem",justifyContent:"center",marginBottom:"1.25rem" }}>
            {[1,2,3].map(s=>(
              <div key={s} style={{ height:5,borderRadius:3,transition:"all 0.3s",
                width:s===step?28:8,
                background:s<=step?"var(--blush-500)":"var(--warm-200)" }}/>
            ))}
          </div>

          {/* ── STEP 1 ── */}
          {step===1 && (
            <>
              <div style={{ marginBottom:"1.25rem",transform:"scale(0.88)",transformOrigin:"top center" }}>
                <CardVisual card={form} revealed={false} isSelected={true} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Owner</label>
                  <select className="form-select" value={form.owner} onChange={e=>setForm(p=>({...p,owner:e.target.value}))}>
                    {OWNERS.map(o=><option key={o}>{o}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>
                    {TYPES.map(t=><option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Card Name</label>
                <input className="form-input" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="e.g. HDFC Regalia" autoFocus />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Bank</label>
                  <input className="form-input" value={form.bank} onChange={e=>setForm(p=>({...p,bank:e.target.value}))} placeholder="e.g. HDFC Bank" />
                </div>
                <div className="form-group">
                  <label className="form-label">Network</label>
                  <select className="form-select" value={form.network} onChange={e=>setForm(p=>({...p,network:e.target.value}))}>
                    {NETWORKS.map(n=><option key={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Card Number <span style={{ color:"var(--text-muted)",fontWeight:400 }}>(no CVV stored)</span></label>
                <input className="form-input" value={form.cardNumberMasked}
                  onChange={e=>setForm(p=>({...p,cardNumberMasked:e.target.value.replace(/\D/g,"").slice(0,16)}))}
                  placeholder="16-digit number" inputMode="numeric" />
                <div style={{ fontSize:"0.7rem",color:"var(--text-muted)",marginTop:3 }}>Last 4 digits shown by default · PIN required to reveal full number</div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Valid From</label>
                  <input className="form-input" value={form.validFrom} onChange={e=>setForm(p=>({...p,validFrom:e.target.value}))} placeholder="MM/YY" maxLength={5} />
                </div>
                <div className="form-group">
                  <label className="form-label">Valid Thru</label>
                  <input className="form-input" value={form.validThru} onChange={e=>setForm(p=>({...p,validThru:e.target.value}))} placeholder="MM/YY" maxLength={5} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Limit (₹)</label>
                  <input type="number" className="form-input" value={form.cardLimit} onChange={e=>setForm(p=>({...p,cardLimit:e.target.value}))} placeholder="e.g. 100000" />
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Fee</label>
                  <input className="form-input" value={form.fee} onChange={e=>setForm(p=>({...p,fee:e.target.value}))} placeholder="Lifetime Free" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Card Color</label>
                <div style={{ display:"flex",gap:"0.5rem",flexWrap:"wrap" }}>
                  {GRADIENTS.map(([g1,g2,name],i)=>(
                    <button key={i} title={name} onClick={()=>setForm(p=>({...p,gradient:String(i)}))}
                      style={{ width:34,height:34,borderRadius:10,background:`linear-gradient(135deg,${g1},${g2})`,
                        border:String(form.gradient)===String(i)?"3px solid var(--blush-500)":"3px solid transparent",
                        cursor:"pointer",transition:"all 0.15s",
                        boxShadow:String(form.gradient)===String(i)?"0 3px 10px rgba(0,0,0,0.25)":"none" }}/>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Text Color on Card</label>
                <div className="flex gap-sm">
                  {[["white","⬜ Light"],["dark","⬛ Dark"]].map(([tc,label])=>(
                    <button key={tc} className={`chip ${form.textColor===tc?"selected":""}`}
                      onClick={()=>setForm(p=>({...p,textColor:tc}))}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── STEP 2: Benefits ── */}
          {step===2 && (
            <>
              <div style={{ fontSize:"0.85rem",color:"var(--text-soft)",marginBottom:"1rem" }}>
                Select all benefits this card offers:
              </div>
              <div style={{ display:"flex",flexDirection:"column",gap:"0.5rem",marginBottom:"1rem" }}>
                {allBenefits.map(b => {
                  const isSel = selected.includes(b.key);
                  return (
                    <button key={b.key} onClick={()=>toggleBenefit(b.key)}
                      style={{ display:"flex",alignItems:"center",gap:"0.75rem",padding:"0.7rem 1rem",borderRadius:12,
                        background:isSel?"var(--blush-50)":"var(--warm-50)",
                        border:`1.5px solid ${isSel?"var(--blush-300)":"var(--warm-200)"}`,
                        cursor:"pointer",textAlign:"left",transition:"all 0.15s",width:"100%" }}>
                      <span style={{ fontSize:"1.1rem" }}>{b.icon}</span>
                      <span style={{ fontFamily:"'Nunito',sans-serif",fontWeight:600,fontSize:"0.88rem",flex:1,
                        color:isSel?"var(--blush-500)":"var(--text-dark)" }}>{b.label}</span>
                      <div style={{ width:20,height:20,borderRadius:"50%",
                        background:isSel?"var(--blush-500)":"transparent",
                        border:`2px solid ${isSel?"var(--blush-500)":"var(--warm-300)"}`,
                        display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                        {isSel && <div style={{ width:8,height:8,borderRadius:"50%",background:"white" }}/>}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div style={{ borderTop:"1px solid var(--warm-100)",paddingTop:"1rem",marginBottom:"1rem" }}>
                <label className="form-label">Add Custom Benefit</label>
                <div className="flex gap-sm">
                  <input className="form-input" value={customInput}
                    onChange={e=>setCustomInput(e.target.value)}
                    onKeyDown={e=>e.key==="Enter"&&addCustom()}
                    placeholder="e.g. Airport Transfer" style={{ flex:1 }} />
                  <button className="btn btn-ghost btn-sm" onClick={addCustom}>+ Add</button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={form.notes}
                  onChange={e=>setForm(p=>({...p,notes:e.target.value}))}
                  placeholder="Important notes about this card..." rows={3} style={{ resize:"none" }}/>
              </div>
            </>
          )}

          {/* ── STEP 3: Review ── */}
          {step===3 && (
            <>
              <div style={{ marginBottom:"1.25rem",transform:"scale(0.88)",transformOrigin:"top center" }}>
                <CardVisual card={form} revealed={false} isSelected={true} />
              </div>
              {selected.length > 0 && (
                <div style={{ marginBottom:"1rem" }}>
                  <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"0.6rem" }}>Benefits</div>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:"0.4rem" }}>
                    {selected.map(b => {
                      const ben = allBenefits.find(x=>x.key===b)||{icon:"⭐",label:b};
                      return (
                        <span key={b} style={{ fontSize:"0.78rem",background:"var(--blush-50)",color:"var(--blush-500)",borderRadius:20,padding:"4px 10px",border:"1px solid var(--blush-100)" }}>
                          {ben.icon} {ben.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
              {form.notes && (
                <div style={{ padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.5 }}>
                  📝 {form.notes}
                </div>
              )}
            </>
          )}

          {/* Navigation */}
          <div className="flex gap-sm" style={{ justifyContent:"space-between",marginTop:"1.25rem" }}>
            {step>1 ? (
              <button className="btn btn-ghost" onClick={()=>setStep(s=>s-1)}>← Back</button>
            ) : (
              <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            )}
            {step<3 ? (
              <button className="btn btn-primary" onClick={()=>setStep(s=>s+1)} disabled={step===1&&!form.name}>
                Next →
              </button>
            ) : (
              <button className="btn btn-primary" onClick={()=>onSave(form)}>
                💳 {editCard?"Update Card":"Save Card"}
              </button>
            )}
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
          </div>
        </div>
      </div>
    </div>
  );
}
<<<<<<< HEAD
=======

// ── BENEFIT PILL ──────────────────────────────────────────────
function BenefitPill({ benefitKey }) {
  const b = PRESET_BENEFITS.find(x=>x.key===benefitKey) || { icon:"⭐", label:benefitKey.replace("custom_","").replace(/_/g," ") };
  return (
    <span style={{ display:"inline-flex",alignItems:"center",gap:4,fontSize:"0.75rem",
      background:"rgba(196,77,138,0.08)",color:"var(--blush-500)",
      borderRadius:20,padding:"4px 10px",border:"1px solid rgba(196,77,138,0.15)",
      fontFamily:"'Nunito',sans-serif",fontWeight:600,whiteSpace:"nowrap" }}>
      {b.icon} {b.label}
    </span>
  );
}

// ── CARD SECTION ──────────────────────────────────────────────
function CardSection({ title, icon, cards, revealed, onReveal, onSelect, selected, onEdit, onDelete }) {
  if (cards.length === 0) return null;
  return (
    <div style={{ marginBottom:"2rem" }}>
      <div style={{ display:"flex",alignItems:"center",gap:"0.5rem",marginBottom:"1rem",
        paddingBottom:"0.5rem",borderBottom:"1.5px solid var(--warm-100)" }}>
        <span style={{ fontSize:"1.1rem" }}>{icon}</span>
        <span style={{ fontFamily:"'Bodoni Moda',serif",fontSize:"1.1rem",color:"var(--text-dark)",fontWeight:400 }}>{title}</span>
        <span style={{ marginLeft:"auto",fontSize:"0.72rem",color:"var(--text-muted)",
          background:"var(--warm-100)",borderRadius:20,padding:"2px 10px",fontFamily:"'Nunito',sans-serif" }}>
          {cards.length} card{cards.length!==1?"s":""}
        </span>
      </div>
      <div style={{ display:"flex",flexDirection:"column",gap:"1rem" }}>
        {cards.map(card => {
          const benefits = parseBenefits(card.benefits);
          const isOpen = selected === card.id;
          return (
            <div key={card.id} style={{ borderRadius:22,overflow:"hidden",
              boxShadow: isOpen ? "0 8px 32px rgba(0,0,0,0.12)" : "0 2px 12px rgba(0,0,0,0.06)",
              transition:"box-shadow 0.3s" }}>
              <CardVisual
                card={card}
                revealed={!!revealed[card.id]}
                isSelected={isOpen}
                onRevealClick={()=>onReveal(card.id)}
                onClick={()=>onSelect(isOpen ? null : card.id)}
              />

              {/* Benefits always visible below card */}
              {benefits.length > 0 && (
                <div style={{ background:"white",padding:"0.75rem 1rem",
                  borderLeft:"1.5px solid var(--warm-100)",borderRight:"1.5px solid var(--warm-100)",
                  borderBottom: isOpen ? "none" : "1.5px solid var(--warm-100)",
                  borderRadius: isOpen ? "0" : "0 0 22px 22px" }}>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:"0.4rem" }}>
                    {benefits.map(b => <BenefitPill key={b} benefitKey={b} />)}
                  </div>
                </div>
              )}

              {/* Expanded detail */}
              {isOpen && (
                <div style={{ background:"white",padding:"1rem 1.25rem 1.25rem",
                  borderLeft:"1.5px solid var(--warm-100)",borderRight:"1.5px solid var(--warm-100)",
                  borderBottom:"1.5px solid var(--warm-100)",borderRadius:"0 0 22px 22px" }}>
                  {/* Meta grid */}
                  <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem",marginBottom:"1rem" }}>
                    {[
                      ["Network", card.network],
                      ["Annual Fee", card.fee||"—"],
                      ["Limit", card.cardLimit?fmt(card.cardLimit):"—"],
                      ["Type", `${card.type} Card`],
                    ].map(([l,v])=>(
                      <div key={l} style={{ background:"var(--warm-50)",borderRadius:10,padding:"0.6rem 0.75rem" }}>
                        <div style={{ fontSize:"0.6rem",color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:2 }}>{l}</div>
                        <div style={{ fontSize:"0.88rem",fontWeight:600,color:"var(--text-dark)" }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {card.notes && (
                    <div style={{ padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.5,marginBottom:"1rem" }}>
                      📝 {card.notes}
                    </div>
                  )}
                  <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
                    <button className="btn btn-ghost btn-sm" onClick={()=>onEdit(card)}>✏️ Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={()=>onDelete(card.id)}>🗑️ Remove</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────
export default function Cards() {
  const [cards, setCards]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [revealed, setRevealed]     = useState({});
  const [pinContext, setPinContext]  = useState(null); // { cardId, action: "reveal"|"edit"|"delete", card }
  const [modal, setModal]           = useState(false);
  const [editCard, setEditCard]     = useState(null);
  const [filterOwner, setFilterOwner] = useState("all");
  const [filterBenefit, setFilterBenefit] = useState(null);
  const [toast, setToast]           = useState(null);
>>>>>>> 436767e0d18972228f696841c9c609adb6228112

// ── TRANSACTIONS TAB ──────────────────────────────────────────
function TransactionsTab({ cards }) {
  const creditCards = cards.filter(c=>c.type==="Credit");
  const [selectedCard,setSelectedCard]=useState(creditCards[0]?.id||null);
  const [selectedCycle,setSelectedCycle]=useState(currentCycle());
  const [cycles,setCycles]=useState([currentCycle()]);
  const [txns,setTxns]=useState([]);
  const [loading,setLoading]=useState(false);
  const [txnModal,setTxnModal]=useState(false);
  const [editTxn,setEditTxn]=useState(null);
  const [markingPaid,setMarkingPaid]=useState(false);
  const [toast,setToast]=useState(null);
  const showToast=(m)=>{setToast(m);setTimeout(()=>setToast(null),2500);};

<<<<<<< HEAD
  const loadCycles = async (cardId) => {
    const r = await fetch(`${API_URL}/card-transactions/cycles?cardId=${cardId}`,{headers:HDR});
    if (r.ok) {
      const data = await r.json();
      const all = data.includes(currentCycle()) ? data : [currentCycle(),...data];
      setCycles(all);
    }
  };

  const loadTxns = async (cardId, cycle) => {
    setLoading(true);
    try {
      const r = await fetch(`${API_URL}/card-transactions?cardId=${cardId}&cycle=${cycle}`,{headers:HDR});
      if (r.ok) setTxns(await r.json());
    } catch {}
    setLoading(false);
  };

  useEffect(()=>{ if(selectedCard){ loadCycles(selectedCard); loadTxns(selectedCard,selectedCycle); }},[ selectedCard]);
  useEffect(()=>{ if(selectedCard) loadTxns(selectedCard,selectedCycle); },[selectedCycle]);

  const saveTxn = async (form) => {
    try {
      let r;
      if (editTxn) {
        r=await fetch(`${API_URL}/card-transactions/${editTxn.id}`,{method:"PUT",headers:HDR,body:JSON.stringify(form)});
      } else {
        r=await fetch(`${API_URL}/card-transactions`,{method:"POST",headers:HDR,body:JSON.stringify({...form,cardId:Number(form.cardId),amount:Number(form.amount)})});
      }
      if(r.ok){ setTxnModal(false); setEditTxn(null); loadTxns(selectedCard,selectedCycle); loadCycles(selectedCard); showToast("Saved!"); }
    } catch {}
  };

  const deleteTxn = async (id) => {
    await fetch(`${API_URL}/card-transactions/${id}`,{method:"DELETE",headers:HDR});
    loadTxns(selectedCard,selectedCycle);
    showToast("Deleted");
  };

  const markPaid = async () => {
    setMarkingPaid(true);
    try {
      const r=await fetch(`${API_URL}/card-transactions/mark-paid`,{method:"POST",headers:HDR,body:JSON.stringify({cardId:selectedCard,cycle:selectedCycle})});
      if(r.ok){ loadTxns(selectedCard,selectedCycle); showToast("Bill marked as paid ✅"); }
    } catch {}
    setMarkingPaid(false);
  };

  const card = creditCards.find(c=>c.id===selectedCard||String(c.id)===String(selectedCard));
  const total = txns.reduce((s,t)=>s+Number(t.amount||0),0);
  const isPaid = txns.length>0 && txns.every(t=>t.billPaid);
  const hasUnpaid = txns.some(t=>!t.billPaid);

  if (creditCards.length===0) return (
    <div className="card" style={{textAlign:"center",padding:"3rem"}}>
      <div style={{fontSize:"2rem",marginBottom:"0.5rem"}}>💳</div>
      <div className="empty-state-text">No credit cards added yet</div>
      <div className="empty-state-sub">Add a credit card first from the Cards tab</div>
    </div>
  );

  return (
    <div>
      {/* Card selector */}
      <div style={{display:"flex",gap:"0.6rem",overflowX:"auto",paddingBottom:"0.5rem",marginBottom:"1rem"}}>
        {creditCards.map(c=>(
          <button key={c.id} onClick={()=>setSelectedCard(c.id)}
            style={{flexShrink:0,padding:"0.5rem 1rem",borderRadius:20,border:"none",cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",fontWeight:600,fontSize:"0.82rem",transition:"all 0.2s",
              background:String(selectedCard)===String(c.id)?"var(--blush-500)":"white",
              color:String(selectedCard)===String(c.id)?"white":"var(--text-dark)",
              boxShadow:String(selectedCard)===String(c.id)?"0 4px 12px rgba(196,77,138,0.3)":"0 2px 8px rgba(0,0,0,0.08)"}}>
            {c.name}
          </button>
        ))}
      </div>

      {/* Mini card + cycle selector */}
      {card && (
        <div style={{marginBottom:"1rem"}}>
          <CardVisual card={card} revealed={false} compact={true}/>
        </div>
      )}

      {/* Cycle tabs */}
      <div style={{display:"flex",gap:"0.4rem",overflowX:"auto",paddingBottom:"0.5rem",marginBottom:"1rem"}}>
        {cycles.map(c=>(
          <button key={c} onClick={()=>setSelectedCycle(c)}
            style={{flexShrink:0,padding:"0.35rem 0.85rem",borderRadius:20,border:"none",cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",fontWeight:600,fontSize:"0.78rem",transition:"all 0.15s",
              background:selectedCycle===c?"var(--blush-500)":"var(--warm-50)",
              color:selectedCycle===c?"white":"var(--text-soft)",
              border:`1px solid ${selectedCycle===c?"var(--blush-500)":"var(--warm-200)"}`}}>
            {cycleLabel(c)}
          </button>
        ))}
      </div>

      {/* Summary bar */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1rem",padding:"0.9rem 1rem",background:"white",borderRadius:14,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:"1px solid var(--warm-100)"}}>
        <div>
          <div style={{fontSize:"0.65rem",color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em"}}>Total Spent</div>
          <div style={{fontFamily:"'Bodoni Moda',serif",fontSize:"1.4rem",color:"var(--blush-500)",fontWeight:400}}>{fmt(total)}</div>
          <div style={{fontSize:"0.72rem",color:"var(--text-soft)"}}>{txns.length} transaction{txns.length!==1?"s":""}</div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:"0.4rem",alignItems:"flex-end"}}>
          {isPaid ? (
            <span style={{background:"rgba(90,154,120,0.12)",color:"var(--sage-deep)",borderRadius:20,padding:"6px 14px",fontSize:"0.8rem",fontWeight:700,fontFamily:"'Nunito',sans-serif"}}>✅ Bill Paid</span>
          ) : hasUnpaid ? (
            <button onClick={markPaid} disabled={markingPaid}
              style={{background:"var(--blush-500)",color:"white",border:"none",borderRadius:20,padding:"6px 14px",fontSize:"0.8rem",fontWeight:700,cursor:"pointer",fontFamily:"'Nunito',sans-serif",opacity:markingPaid?0.7:1}}>
              {markingPaid?"Marking...":"✓ Mark Bill Paid"}
            </button>
          ) : null}
          <button onClick={()=>{setEditTxn(null);setTxnModal(true);}}
            style={{background:"white",color:"var(--blush-500)",border:"1.5px solid var(--blush-300)",borderRadius:20,padding:"6px 14px",fontSize:"0.8rem",fontWeight:700,cursor:"pointer",fontFamily:"'Nunito',sans-serif"}}>
            + Add Spend
=======
  const fetchCards = () => {
    setLoading(true);
    fetch(`${API_URL}/cards`, { headers:HDR })
      .then(r=>r.ok?r.json():[])
      .then(d=>{ if(Array.isArray(d)) setCards(d); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  };

  useEffect(()=>{ fetchCards(); },[]);

  const saveCard = async (form) => {
    try {
      let res;
      if (editCard) {
        res = await fetch(`${API_URL}/cards/${editCard.id}`,{ method:"PUT",headers:HDR,body:JSON.stringify(form) });
      } else {
        res = await fetch(`${API_URL}/cards`,{ method:"POST",headers:HDR,body:JSON.stringify(form) });
      }
      if (res.ok) {
        const saved = await res.json();
        if (editCard) setCards(prev=>prev.map(c=>c.id===editCard.id?saved:c));
        else setCards(prev=>[...prev,saved]);
        setModal(false); setEditCard(null);
        showToast(editCard?"Card updated! 💳":"Card added! 💳");
      }
    } catch { showToast("Error saving card"); }
  };

  const deleteCard = async (id) => {
    try { await fetch(`${API_URL}/cards/${id}`,{method:"DELETE",headers:HDR}); } catch {}
    setCards(prev=>prev.filter(c=>c.id!==id));
    setSelected(null);
    showToast("Card removed");
  };

  const handleReveal = (cardId) => {
    if (revealed[cardId]) setRevealed(p=>({...p,[cardId]:false}));
    else setPinContext({ cardId, action:"reveal" });
  };

  // Filter
  const filtered = cards.filter(c => {
    if (filterOwner !== "all" && c.owner !== filterOwner) return false;
    if (filterBenefit && !parseBenefits(c.benefits).includes(filterBenefit)) return false;
    return true;
  });

  const getCards = (owner, type) => filtered.filter(c=>c.owner===owner && c.type===type);

  const totalCredit = cards.filter(c=>c.type==="Credit").length;
  const totalDebit  = cards.filter(c=>c.type==="Debit").length;

  return (
    <div style={{ paddingBottom:"2rem" }}>
      {/* Header */}
      <div style={{ marginBottom:"1.25rem" }}>
        <div className="flex justify-between items-center" style={{ flexWrap:"wrap",gap:"0.75rem" }}>
          <div>
            <h1 className="page-title">
              <span style={{ fontSize:"1.5rem",marginRight:8 }}>💳</span>
              <em style={{ fontStyle:"italic",color:"var(--blush-500)" }}>Card Wallet</em>
            </h1>
            <p className="page-subtitle">{totalCredit} credit · {totalDebit} debit · Tap card to expand</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={()=>{ setEditCard(null); setModal(true); }}>
            + Add Card
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
          </button>
        </div>
      </div>

      {/* Transactions list */}
      {loading ? (
        <div style={{textAlign:"center",padding:"2rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>
      ) : txns.length===0 ? (
        <div className="card" style={{textAlign:"center",padding:"2rem"}}>
          <div style={{fontSize:"2rem",marginBottom:"0.5rem"}}>🧾</div>
          <div className="empty-state-text">No transactions for {cycleLabel(selectedCycle)}</div>
          <div className="empty-state-sub">Tap + Add Spend to log a transaction</div>
        </div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:"0.6rem"}}>
          {txns.map(t=>(
            <div key={t.id} style={{background:"white",borderRadius:14,padding:"0.85rem 1rem",display:"flex",alignItems:"center",gap:"0.75rem",boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:`1px solid ${t.billPaid?"rgba(90,154,120,0.2)":"var(--warm-100)"}`,opacity:t.billPaid?0.75:1}}>
              <div style={{width:38,height:38,borderRadius:12,background:"var(--blush-50)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.1rem",flexShrink:0}}>
                {t.category==="Food & Dining"?"🍽️":t.category==="Travel"?"✈️":t.category==="Shopping"?"🛍️":t.category==="Groceries"?"🛒":t.category==="Fuel"?"⛽":t.category==="Entertainment"?"🎬":"💳"}
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:600,fontSize:"0.9rem",color:"var(--text-dark)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.description}</div>
                <div style={{fontSize:"0.73rem",color:"var(--text-soft)"}}>{fmtDate(t.date)} · {t.category}{t.billPaid?" · ✅ Paid":""}</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:"0.3rem",flexShrink:0}}>
                <div style={{fontWeight:700,fontSize:"0.95rem",color:"var(--blush-500)"}}>{fmt(t.amount)}</div>
                {!t.billPaid && (
                  <div className="flex gap-sm">
                    <button onClick={()=>{setEditTxn(t);setTxnModal(true);}} style={{fontSize:"0.7rem",padding:"2px 8px",borderRadius:8,border:"1px solid var(--warm-200)",background:"var(--warm-50)",cursor:"pointer",color:"var(--text-soft)"}}>Edit</button>
                    <button onClick={()=>deleteTxn(t.id)} style={{fontSize:"0.7rem",padding:"2px 8px",borderRadius:8,border:"1px solid rgba(220,50,50,0.2)",background:"rgba(220,50,50,0.05)",cursor:"pointer",color:"#c0392b"}}>Del</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {txnModal && (
        <TxnModal cards={cards} editTxn={editTxn}
          onSave={saveTxn}
          onClose={()=>{setTxnModal(false);setEditTxn(null);}}
        />
      )}
      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}

// ── SUMMARY TAB ───────────────────────────────────────────────
function SummaryTab({ cards }) {
  const creditCards = cards.filter(c=>c.type==="Credit");
  const [cycle,setCycle]=useState(currentCycle());
  const [data,setData]=useState({}); // { cardId: { txns, total, paid } }
  const [loading,setLoading]=useState(false);

  const load = async (selectedCycle) => {
    setLoading(true);
    const result={};
    for (const card of creditCards) {
      try {
        const r=await fetch(`${API_URL}/card-transactions?cardId=${card.id}&cycle=${selectedCycle}`,{headers:HDR});
        if (r.ok) {
          const txns=await r.json();
          const total=txns.reduce((s,t)=>s+Number(t.amount||0),0);
          const paid=txns.length>0&&txns.every(t=>t.billPaid);
          result[card.id]={txns,total,paid};
        }
      } catch {}
    }
    setData(result);
    setLoading(false);
  };

  useEffect(()=>{ if(creditCards.length>0) load(cycle); },[cycle,cards.length]);

  const grandTotal = Object.values(data).reduce((s,d)=>s+d.total,0);
  const months = Array.from({length:6},(_,i)=>{ const d=new Date(); d.setMonth(d.getMonth()-i); return d.toISOString().substring(0,7); });

  return (
    <div>
      {/* Month selector */}
      <div style={{display:"flex",gap:"0.4rem",overflowX:"auto",paddingBottom:"0.5rem",marginBottom:"1.25rem"}}>
        {months.map(m=>(
          <button key={m} onClick={()=>setCycle(m)}
            style={{flexShrink:0,padding:"0.35rem 0.85rem",borderRadius:20,border:"none",cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",fontWeight:600,fontSize:"0.78rem",transition:"all 0.15s",
              background:cycle===m?"var(--blush-500)":"var(--warm-50)",
              color:cycle===m?"white":"var(--text-soft)",
              border:`1px solid ${cycle===m?"var(--blush-500)":"var(--warm-200)"}`}}>
            {cycleLabel(m)}
          </button>
        ))}
      </div>

      {/* Grand total */}
      <div style={{background:"linear-gradient(135deg,var(--blush-500),#7b1d56)",borderRadius:20,padding:"1.5rem",marginBottom:"1.25rem",color:"white",textAlign:"center",boxShadow:"0 8px 24px rgba(196,77,138,0.3)"}}>
        <div style={{fontSize:"0.72rem",opacity:0.8,textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:"0.4rem"}}>Total Credit Card Spend · {cycleLabel(cycle)}</div>
        <div style={{fontFamily:"'Bodoni Moda',serif",fontSize:"2.2rem",fontWeight:400}}>{fmt(grandTotal)}</div>
        <div style={{fontSize:"0.8rem",opacity:0.75,marginTop:"0.3rem"}}>{creditCards.length} credit card{creditCards.length!==1?"s":""}</div>
      </div>

      {loading ? (
        <div style={{textAlign:"center",padding:"2rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:"0.75rem"}}>
          {creditCards.map(card=>{
            const d=data[card.id]||{txns:[],total:0,paid:false};
            const pct=grandTotal>0?Math.round((d.total/grandTotal)*100):0;
            const [g1,g2]=GRADIENTS[Number(card.gradient)%GRADIENTS.length]||GRADIENTS[0];
            return (
              <div key={card.id} style={{background:"white",borderRadius:16,padding:"1rem 1.1rem",boxShadow:"0 2px 12px rgba(0,0,0,0.06)",border:`1px solid ${d.paid?"rgba(90,154,120,0.2)":"var(--warm-100)"}`}}>
                <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.75rem"}}>
                  <div style={{width:10,height:36,borderRadius:5,background:`linear-gradient(180deg,${g1},${g2})`,flexShrink:0}}/>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:"0.9rem",color:"var(--text-dark)"}}>{card.name}</div>
                    <div style={{fontSize:"0.72rem",color:"var(--text-soft)"}}>{card.bank} · {d.txns.length} txn{d.txns.length!==1?"s":""}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:700,fontSize:"1rem",color:"var(--blush-500)"}}>{fmt(d.total)}</div>
                    {d.paid && <div style={{fontSize:"0.7rem",color:"var(--sage-deep)",fontWeight:600}}>✅ Paid</div>}
                  </div>
                </div>
                {/* Progress bar */}
                <div style={{background:"var(--warm-100)",borderRadius:4,height:6,overflow:"hidden"}}>
                  <div style={{width:`${pct}%`,height:"100%",background:`linear-gradient(90deg,${g1},${g2})`,borderRadius:4,transition:"width 0.5s ease"}}/>
                </div>
                <div style={{fontSize:"0.7rem",color:"var(--text-muted)",marginTop:4}}>{pct}% of total spend</div>

                {/* Top 3 txns */}
                {d.txns.slice(0,3).map(t=>(
                  <div key={t.id} style={{display:"flex",justifyContent:"space-between",fontSize:"0.78rem",color:"var(--text-soft)",marginTop:"0.4rem",paddingTop:"0.4rem",borderTop:"1px solid var(--warm-50)"}}>
                    <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1}}>{t.description}</span>
                    <span style={{fontWeight:600,color:"var(--text-dark)",marginLeft:"0.5rem",flexShrink:0}}>{fmt(t.amount)}</span>
                  </div>
                ))}
                {d.txns.length>3 && <div style={{fontSize:"0.72rem",color:"var(--text-muted)",marginTop:"0.4rem"}}>+{d.txns.length-3} more transactions</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── CARDS TAB ─────────────────────────────────────────────────
function CardsTab({ cards, onAddCard, onEditCard, onDeleteCard }) {
  const [selected,setSelected]=useState(null);
  const [revealed,setRevealed]=useState({});
  const [pinContext,setPinContext]=useState(null);
  const [filterBenefit,setFilterBenefit]=useState(null);
  const [filterOwner,setFilterOwner]=useState("all");

  const handleReveal=(cardId)=>{ if(revealed[cardId]) setRevealed(p=>({...p,[cardId]:false})); else setPinContext({cardId,action:"reveal"}); };

  const filtered=cards.filter(c=>{
    if(filterOwner!=="all"&&c.owner!==filterOwner) return false;
    if(filterBenefit&&!parseBenefits(c.benefits).includes(filterBenefit)) return false;
    return true;
  });
  const getCards=(owner,type)=>filtered.filter(c=>c.owner===owner&&c.type===type);

  return (
    <div>
      {/* Owner filter */}
<<<<<<< HEAD
      <div className="flex gap-sm" style={{marginBottom:"1rem",flexWrap:"wrap"}}>
        {[["all","All"],["Vikas","Vikas's"],["Varsha","Varsha's"]].map(([v,l])=>(
          <button key={v} className={`chip ${filterOwner===v?"selected":""}`} onClick={()=>{setFilterOwner(v);setSelected(null);}}>{l}</button>
        ))}
      </div>

      {/* Benefit filter */}
      <div className="card" style={{padding:"0.9rem",marginBottom:"1.25rem"}}>
        <div style={{fontSize:"0.65rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem"}}>🔍 Find best card for...</div>
        <div style={{display:"flex",gap:"0.35rem",flexWrap:"wrap"}}>
          {PRESET_BENEFITS.map(b=>(
            <button key={b.key} onClick={()=>setFilterBenefit(filterBenefit===b.key?null:b.key)}
              style={{fontSize:"0.72rem",padding:"0.28rem 0.65rem",borderRadius:20,cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:500,transition:"all 0.15s",
                background:filterBenefit===b.key?"var(--blush-500)":"white",
                color:filterBenefit===b.key?"white":"var(--text-soft)",
                border:`1.5px solid ${filterBenefit===b.key?"var(--blush-500)":"var(--warm-200)"}`}}>
              {b.icon} {b.label}
            </button>
          ))}
          {filterBenefit&&<button onClick={()=>setFilterBenefit(null)} style={{fontSize:"0.72rem",padding:"0.28rem 0.65rem",borderRadius:20,cursor:"pointer",background:"var(--warm-100)",border:"none",color:"var(--text-soft)"}}>✕ Clear</button>}
        </div>
        {filterBenefit&&<div style={{marginTop:"0.5rem",fontSize:"0.8rem",color:"var(--blush-500)",fontWeight:600}}>{filtered.length} card{filtered.length!==1?"s":""} with {PRESET_BENEFITS.find(b=>b.key===filterBenefit)?.label}</div>}
      </div>

      {filtered.length===0 ? (
        <div className="card"><div className="empty-state"><div style={{fontSize:"3rem",marginBottom:"0.5rem"}}>💳</div><div className="empty-state-text">{filterBenefit?"No cards with this benefit":"No cards yet"}</div></div></div>
      ) : (
        OWNERS.map(owner=>(
          <div key={owner}>
            {(getCards(owner,"Credit").length>0||getCards(owner,"Debit").length>0)&&(
              <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"1rem",marginTop:"0.5rem"}}>
                <div style={{width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${owner==="Vikas"?"#e85d94,#c44d8a":"#7b6fa0,#4a3f6b"})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontFamily:"'Bodoni Moda',serif",fontSize:"1rem"}}>{owner[0]}</div>
                <div style={{fontFamily:"'Bodoni Moda',serif",fontSize:"1.2rem",color:"var(--text-dark)"}}>{owner}'s Cards</div>
              </div>
            )}
            {[["Credit","💳"],["Debit","🏧"]].map(([type,icon])=>{
              const typeCards=getCards(owner,type);
              if(typeCards.length===0) return null;
              return (
                <div key={type} style={{marginBottom:"1.5rem"}}>
                  <div style={{display:"flex",alignItems:"center",gap:"0.5rem",marginBottom:"0.75rem",paddingBottom:"0.4rem",borderBottom:"1.5px solid var(--warm-100)"}}>
                    <span>{icon}</span>
                    <span style={{fontFamily:"'Bodoni Moda',serif",fontSize:"1rem",color:"var(--text-dark)"}}>{type} Cards</span>
                    <span style={{marginLeft:"auto",fontSize:"0.7rem",color:"var(--text-muted)",background:"var(--warm-100)",borderRadius:20,padding:"2px 8px"}}>{typeCards.length}</span>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:"0.9rem"}}>
                    {typeCards.map(card=>{
                      const bens=parseBenefits(card.benefits);
                      const isOpen=selected===card.id;
                      return (
                        <div key={card.id} style={{borderRadius:22,overflow:"hidden",boxShadow:isOpen?"0 8px 32px rgba(0,0,0,0.12)":"0 2px 12px rgba(0,0,0,0.06)",transition:"box-shadow 0.3s"}}>
                          <CardVisual card={card} revealed={!!revealed[card.id]} isSelected={isOpen} onRevealClick={()=>handleReveal(card.id)} onClick={()=>setSelected(isOpen?null:card.id)}/>
                          {/* Benefits always visible */}
                          {bens.length>0&&(
                            <div style={{background:"white",padding:"0.65rem 1rem",borderLeft:"1.5px solid var(--warm-100)",borderRight:"1.5px solid var(--warm-100)",borderBottom:isOpen?"none":"1.5px solid var(--warm-100)",borderRadius:isOpen?"0":"0 0 22px 22px"}}>
                              <div style={{display:"flex",flexWrap:"wrap",gap:"0.35rem"}}>
                                {bens.map(b=>{ const ben=PRESET_BENEFITS.find(x=>x.key===b)||{icon:"⭐",label:b}; return <span key={b} style={{display:"inline-flex",alignItems:"center",gap:3,fontSize:"0.73rem",background:"rgba(196,77,138,0.07)",color:"var(--blush-500)",borderRadius:20,padding:"3px 9px",border:"1px solid rgba(196,77,138,0.13)",fontFamily:"'Nunito',sans-serif",fontWeight:600}}>{ben.icon} {ben.label}</span>; })}
                              </div>
                            </div>
                          )}
                          {/* Expanded */}
                          {isOpen&&(
                            <div style={{background:"white",padding:"1rem 1.25rem 1.25rem",borderLeft:"1.5px solid var(--warm-100)",borderRight:"1.5px solid var(--warm-100)",borderBottom:"1.5px solid var(--warm-100)",borderRadius:"0 0 22px 22px"}}>
                              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem",marginBottom:"1rem"}}>
                                {[["Network",card.network],["Fee",card.fee||"—"],["Limit",card.cardLimit?fmt(card.cardLimit):"—"],["Type",`${card.type} Card`]].map(([l,v])=>(
                                  <div key={l} style={{background:"var(--warm-50)",borderRadius:10,padding:"0.55rem 0.75rem"}}>
                                    <div style={{fontSize:"0.6rem",color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:2}}>{l}</div>
                                    <div style={{fontSize:"0.86rem",fontWeight:600,color:"var(--text-dark)"}}>{v}</div>
                                  </div>
                                ))}
                              </div>
                              {card.notes&&<div style={{padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.5,marginBottom:"1rem"}}>📝 {card.notes}</div>}
                              <div className="flex gap-sm" style={{justifyContent:"flex-end"}}>
                                <button className="btn btn-ghost btn-sm" onClick={()=>setPinContext({cardId:card.id,action:"edit",card})}>✏️ Edit</button>
                                <button className="btn btn-danger btn-sm" onClick={()=>setPinContext({cardId:card.id,action:"delete"})}>🗑️ Remove</button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}

      {pinContext&&(
        <PinModal
          title={pinContext.action==="reveal"?"Reveal Card Details":pinContext.action==="edit"?"Authenticate to Edit":"Authenticate to Delete"}
          subtitle={pinContext.action==="reveal"?"Enter PIN to reveal card number and dates":pinContext.action==="edit"?"Enter PIN to edit this card":"Enter PIN to delete this card"}
          onSuccess={()=>{
            if(pinContext.action==="reveal") setRevealed(p=>({...p,[pinContext.cardId]:true}));
            else if(pinContext.action==="edit") onEditCard(pinContext.card);
            else if(pinContext.action==="delete") onDeleteCard(pinContext.cardId);
            setPinContext(null);
          }}
          onClose={()=>setPinContext(null)}
        />
      )}
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────
export default function Cards() {
  const [cards,setCards]       = useState([]);
  const [loading,setLoading]   = useState(true);
  const [tab,setTab]           = useState("cards"); // cards | transactions | summary
  const [modal,setModal]       = useState(false);
  const [editCard,setEditCard] = useState(null);
  const [toast,setToast]       = useState(null);
  const showToast=(m)=>{setToast(m);setTimeout(()=>setToast(null),2500);};

  useEffect(()=>{
    fetch(`${API_URL}/cards`,{headers:HDR})
      .then(r=>r.ok?r.json():[])
      .then(d=>{ if(Array.isArray(d)) setCards(d); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[]);

  const saveCard=async(form)=>{
    try {
      let res;
      if(editCard) res=await fetch(`${API_URL}/cards/${editCard.id}`,{method:"PUT",headers:HDR,body:JSON.stringify(form)});
      else res=await fetch(`${API_URL}/cards`,{method:"POST",headers:HDR,body:JSON.stringify(form)});
      if(res.ok){
        const saved=await res.json();
        if(editCard) setCards(p=>p.map(c=>c.id===editCard.id?saved:c));
        else setCards(p=>[...p,saved]);
        setModal(false); setEditCard(null);
        showToast(editCard?"Card updated! 💳":"Card added! 💳");
      }
    } catch { showToast("Error saving card"); }
  };

  const deleteCard=async(id)=>{
    try { await fetch(`${API_URL}/cards/${id}`,{method:"DELETE",headers:HDR}); } catch {}
    setCards(p=>p.filter(c=>c.id!==id));
    showToast("Card removed");
  };

  const TABS = [
    { key:"cards",        label:"💳 Cards"        },
    { key:"transactions", label:"🧾 Transactions"  },
    { key:"summary",      label:"📊 Summary"       },
  ];

  return (
    <div style={{paddingBottom:"2rem"}}>
      {/* Header */}
      <div style={{marginBottom:"1.25rem"}}>
        <div className="flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
          <div>
            <h1 className="page-title"><span style={{fontSize:"1.5rem",marginRight:8}}>💳</span><em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Card Wallet</em></h1>
            <p className="page-subtitle">{cards.filter(c=>c.type==="Credit").length} credit · {cards.filter(c=>c.type==="Debit").length} debit</p>
          </div>
          {tab==="cards"&&<button className="btn btn-primary btn-sm" onClick={()=>{setEditCard(null);setModal(true);}}>+ Add Card</button>}
        </div>
      </div>

      {/* Tabs */}
      <div style={{display:"flex",background:"var(--warm-100)",borderRadius:14,padding:4,marginBottom:"1.25rem"}}>
        {TABS.map(t=>(
          <button key={t.key} onClick={()=>setTab(t.key)}
            style={{flex:1,padding:"0.6rem 0.25rem",borderRadius:11,border:"none",cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.78rem",transition:"all 0.2s",
              background:tab===t.key?"white":"transparent",
              color:tab===t.key?"var(--blush-500)":"var(--text-soft)",
              boxShadow:tab===t.key?"0 2px 8px rgba(0,0,0,0.1)":"none"}}>
            {t.label}
=======
      <div className="flex gap-sm" style={{ marginBottom:"1rem",flexWrap:"wrap" }}>
        {[["all","All Cards"],["Vikas","Vikas's"],["Varsha","Varsha's"]].map(([v,l])=>(
          <button key={v} className={`chip ${filterOwner===v?"selected":""}`}
            onClick={()=>{ setFilterOwner(v); setSelected(null); }}>
            {l}
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
          </button>
        ))}
      </div>

<<<<<<< HEAD
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}><div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/></div>
      ) : (
        <>
          {tab==="cards" && <CardsTab cards={cards} onAddCard={()=>{setEditCard(null);setModal(true);}} onEditCard={c=>{setEditCard(c);setModal(true);}} onDeleteCard={deleteCard}/>}
          {tab==="transactions" && <TransactionsTab cards={cards}/>}
          {tab==="summary" && <SummaryTab cards={cards}/>}
        </>
      )}

      {modal&&<CardModal editCard={editCard} onSave={saveCard} onClose={()=>{setModal(false);setEditCard(null);}}/>}
      {toast&&<div className="toast-container"><div className="toast success">💳 {toast}</div></div>}
=======
      {/* Benefit filter */}
      <div className="card" style={{ padding:"1rem",marginBottom:"1.25rem" }}>
        <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem" }}>
          🔍 Find best card for...
        </div>
        <div style={{ display:"flex",gap:"0.4rem",flexWrap:"wrap" }}>
          {PRESET_BENEFITS.map(b=>(
            <button key={b.key} onClick={()=>setFilterBenefit(filterBenefit===b.key?null:b.key)}
              style={{ fontSize:"0.73rem",padding:"0.3rem 0.7rem",borderRadius:20,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",fontWeight:500,transition:"all 0.15s",
                background:filterBenefit===b.key?"var(--blush-500)":"white",
                color:filterBenefit===b.key?"white":"var(--text-soft)",
                border:`1.5px solid ${filterBenefit===b.key?"var(--blush-500)":"var(--warm-200)"}` }}>
              {b.icon} {b.label}
            </button>
          ))}
          {filterBenefit && (
            <button onClick={()=>setFilterBenefit(null)}
              style={{ fontSize:"0.73rem",padding:"0.3rem 0.7rem",borderRadius:20,cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",background:"var(--warm-100)",border:"none",color:"var(--text-soft)" }}>
              ✕ Clear
            </button>
          )}
        </div>
        {filterBenefit && (
          <div style={{ marginTop:"0.6rem",fontSize:"0.8rem",color:"var(--blush-500)",fontWeight:600 }}>
            {filtered.length} card{filtered.length!==1?"s":""} with {PRESET_BENEFITS.find(b=>b.key===filterBenefit)?.label}
          </div>
        )}
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center",padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto",borderTopColor:"var(--blush-400)" }}/>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div style={{ fontSize:"3rem",marginBottom:"0.5rem" }}>💳</div>
            <div className="empty-state-text">{filterBenefit?"No cards with this benefit":"No cards yet"}</div>
            <div className="empty-state-sub">{filterBenefit?"Try a different filter":"Tap + Add Card to get started"}</div>
          </div>
        </div>
      ) : (
        <>
          {OWNERS.map(owner => (
            <div key={owner}>
              {(getCards(owner,"Credit").length > 0 || getCards(owner,"Debit").length > 0) && (
                <div style={{ display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"1.25rem",marginTop:"0.5rem" }}>
                  <div style={{ width:38,height:38,borderRadius:"50%",flexShrink:0,
                    background:`linear-gradient(135deg,${owner==="Vikas"?"#e85d94,#c44d8a":"#7b6fa0,#4a3f6b"})`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    color:"white",fontFamily:"'Bodoni Moda',serif",fontSize:"1rem" }}>
                    {owner[0]}
                  </div>
                  <div style={{ fontFamily:"'Bodoni Moda',serif",fontSize:"1.25rem",color:"var(--text-dark)",fontWeight:400 }}>
                    {owner}'s Cards
                  </div>
                </div>
              )}
              <CardSection
                title="Credit Cards" icon="💳"
                cards={getCards(owner,"Credit")}
                revealed={revealed} onReveal={handleReveal}
                selected={selected} onSelect={setSelected}
                onEdit={c=>{ setPinContext({ cardId:c.id, action:"edit", card:c }); }}
                onDelete={id=>{ setPinContext({ cardId:id, action:"delete" }); }}
              />
              <CardSection
                title="Debit Cards" icon="🏧"
                cards={getCards(owner,"Debit")}
                revealed={revealed} onReveal={handleReveal}
                selected={selected} onSelect={setSelected}
                onEdit={c=>{ setPinContext({ cardId:c.id, action:"edit", card:c }); }}
                onDelete={id=>{ setPinContext({ cardId:id, action:"delete" }); }}
              />
            </div>
          ))}
        </>
      )}

      {pinContext && (
        <PinModal
          title={
            pinContext.action==="reveal" ? "Reveal Card Details" :
            pinContext.action==="edit"   ? "Authenticate to Edit" :
                                          "Authenticate to Delete"
          }
          subtitle={
            pinContext.action==="reveal" ? "Enter your 8-digit PIN to reveal card number and dates" :
            pinContext.action==="edit"   ? "Enter your 8-digit PIN to edit this card" :
                                          "Enter your 8-digit PIN to delete this card"
          }
          onSuccess={()=>{
            if (pinContext.action==="reveal") {
              setRevealed(p=>({...p,[pinContext.cardId]:true}));
            } else if (pinContext.action==="edit") {
              setEditCard(pinContext.card);
              setModal(true);
            } else if (pinContext.action==="delete") {
              deleteCard(pinContext.cardId);
            }
            setPinContext(null);
          }}
          onClose={()=>setPinContext(null)}
        />
      )}

      {modal && (
        <CardModal
          editCard={editCard}
          onSave={saveCard}
          onClose={()=>{ setModal(false); setEditCard(null); }}
        />
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast success">💳 {toast}</div>
        </div>
      )}
>>>>>>> 436767e0d18972228f696841c9c609adb6228112
    </div>
  );
}
