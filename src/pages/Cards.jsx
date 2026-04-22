import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR = { "Content-Type": "application/json" };

// ── CHANGE YOUR PIN HERE ──────────────────────────────────────
const UNLOCK_PIN = "11021209";

const NETWORKS = ["Visa", "Mastercard", "RuPay", "Amex"];
const OWNERS   = ["Vikas", "Varsha"];
const TYPES    = ["Credit", "Debit"];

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

  const maskedNum = () => {
    const num = card.cardNumberMasked || "";
    if (!num) return "•••• •••• •••• ••••";
    if (revealed) return num.replace(/(.{4})/g,"$1 ").trim();
    return `•••• •••• •••• ${num.slice(-4)}`;
  };

  return (
    <div onClick={onClick} style={{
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
          </div>
        )}
      </div>
    </div>
  );
}

// ── PIN MODAL ─────────────────────────────────────────────────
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
          </div>
        </div>
      </div>
    </div>
  );
}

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

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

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
          </button>
        </div>
      </div>

      {/* Owner filter */}
      <div className="flex gap-sm" style={{ marginBottom:"1rem",flexWrap:"wrap" }}>
        {[["all","All Cards"],["Vikas","Vikas's"],["Varsha","Varsha's"]].map(([v,l])=>(
          <button key={v} className={`chip ${filterOwner===v?"selected":""}`}
            onClick={()=>{ setFilterOwner(v); setSelected(null); }}>
            {l}
          </button>
        ))}
      </div>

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
    </div>
  );
}
