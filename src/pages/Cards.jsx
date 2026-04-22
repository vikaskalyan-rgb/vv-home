import { useState, useEffect, useRef } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR = { "Content-Type": "application/json" };

// ── CONSTANTS ──────────────────────────────────────────────────
const UNLOCK_PIN = "11021209"; // ← CHANGE THIS PIN

const NETWORKS = ["Visa", "Mastercard", "RuPay", "Amex"];
const OWNERS   = ["Vikas", "Varsha"];
const TYPES    = ["Credit", "Debit"];

const PRESET_BENEFITS = [
  { key:"lounge_domestic",   icon:"✈️",  label:"Domestic Lounge"       },
  { key:"lounge_intl",       icon:"🌍",  label:"International Lounge"  },
  { key:"zero_forex",        icon:"💱",  label:"Zero Forex Markup"     },
  { key:"cashback",          icon:"💰",  label:"Cashback"              },
  { key:"fuel_waiver",       icon:"⛽",  label:"Fuel Surcharge Waiver" },
  { key:"golf",              icon:"⛳",  label:"Golf Access"           },
  { key:"movies",            icon:"🎬",  label:"Movie Benefits"        },
  { key:"rewards",           icon:"🎁",  label:"Reward Points"         },
  { key:"upi",               icon:"📱",  label:"UPI Enabled"           },
  { key:"unlimited_atm",     icon:"🏧",  label:"Unlimited ATM"         },
  { key:"travel",            icon:"🧳",  label:"Travel Benefits"       },
  { key:"dining",            icon:"🍽️",  label:"Dining Offers"         },
  { key:"railway_lounge",    icon:"🚂",  label:"Railway Lounge"        },
  { key:"priority_pass",     icon:"🥇",  label:"Priority Pass"         },
  { key:"concierge",         icon:"🎩",  label:"Concierge Service"     },
  { key:"insurance",         icon:"🛡️",  label:"Travel Insurance"      },
  { key:"emi_convert",       icon:"📊",  label:"EMI Convert"           },
];

// Gradients: [color1, color2, name]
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
  ["#e96c1a","#b23a00","Copper"],
  ["#232526","#414345","Carbon"],
  ["#4facfe","#00f2fe","Aqua"],
];

const fmt = (n) => n ? `₹${Number(n).toLocaleString("en-IN")}` : "";

// ── CARD VISUAL ────────────────────────────────────────────────
function CardVisual({ card, revealed, onRevealClick, isSelected }) {
  const [g1, g2] = GRADIENTS[Number(card.gradient) % GRADIENTS.length] || GRADIENTS[0];
  const tc = card.textColor === "dark" ? "#1a1a1a" : "#ffffff";
  const tcs = card.textColor === "dark" ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.6)";

  const NetworkLogo = () => {
    if (card.network === "Visa") return (
      <span style={{ fontStyle:"italic", fontWeight:900, fontSize:"1.4rem", letterSpacing:"-1px", color:tc, fontFamily:"serif" }}>VISA</span>
    );
    if (card.network === "Mastercard") return (
      <div style={{ display:"flex", alignItems:"center" }}>
        <div style={{ width:24,height:24,borderRadius:"50%",background:"#EB001B",opacity:0.9 }}/>
        <div style={{ width:24,height:24,borderRadius:"50%",background:"#F79E1B",opacity:0.9,marginLeft:-10 }}/>
      </div>
    );
    if (card.network === "RuPay") return (
      <span style={{ fontWeight:900,fontSize:"0.85rem",color:tc,background:"rgba(255,255,255,0.15)",padding:"3px 8px",borderRadius:4,fontFamily:"'Nunito',sans-serif" }}>RuPay</span>
    );
    if (card.network === "Amex") return (
      <span style={{ fontWeight:900,fontSize:"0.85rem",color:"#2557D6",background:"white",padding:"3px 8px",borderRadius:4 }}>AMEX</span>
    );
    return null;
  };

  const maskedNum = () => {
    const num = card.cardNumberMasked || "";
    if (!num) return "•••• •••• •••• ••••";
    if (revealed) {
      return num.replace(/(.{4})/g,"$1 ").trim();
    }
    const last4 = num.slice(-4);
    return `•••• •••• •••• ${last4}`;
  };

  return (
    <div style={{
      background: `linear-gradient(135deg, ${g1}, ${g2})`,
      borderRadius: 20,
      padding: "1.5rem",
      position: "relative",
      overflow: "hidden",
      transform: isSelected ? "scale(1.02) translateY(-4px)" : "scale(1)",
      transition: "all 0.35s cubic-bezier(0.34,1.56,0.64,1)",
      boxShadow: isSelected
        ? `0 24px 60px ${g1}99, 0 8px 20px rgba(0,0,0,0.3)`
        : "0 8px 32px rgba(0,0,0,0.22)",
      border: isSelected ? "1.5px solid rgba(255,255,255,0.25)" : "1.5px solid transparent",
      minHeight: 185,
      userSelect: "none",
      cursor: "pointer",
    }}>
      {/* Decorative circles */}
      <div style={{ position:"absolute",top:-40,right:-40,width:160,height:160,borderRadius:"50%",background:"rgba(255,255,255,0.05)",pointerEvents:"none" }}/>
      <div style={{ position:"absolute",bottom:-60,left:-20,width:200,height:200,borderRadius:"50%",background:"rgba(255,255,255,0.04)",pointerEvents:"none" }}/>

      {/* Top row: name + network */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"1.1rem" }}>
        <div>
          <div style={{ fontSize:"0.62rem",color:tcs,fontFamily:"'Nunito',sans-serif",textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:3 }}>
            {card.owner} · {card.type} Card
          </div>
          <div style={{ fontSize:"1rem",fontWeight:700,color:tc,fontFamily:"'Nunito',sans-serif",lineHeight:1.2 }}>
            {card.name || "Card Name"}
          </div>
          <div style={{ fontSize:"0.72rem",color:tcs,fontFamily:"'Nunito',sans-serif" }}>
            {card.bank}
          </div>
        </div>
        <NetworkLogo />
      </div>

      {/* Chip */}
      <div style={{ display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"1rem" }}>
        <div style={{ width:40,height:30,borderRadius:6,background:"linear-gradient(135deg,#d4a843,#f0c857)",boxShadow:"inset 0 1px 3px rgba(0,0,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center" }}>
          <div style={{ width:28,height:20,borderRadius:3,border:"1px solid rgba(0,0,0,0.15)",display:"grid",gridTemplateColumns:"1fr 1fr",gap:1,padding:2 }}>
            {[0,1,2,3].map(i=><div key={i} style={{ background:"rgba(0,0,0,0.1)",borderRadius:1 }}/>)}
          </div>
        </div>
        {card.cardNumberMasked && (
          <button onClick={e=>{e.stopPropagation();onRevealClick&&onRevealClick();}}
            style={{ background:"rgba(255,255,255,0.12)",border:"none",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:"0.65rem",color:tc,fontFamily:"'Nunito',sans-serif" }}>
            {revealed ? "🔓 Hide" : "🔐 Reveal"}
          </button>
        )}
      </div>

      {/* Card number */}
      <div style={{ fontFamily:"'Courier New',monospace",fontSize:"1rem",color:tc,letterSpacing:"0.15em",marginBottom:"0.75rem",fontWeight:600 }}>
        {maskedNum()}
      </div>

      {/* Bottom: valid + limit */}
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-end" }}>
        <div style={{ display:"flex",gap:"1.5rem" }}>
          {card.validFrom && (
            <div>
              <div style={{ fontSize:"0.55rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em" }}>From</div>
              <div style={{ fontSize:"0.82rem",color:tc,fontFamily:"'Courier New',monospace" }}>{revealed ? card.validFrom : "••/••"}</div>
            </div>
          )}
          {card.validThru && (
            <div>
              <div style={{ fontSize:"0.55rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em" }}>Thru</div>
              <div style={{ fontSize:"0.82rem",color:tc,fontFamily:"'Courier New',monospace" }}>{revealed ? card.validThru : "••/••"}</div>
            </div>
          )}
        </div>
        {card.cardLimit && (
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:"0.55rem",color:tcs,textTransform:"uppercase",letterSpacing:"0.08em" }}>Limit</div>
            <div style={{ fontSize:"0.82rem",color:tc,fontFamily:"'Nunito',sans-serif",fontWeight:600 }}>{fmt(card.cardLimit)}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── PIN MODAL ──────────────────────────────────────────────────
function PinModal({ onSuccess, onClose }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const handleDigit = (d) => {
    if (pin.length >= 8) return;
    const newPin = pin + d;
    setPin(newPin);
    setError(false);
    if (newPin.length === 8) {
      setTimeout(() => {
        if (newPin === UNLOCK_PIN) {
          onSuccess();
        } else {
          setError(true);
          setShake(true);
          setTimeout(() => { setShake(false); setPin(""); }, 600);
        }
      }, 100);
    }
  };

  const handleDelete = () => setPin(p => p.slice(0,-1));

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth:320 }}>
        <div className="modal-header">
          <div className="modal-title">🔐 Enter PIN to Reveal</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign:"center" }}>
          <p style={{ fontSize:"0.85rem",color:"var(--text-soft)",marginBottom:"1.5rem" }}>
            Enter your 8-digit security PIN to reveal card details
          </p>

          {/* PIN dots */}
          <div style={{ display:"flex",gap:"0.75rem",justifyContent:"center",marginBottom:"1.5rem",
            animation: shake ? "shake 0.5s ease" : "none" }}>
            {Array(8).fill(null).map((_,i) => (
              <div key={i} style={{
                width:12,height:12,borderRadius:"50%",
                background: i < pin.length ? "var(--blush-500)" : "var(--warm-200)",
                transition:"background 0.15s",
                transform: i < pin.length ? "scale(1.2)" : "scale(1)"
              }}/>
            ))}
          </div>

          {error && <div style={{ color:"var(--blush-500)",fontSize:"0.82rem",marginBottom:"1rem" }}>Wrong PIN. Try again.</div>}

          {/* Keypad */}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.6rem",maxWidth:220,margin:"0 auto" }}>
            {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((d,i) => (
              <button key={i} onClick={() => d==="⌫" ? handleDelete() : d!=="" && handleDigit(String(d))}
                style={{
                  height:54,borderRadius:14,border:"none",fontSize:"1.3rem",fontWeight:600,
                  background: d==="⌫" ? "var(--warm-100)" : "var(--warm-50)",
                  color:"var(--text-dark)",cursor:d===""?"default":"pointer",
                  fontFamily:"'Nunito',sans-serif",
                  transition:"all 0.1s",
                  opacity: d==="" ? 0 : 1,
                }}>
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes shake {
          0%,100%{transform:translateX(0)}
          20%{transform:translateX(-8px)}
          40%{transform:translateX(8px)}
          60%{transform:translateX(-6px)}
          80%{transform:translateX(6px)}
        }
      `}</style>
    </div>
  );
}

// ── MAIN PAGE ──────────────────────────────────────────────────
export default function Cards() {
  const [cards, setCards]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState({});
  const [showPin, setShowPin]   = useState(null); // card id waiting for PIN
  const [modal, setModal]       = useState(false);
  const [editCard, setEditCard] = useState(null);
  const [step, setStep]         = useState(1);
  const [toast, setToast]       = useState(null);
  const [filterOwner, setFilterOwner] = useState("all");
  const [customBenefit, setCustomBenefit] = useState("");
  const [customBenefits, setCustomBenefits] = useState([]); // user-added custom benefits

  const [form, setForm] = useState({
    owner:"Vikas", type:"Credit", name:"", bank:"", network:"Visa",
    cardNumberMasked:"", validFrom:"", validThru:"",
    cardLimit:"", fee:"Lifetime Free", gradient:"0", textColor:"white",
    benefits:"[]", notes:""
  });

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  useEffect(() => {
    fetch(`${API_URL}/cards`, { headers: HDR })
      .then(r => r.ok ? r.json() : [])
      .then(d => { if (Array.isArray(d)) setCards(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const parseBenefits = (b) => { try { return JSON.parse(b || "[]"); } catch { return []; } };

  const openAdd = () => {
    setForm({ owner:"Vikas", type:"Credit", name:"", bank:"", network:"Visa", cardNumberMasked:"", validFrom:"", validThru:"", cardLimit:"", fee:"Lifetime Free", gradient:"0", textColor:"white", benefits:"[]", notes:"" });
    setEditCard(null); setStep(1); setModal(true);
  };

  const openEdit = (card) => {
    setForm({ ...card, gradient: String(card.gradient || "0") });
    setEditCard(card.id); setStep(1); setModal(true);
  };

  const saveCard = async () => {
    try {
      const payload = { ...form };
      let res;
      if (editCard) {
        res = await fetch(`${API_URL}/cards/${editCard}`, { method:"PUT", headers:HDR, body:JSON.stringify(payload) });
      } else {
        res = await fetch(`${API_URL}/cards`, { method:"POST", headers:HDR, body:JSON.stringify(payload) });
      }
      if (res.ok) {
        const saved = await res.json();
        if (editCard) setCards(prev => prev.map(c => c.id===editCard ? saved : c));
        else setCards(prev => [...prev, saved]);
        setModal(false);
        showToast(editCard ? "Card updated! 💳" : "Card added! 💳");
      }
    } catch { showToast("Error saving card"); }
  };

  const deleteCard = async (id) => {
    try { await fetch(`${API_URL}/cards/${id}`, { method:"DELETE", headers:HDR }); } catch {}
    setCards(prev => prev.filter(c => c.id !== id));
    setSelected(null);
    showToast("Card removed");
  };

  const toggleBenefit = (key) => {
    const curr = parseBenefits(form.benefits);
    const next = curr.includes(key) ? curr.filter(b=>b!==key) : [...curr, key];
    setForm(p => ({ ...p, benefits: JSON.stringify(next) }));
  };

  const addCustomBenefit = () => {
    if (!customBenefit.trim()) return;
    const key = "custom_" + customBenefit.toLowerCase().replace(/\s+/g,"_");
    setCustomBenefits(prev => [...prev, { key, icon:"⭐", label:customBenefit.trim() }]);
    toggleBenefit(key);
    setCustomBenefit("");
  };

  const allBenefits = [...PRESET_BENEFITS, ...customBenefits];

  const handleReveal = (cardId) => {
    if (revealed[cardId]) {
      setRevealed(p => ({ ...p, [cardId]: false }));
    } else {
      setShowPin(cardId);
    }
  };

  // Group cards
  const owned = (owner) => cards.filter(c => filterOwner==="all" ? true : c.owner===filterOwner)
    .filter(c => c.owner===owner);
  const byType = (owner, type) => owned(owner).filter(c => c.type===type);

  const formCard = { ...form, id: editCard || 0 };

  return (
    <div style={{ paddingBottom:"2rem" }}>
      {/* Header */}
      <div style={{ marginBottom:"1.25rem" }}>
        <div className="flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
          <div>
            <h1 className="page-title">
              <span style={{ fontSize:"1.5rem", marginRight:8 }}>💳</span>
              <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Card Wallet</em>
            </h1>
            <p className="page-subtitle">{cards.length} cards saved · Tap to expand</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            + Add Card
          </button>
        </div>
      </div>

      {/* Owner filter */}
      <div className="flex gap-sm" style={{ marginBottom:"1.25rem" }}>
        {["all","Vikas","Varsha"].map(o => (
          <button key={o} className={`chip ${filterOwner===o?"selected":""}`}
            onClick={() => { setFilterOwner(o); setSelected(null); }}>
            {o==="all" ? "All Cards" : o+"'s Cards"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }}/>
        </div>
      ) : cards.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div style={{ fontSize:"3rem", marginBottom:"0.5rem" }}>💳</div>
            <div className="empty-state-text">No cards yet</div>
            <div className="empty-state-sub">Tap + Add Card to get started</div>
          </div>
        </div>
      ) : (
        <>
          {["Vikas","Varsha"].map(owner => {
            const ownerCards = owned(owner);
            if (ownerCards.length === 0) return null;
            return (
              <div key={owner} style={{ marginBottom:"2rem" }}>
                {/* Owner header */}
                <div style={{ display:"flex", alignItems:"center", gap:"0.75rem", marginBottom:"1rem" }}>
                  <div style={{ width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${owner==="Vikas"?"#e85d94,#c44d8a":"#7b6fa0,#4a3f6b"})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontFamily:"'Bodoni Moda',serif",fontSize:"1rem" }}>
                    {owner[0]}
                  </div>
                  <div style={{ fontFamily:"'Bodoni Moda',serif",fontSize:"1.2rem",color:"var(--text-dark)" }}>{owner}'s Cards</div>
                </div>

                {["Credit","Debit"].map(type => {
                  const typeCards = byType(owner, type);
                  if (typeCards.length === 0) return null;
                  return (
                    <div key={type} style={{ marginBottom:"1.25rem" }}>
                      <div style={{ fontSize:"0.7rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:"0.6rem",paddingLeft:"0.25rem" }}>
                        {type} Cards
                      </div>
                      <div style={{ display:"flex",flexDirection:"column",gap:"0.75rem" }}>
                        {typeCards.map(card => (
                          <div key={card.id}>
                            <CardVisual
                              card={card}
                              revealed={!!revealed[card.id]}
                              isSelected={selected===card.id}
                              onRevealClick={() => handleReveal(card.id)}
                              onClick={() => setSelected(selected===card.id ? null : card.id)}
                            />
                            {/* Expanded detail */}
                            {selected===card.id && (
                              <div style={{ background:"white",borderRadius:"0 0 18px 18px",marginTop:-10,padding:"1.25rem",border:"1px solid var(--warm-100)",borderTop:"none",animation:"fadeIn 0.2s ease" }}
                                onClick={() => {}}>

                                {/* Benefits */}
                                {(() => {
                                  const bens = parseBenefits(card.benefits);
                                  return bens.length > 0 ? (
                                    <div style={{ marginBottom:"1rem" }}>
                                      <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"0.6rem" }}>Benefits</div>
                                      <div style={{ display:"flex",flexWrap:"wrap",gap:"0.4rem" }}>
                                        {bens.map(b => {
                                          const ben = allBenefits.find(x=>x.key===b) || { icon:"⭐",label:b };
                                          return (
                                            <span key={b} style={{ fontSize:"0.78rem",background:"var(--blush-50)",color:"var(--blush-500)",borderRadius:20,padding:"4px 10px",border:"1px solid var(--blush-100)",display:"flex",alignItems:"center",gap:4 }}>
                                              {ben.icon} {ben.label}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : null;
                                })()}

                                {/* Notes */}
                                {card.notes && (
                                  <div style={{ marginBottom:"1rem",padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,fontSize:"0.82rem",color:"var(--text-soft)",lineHeight:1.5 }}>
                                    📝 {card.notes}
                                  </div>
                                )}

                                {/* Meta */}
                                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem",marginBottom:"1rem" }}>
                                  {[["Network",card.network],["Annual Fee",card.fee||"—"],["Limit",card.cardLimit?fmt(card.cardLimit):"—"],["Type",`${card.type} Card`]].map(([l,v])=>(
                                    <div key={l} style={{ background:"var(--warm-50)",borderRadius:10,padding:"0.6rem 0.75rem" }}>
                                      <div style={{ fontSize:"0.62rem",color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em" }}>{l}</div>
                                      <div style={{ fontSize:"0.88rem",fontWeight:600,color:"var(--text-dark)" }}>{v}</div>
                                    </div>
                                  ))}
                                </div>

                                <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
                                  <button className="btn btn-ghost btn-sm" onClick={()=>openEdit(card)}>✏️ Edit</button>
                                  <button className="btn btn-danger btn-sm" onClick={()=>deleteCard(card.id)}>🗑️ Remove</button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </>
      )}

      {/* PIN Modal */}
      {showPin && (
        <PinModal
          onSuccess={() => { setRevealed(p=>({...p,[showPin]:true})); setShowPin(null); }}
          onClose={() => setShowPin(null)}
        />
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">
                {editCard ? "Edit Card" : ["Card Details","Benefits","Review"][step-1]}
              </div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {/* Step dots */}
              <div style={{ display:"flex",gap:"0.4rem",justifyContent:"center",marginBottom:"1.25rem" }}>
                {[1,2,3].map(s=>(
                  <div key={s} style={{ height:6,borderRadius:3,transition:"all 0.3s",
                    width:s===step?28:8,
                    background:s<=step?"var(--blush-500)":"var(--warm-200)" }}/>
                ))}
              </div>

              {/* ── STEP 1: Details ── */}
              {step===1 && (
                <>
                  {/* Live card preview */}
                  <div style={{ marginBottom:"1.25rem",transform:"scale(0.9)",transformOrigin:"top center" }}>
                    <CardVisual card={formCard} revealed={false} isSelected={true} onRevealClick={()=>{}} />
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
                    <label className="form-label">Card Number (stored masked — no CVV)</label>
                    <input className="form-input" value={form.cardNumberMasked}
                      onChange={e=>setForm(p=>({...p,cardNumberMasked:e.target.value.replace(/\D/g,"").slice(0,16)}))}
                      placeholder="16-digit number" maxLength={16} inputMode="numeric" />
                    <div style={{ fontSize:"0.7rem",color:"var(--text-muted)",marginTop:3 }}>Only last 4 digits shown · PIN required to reveal</div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Valid From</label>
                      <input className="form-input" value={form.validFrom}
                        onChange={e=>setForm(p=>({...p,validFrom:e.target.value}))}
                        placeholder="MM/YY" maxLength={5} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Valid Thru</label>
                      <input className="form-input" value={form.validThru}
                        onChange={e=>setForm(p=>({...p,validThru:e.target.value}))}
                        placeholder="MM/YY" maxLength={5} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Limit (₹)</label>
                      <input type="number" className="form-input" value={form.cardLimit}
                        onChange={e=>setForm(p=>({...p,cardLimit:e.target.value}))} placeholder="e.g. 100000" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Annual Fee</label>
                      <input className="form-input" value={form.fee}
                        onChange={e=>setForm(p=>({...p,fee:e.target.value}))} placeholder="Lifetime Free" />
                    </div>
                  </div>
                  {/* Card color */}
                  <div className="form-group">
                    <label className="form-label">Card Color</label>
                    <div style={{ display:"flex",gap:"0.5rem",flexWrap:"wrap" }}>
                      {GRADIENTS.map(([g1,g2,name],i)=>(
                        <button key={i} title={name} onClick={()=>setForm(p=>({...p,gradient:String(i)}))}
                          style={{ width:36,height:36,borderRadius:10,background:`linear-gradient(135deg,${g1},${g2})`,
                            border:String(form.gradient)===String(i)?"3px solid var(--blush-500)":"3px solid transparent",
                            cursor:"pointer",transition:"all 0.15s",boxShadow:String(form.gradient)===String(i)?"0 4px 12px rgba(0,0,0,0.25)":"none" }}/>
                      ))}
                    </div>
                  </div>
                  {/* Text color */}
                  <div className="form-group">
                    <label className="form-label">Text Color on Card</label>
                    <div className="flex gap-sm">
                      {["white","dark"].map(tc=>(
                        <button key={tc} className={`chip ${form.textColor===tc?"selected":""}`}
                          onClick={()=>setForm(p=>({...p,textColor:tc}))}>
                          {tc==="white" ? "⬜ Light text" : "⬛ Dark text"}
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
                  <div style={{ display:"flex",flexDirection:"column",gap:"0.6rem",marginBottom:"1.25rem" }}>
                    {allBenefits.map(b => {
                      const sel = parseBenefits(form.benefits).includes(b.key);
                      return (
                        <button key={b.key} onClick={()=>toggleBenefit(b.key)}
                          style={{ display:"flex",alignItems:"center",gap:"0.75rem",padding:"0.75rem 1rem",borderRadius:12,
                            background:sel?"var(--blush-50)":"var(--warm-50)",
                            border:`1.5px solid ${sel?"var(--blush-300)":"var(--warm-200)"}`,
                            cursor:"pointer",textAlign:"left",transition:"all 0.15s",width:"100%" }}>
                          <span style={{ fontSize:"1.2rem" }}>{b.icon}</span>
                          <span style={{ fontFamily:"'Nunito',sans-serif",fontWeight:600,fontSize:"0.88rem",flex:1,
                            color:sel?"var(--blush-500)":"var(--text-dark)" }}>{b.label}</span>
                          <span>{sel?"✅":"○"}</span>
                        </button>
                      );
                    })}
                  </div>
                  {/* Add custom benefit */}
                  <div style={{ borderTop:"1px solid var(--warm-100)",paddingTop:"1rem",marginBottom:"1rem" }}>
                    <label className="form-label">Add Custom Benefit</label>
                    <div className="flex gap-sm">
                      <input className="form-input" value={customBenefit}
                        onChange={e=>setCustomBenefit(e.target.value)}
                        onKeyDown={e=>e.key==="Enter"&&addCustomBenefit()}
                        placeholder="e.g. Airport Transfer" style={{ flex:1 }} />
                      <button className="btn btn-ghost btn-sm" onClick={addCustomBenefit}>Add</button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-input" value={form.notes}
                      onChange={e=>setForm(p=>({...p,notes:e.target.value}))}
                      placeholder="Any important notes about this card..." rows={3} style={{ resize:"none" }}/>
                  </div>
                </>
              )}

              {/* ── STEP 3: Review ── */}
              {step===3 && (
                <>
                  <div style={{ marginBottom:"1.25rem",transform:"scale(0.9)",transformOrigin:"top center" }}>
                    <CardVisual card={formCard} revealed={false} isSelected={true} onRevealClick={()=>{}} />
                  </div>
                  {parseBenefits(form.benefits).length > 0 && (
                    <div style={{ marginBottom:"1rem" }}>
                      <div style={{ fontSize:"0.68rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:"0.5rem" }}>Selected Benefits</div>
                      <div style={{ display:"flex",flexWrap:"wrap",gap:"0.4rem" }}>
                        {parseBenefits(form.benefits).map(b => {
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
                    <div style={{ padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,fontSize:"0.82rem",color:"var(--text-soft)" }}>
                      📝 {form.notes}
                    </div>
                  )}
                </>
              )}

              {/* Navigation */}
              <div className="flex gap-sm" style={{ justifyContent:"space-between",marginTop:"1rem" }}>
                {step>1 ? (
                  <button className="btn btn-ghost" onClick={()=>setStep(s=>s-1)}>← Back</button>
                ) : (
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                )}
                {step<3 ? (
                  <button className="btn btn-primary" onClick={()=>setStep(s=>s+1)}
                    disabled={step===1&&!form.name}>
                    Next →
                  </button>
                ) : (
                  <button className="btn btn-primary" onClick={saveCard}>
                    💳 {editCard?"Update Card":"Save Card"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast success">💳 {toast}</div>
        </div>
      )}
    </div>
  );
}
