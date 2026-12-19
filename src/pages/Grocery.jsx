import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const CATEGORIES = ["Vegetables","Fruits","Dairy","Grains","Meat","Snacks","Beverages","Cleaning","Personal Care","Other"];
const HDR        = { "Content-Type": "application/json" };

/* ── Category emoji map ── */
const CAT_EMOJI = {
  Vegetables:"🥦", Fruits:"🍎", Dairy:"🥛", Grains:"🌾",
  Meat:"🥩", Snacks:"🍿", Beverages:"🧃", Cleaning:"🧹",
  "Personal Care":"🪥", Other:"🛒",
};

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes groceryItemIn {
    from { opacity:0; transform:translateX(-16px) scale(0.96); }
    to   { opacity:1; transform:translateX(0) scale(1); }
  }
  @keyframes groceryItemOut {
    from { opacity:1; transform:scale(1);    max-height:60px; }
    to   { opacity:0; transform:scale(0.88) translateX(-10px); max-height:0; padding:0; margin:0; overflow:hidden; }
  }
  @keyframes checkBounce {
    0%   { transform:scale(1); }
    25%  { transform:scale(0.75); }
    55%  { transform:scale(1.28); box-shadow:0 0 0 6px rgba(106,154,132,0.2); }
    80%  { transform:scale(0.94); }
    100% { transform:scale(1); }
  }
  @keyframes uncheckBounce {
    0%   { transform:scale(1); }
    30%  { transform:scale(1.22); }
    60%  { transform:scale(0.88); }
    100% { transform:scale(1); }
  }
  @keyframes itemShake {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-8px) rotate(-0.5deg); }
    30%      { transform:translateX(8px)  rotate(0.5deg); }
    50%      { transform:translateX(-5px); }
    70%      { transform:translateX(5px); }
  }
  @keyframes itemDissolve {
    from { opacity:1; transform:scale(1);    max-height:60px; }
    to   { opacity:0; transform:scale(0.9) translateX(8px); max-height:0; padding:0; margin:0; overflow:hidden; }
  }
  @keyframes progressFill {
    from { width:0%; }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes groceryCardIn {
    from { opacity:0; transform:translateY(16px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes chipStaggerIn {
    from { opacity:0; transform:scale(0.8) translateY(4px); }
    to   { opacity:1; transform:scale(1) translateY(0); }
  }
  @keyframes addedFlash {
    0%   { background:rgba(106,154,132,0.15); }
    100% { background:transparent; }
  }
  @keyframes clearStagger {
    from { opacity:1; max-height:60px; }
    to   { opacity:0; max-height:0; padding:0; margin:0; overflow:hidden; transform:translateX(20px); }
  }
`;

function injectStyles() {
  if (!document.getElementById("grocery-anim-styles")) {
    const s = document.createElement("style");
    s.id = "grocery-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Animated progress bar ── */
function GroceryProgress({ pct, mounted }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!mounted) return;
    const t = setTimeout(() => setWidth(pct), 100);
    return () => clearTimeout(t);
  }, [pct, mounted]);

  return (
    <div className="progress-bar">
      <div
        className="progress-fill sage"
        style={{
          width: `${width}%`,
          transition: "width 1.1s cubic-bezier(0.77,0,0.175,1)",
          position:"relative", overflow:"hidden",
        }}
      >
        <div style={{
          position:"absolute", top:0, left:"-60%", bottom:0, width:"50%",
          background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)",
          animation:"shimmerSlide 2.5s ease infinite",
        }}/>
      </div>
    </div>
  );
}

/* ── Grocery Item ── */
function GItem({ item, onToggle, onDelete, animDelay = "0s", isNew = false }) {
  const [checking, setChecking]   = useState(false);
  const [deleting, setDeleting]   = useState(false);
  const [justAdded, setJustAdded] = useState(isNew);

  useEffect(() => {
    if (isNew) { const t = setTimeout(() => setJustAdded(false), 800); return () => clearTimeout(t); }
  }, [isNew]);

  const handleToggle = () => {
    setChecking(true);
    setTimeout(() => setChecking(false), 450);
    onToggle(item.id);
  };

  const handleDelete = () => {
    setDeleting(true);
    setTimeout(() => onDelete(item.id), 580);
  };

  return (
    <div
      className="flex items-center gap-sm"
      style={{
        padding:"0.65rem 0.5rem",
        borderRadius:10,
        overflow:"hidden",
        animation: deleting
          ? "itemShake 0.3s ease, itemDissolve 0.32s ease 0.28s forwards"
          : `groceryItemIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${animDelay} both`,
        ...(justAdded ? { animation:`addedFlash 0.7s ease both` } : {}),
        transition:"background 0.2s ease",
      }}
    >
      {/* Checkbox */}
      <button
        onClick={handleToggle}
        style={{
          width:22, height:22, borderRadius:"50%", flexShrink:0,
          border: item.checked ? "none" : "2px solid var(--warm-200)",
          background: item.checked ? "var(--sage)" : "white",
          cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center",
          color:"white",
          transition:"background 0.2s ease, border-color 0.2s ease",
          animation: checking
            ? item.checked
              ? "uncheckBounce 0.4s cubic-bezier(0.34,1.56,0.64,1)"
              : "checkBounce 0.42s cubic-bezier(0.34,1.56,0.64,1)"
            : "none",
        }}
      >
        {item.checked && <Icon.Check size={12}/>}
      </button>

      {/* Emoji category dot */}
      <span style={{
        fontSize:"1rem", flexShrink:0,
        opacity: item.checked ? 0.45 : 1,
        transition:"opacity 0.25s ease",
      }}>
        {CAT_EMOJI[item.category]||"🛒"}
      </span>

      {/* Item info */}
      <div style={{ flex:1, minWidth:0 }}>
        <span
          className={`text-sm fw-600 ${item.checked?"text-soft":""}`}
          style={{
            textDecoration: item.checked ? "line-through" : "none",
            transition:"color 0.25s ease, text-decoration 0.25s ease",
          }}
        >
          {item.name}
        </span>
        {item.qty && (
          <span className="text-sm text-soft"> · {item.qty}</span>
        )}
      </div>

      <span
        className={`badge ${item.addedBy==="Vikas"?"badge-pink":"badge-mauve"}`}
        style={{ fontSize:"0.7rem", flexShrink:0 }}
      >
        {item.addedBy}
      </span>

      <button
        className="btn btn-icon btn-ghost btn-sm"
        onClick={handleDelete}
        disabled={deleting}
        style={{ flexShrink:0 }}
      >
        <Icon.Trash size={13}/>
      </button>
    </div>
  );
}

export default function Grocery() {
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [filterCat, setFilterCat] = useState("all");
  const [form, setForm]         = useState({name:"",category:"Vegetables",qty:"",addedBy:"Varsha"});
  const [toast, setToast]       = useState(null);
  const [mounted, setMounted]   = useState(false);
  const [newItemId, setNewItemId] = useState(null);
  const [clearingIds, setClearingIds] = useState([]);

  useEffect(() => { injectStyles(); setMounted(true); }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/grocery`,{headers:HDR})
      .then(r=>r.ok?r.json():[])
      .then(d=>{ if(Array.isArray(d)) setItems(d); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  }, []);

  const safe     = Array.isArray(items) ? items : [];
  const filtered = filterCat==="all" ? safe : safe.filter(i=>i.category===filterCat);
  const unchecked = filtered.filter(i=>!i.checked);
  const checked   = filtered.filter(i=>i.checked);
  const total     = safe.length;
  const done      = safe.filter(i=>i.checked).length;
  const categories = [...new Set(safe.map(i=>i.category))];
  const pct = total > 0 ? Math.round((done/total)*100) : 0;

  const add = async () => {
    if (!form.name.trim()) return;
    const p = {...form, checked:false};
    let saved = null;
    try {
      const r = await fetch(`${API_URL}/grocery`,{method:"POST",headers:HDR,body:JSON.stringify(p)});
      saved = r.ok ? await r.json() : null;
    } catch {}
    const newItem = saved||{...p,id:Date.now()};
    setItems(prev=>[...prev, newItem]);
    setNewItemId(newItem.id);
    setTimeout(()=>setNewItemId(null), 900);
    setModal(false);
    setForm({name:"",category:"Vegetables",qty:"",addedBy:"Varsha"});
    showToast("Added to list! 🛒");
  };

  const toggle = async (id) => {
    try { await fetch(`${API_URL}/grocery/${id}/toggle`,{method:"PATCH",headers:HDR}); } catch {}
    setItems(prev=>prev.map(i=>i.id===id?{...i,checked:!i.checked}:i));
  };

  const del = async (id) => {
    try { await fetch(`${API_URL}/grocery/${id}`,{method:"DELETE",headers:HDR}); } catch {}
    setItems(prev=>prev.filter(i=>i.id!==id));
  };

  const clearDone = async () => {
    const doneIds = safe.filter(i=>i.checked).map(i=>i.id);
    // Stagger-dissolve all done items
    setClearingIds(doneIds);
    setTimeout(async () => {
      try { await fetch(`${API_URL}/grocery/clear-checked`,{method:"DELETE",headers:HDR}); } catch {}
      setItems(prev=>prev.filter(i=>!i.checked));
      setClearingIds([]);
      showToast("Cleared done items! ✨");
    }, 500);
  };

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div style={{ animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both" }}>
          <h1 className="page-title">
            <Icon.ShoppingCart size={28} style={{verticalAlign:"middle",marginRight:8,color:"var(--blush-400)"}}/>
            <em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Grocery List</em>
          </h1>
          <p className="page-subtitle">{done}/{total} items picked</p>
        </div>
        <div
          className="flex gap-sm"
          style={{ animation: mounted ? "dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.2s both" : "none" }}
        >
          {done > 0 && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={clearDone}
              style={{ transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}
            >
              <Icon.Trash size={14}/> Clear Done
            </button>
          )}
          <button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}>
            <Icon.Plus size={14}/> Add Item
          </button>
        </div>
      </div>

      {/* ── Progress bar ── */}
      {total > 0 && (
        <div
          className="card"
          style={{
            marginBottom:"1.5rem", padding:"1.25rem",
            animation: mounted ? "groceryCardIn 0.45s ease 0.1s both" : "none",
          }}
        >
          <div className="flex justify-between mb-sm">
            <span className="text-sm fw-600">Shopping Progress</span>
            <span className="text-sm text-soft" style={{ fontFamily:"'Fraunces Variable',serif", fontSize:"1rem", color:"var(--sage-deep)" }}>
              {pct}%
            </span>
          </div>
          <GroceryProgress pct={pct} mounted={mounted} />
          {pct === 100 && (
            <div style={{
              textAlign:"center", marginTop:"0.6rem", fontSize:"0.85rem",
              color:"var(--sage-deep)", fontWeight:600,
              animation:"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
            }}>
              🎉 All done! Great shopping trip!
            </div>
          )}
        </div>
      )}

      {/* ── Category chips ── */}
      <div className="flex gap-sm mb-md" style={{flexWrap:"wrap"}}>
        {["all",...categories].map((c,i)=>(
          <button
            key={c}
            className={`chip ${filterCat===c?"selected":""}`}
            onClick={()=>setFilterCat(c)}
            style={{
              animation: mounted ? `chipStaggerIn 0.35s cubic-bezier(0.34,1.56,0.64,1) ${i*0.04}s both` : "none",
            }}
          >
            {c==="all" ? "All" : `${CAT_EMOJI[c]||"🛒"} ${c}`}
          </button>
        ))}
      </div>

      {/* ── Lists ── */}
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}>
          <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
        </div>
      ) : (
        <>
          {/* Unchecked items */}
          {unchecked.length > 0 && (
            <div
              className="card"
              style={{
                marginBottom:"1rem",
                animation: mounted ? "groceryCardIn 0.45s ease 0.2s both" : "none",
              }}
            >
              <div className="card-title">
                <Icon.ShoppingCart/> To Buy ({unchecked.length})
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:"0.5rem"}}>
                {unchecked.map((item,idx)=>(
                  <GItem
                    key={item.id}
                    item={item}
                    onToggle={toggle}
                    onDelete={del}
                    animDelay={`${idx*0.045}s`}
                    isNew={item.id===newItemId}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Checked items */}
          {checked.length > 0 && (
            <div
              className="card"
              style={{
                animation: mounted ? "groceryCardIn 0.45s ease 0.28s both" : "none",
              }}
            >
              <div className="card-title" style={{color:"var(--text-soft)"}}>
                <Icon.CheckCircle/> Done ({checked.length})
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:"0.5rem",opacity:0.65}}>
                {checked.map((item,idx)=>(
                  clearingIds.includes(item.id) ? (
                    /* Staggered dissolve on clear */
                    <div
                      key={item.id}
                      style={{
                        animation:`clearStagger 0.35s ease ${idx*0.05}s forwards`,
                        overflow:"hidden",
                      }}
                    >
                      <GItem item={item} onToggle={()=>{}} onDelete={()=>{}} animDelay="0s"/>
                    </div>
                  ) : (
                    <GItem
                      key={item.id}
                      item={item}
                      onToggle={toggle}
                      onDelete={del}
                      animDelay={`${idx*0.04}s`}
                    />
                  )
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {safe.length === 0 && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon anim-float">
                  <Icon.ShoppingCart/>
                </div>
                <div className="empty-state-text">List is empty</div>
                <div className="empty-state-sub">Add items and shop together! 🛒</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Add Item Modal ── */}
      {modal && (
        <div
          className="modal-overlay"
          style={{ animation:"overlayIn 0.2s ease both" }}
          onClick={()=>setModal(false)}
        >
          <div
            className="modal"
            style={{ animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both" }}
            onClick={e=>e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title">Add to Grocery</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="name">
                  <label className="form-label">Item Name</label>
                  <input
                    className="form-input"
                    value={form.name}
                    onChange={e=>setForm(p=>({...p,name:e.target.value}))}
                    placeholder="What do you need?"
                    autoFocus
                    onKeyDown={e=>e.key==="Enter"&&add()}
                  />
                </div>,

                <div className="form-row" key="catqty">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>
                      {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input className="form-input" value={form.qty} onChange={e=>setForm(p=>({...p,qty:e.target.value}))} placeholder="500g, 2 pcs..."/>
                  </div>
                </div>,

                <div className="form-group" key="by">
                  <label className="form-label">Added by</label>
                  <div className="flex gap-sm">
                    <button className={`chip ${form.addedBy==="Vikas"?"selected":""}`} onClick={()=>setForm(p=>({...p,addedBy:"Vikas"}))}>Vikas</button>
                    <button className={`chip ${form.addedBy==="Varsha"?"selected":""}`} onClick={()=>setForm(p=>({...p,addedBy:"Varsha"}))}>Varsha</button>
                  </div>
                </div>,

                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"1rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={add}>Add Item</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{ animation:`formFieldIn 0.35s ease ${0.08+i*0.07}s both` }}>
                  {field}
                </div>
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