import { useState, useEffect, useRef } from "react";
import { confirmDialog } from "../lib/ui";
import { Icon } from "../components/Icons";

const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const CATEGORIES = ["Social Media","Banking","Shopping","Email","Streaming","Work","Wifi","Other"];
const HDR        = { "Content-Type": "application/json" };

const CAT_ICONS = {
  "Social Media": "📱", Banking: "🏦", Shopping: "🛍️", Email: "📧",
  Streaming: "🎬", Work: "💼", Wifi: "📶", Other: "🔐",
};

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes pwdEntryIn {
    from { opacity:0; transform:translateX(-14px) scale(0.97); }
    to   { opacity:1; transform:translateX(0) scale(1); }
  }
  @keyframes pwdEntryShake {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-8px) rotate(-0.4deg); }
    30%      { transform:translateX(8px)  rotate(0.4deg); }
    50%      { transform:translateX(-5px); }
    70%      { transform:translateX(5px); }
  }
  @keyframes pwdEntryDissolve {
    from { opacity:1; transform:scale(1); max-height:140px; }
    to   { opacity:0; transform:scale(0.93) translateX(-6px); max-height:0; padding:0; overflow:hidden; }
  }
  @keyframes copyFlash {
    0%   { background:var(--sage-light); color:var(--sage-deep); transform:scale(1.08); }
    60%  { background:var(--sage-light); color:var(--sage-deep); transform:scale(1); }
    100% { background:transparent; color:var(--text-soft); }
  }
  @keyframes eyeSpinIn {
    from { transform:rotate(-90deg) scale(0.7); opacity:0; }
    to   { transform:rotate(0deg) scale(1); opacity:1; }
  }
  @keyframes pwdTextReveal {
    from { opacity:0; transform:translateY(-4px); filter:blur(3px); }
    to   { opacity:1; transform:translateY(0); filter:blur(0); }
  }
  @keyframes catLabelIn {
    from { opacity:0; transform:translateX(-10px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes catCardIn {
    from { opacity:0; transform:translateY(14px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes searchFocus {
    from { box-shadow:0 2px 12px rgba(0,0,0,0.06); }
    to   { box-shadow:0 4px 20px rgba(196,31,96,0.12), 0 0 0 3px rgba(236,89,148,0.08); }
  }
  @keyframes newEntrySpringIn {
    from { opacity:0; transform:translateY(-12px) scale(0.95); }
    60%  { transform:translateY(2px) scale(1.01); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
`;

function injectStyles() {
  if (!document.getElementById("pwd-anim-styles")) {
    const s = document.createElement("style");
    s.id = "pwd-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Password row ── */
function PwdRow({ item, idx, onEdit, onDelete, isNew }) {
  const [showPwd, setShowPwd]   = useState(false);
  const [eyeAnim, setEyeAnim]   = useState(false);
  const [copiedU,  setCopiedU]  = useState(false);
  const [copiedP,  setCopiedP]  = useState(false);
  const [deleting, setDeleting] = useState(false);

  const toggleShow = () => {
    setEyeAnim(true);
    setTimeout(()=>setEyeAnim(false), 350);
    setShowPwd(p=>!p);
  };

  const copyText = (text, which) => {
    navigator.clipboard.writeText(text).then(()=>{
      if (which==="u") { setCopiedU(true); setTimeout(()=>setCopiedU(false),2000); }
      else             { setCopiedP(true); setTimeout(()=>setCopiedP(false),2000); }
    });
  };

  const handleDelete = () => {
    setDeleting(true);
    setTimeout(()=>onDelete(item.id), 580);
  };

  return (
    <div
      style={{
        padding:"1rem 1.25rem",
        overflow:"hidden",
        animation: deleting
          ? "pwdEntryShake 0.3s ease, pwdEntryDissolve 0.35s ease 0.28s forwards"
          : isNew
            ? "newEntrySpringIn 0.48s cubic-bezier(0.34,1.56,0.64,1) both"
            : `pwdEntryIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${0.04+idx*0.06}s both`,
        transition:"background 0.15s ease",
      }}
      onMouseEnter={e=>e.currentTarget.style.background="rgba(253,232,240,0.2)"}
      onMouseLeave={e=>e.currentTarget.style.background="transparent"}
    >
      {/* Title row */}
      <div className="flex justify-between items-center" style={{marginBottom:"0.5rem"}}>
        <div style={{fontWeight:700,fontSize:"0.95rem",display:"flex",alignItems:"center",gap:"0.4rem"}}>
          <span style={{fontSize:"0.9rem"}}>{CAT_ICONS[item.category]||"🔐"}</span>
          {item.title}
        </div>
        <div className="flex gap-sm">
          <button
            className="btn btn-ghost btn-sm btn-icon"
            onClick={()=>onEdit(item)}
            style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}
            onMouseEnter={e=>e.currentTarget.style.transform="scale(1.12) rotate(-3deg)"}
            onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
          >
            <Icon.Edit size={14}/>
          </button>
          <button
            className="btn btn-danger btn-sm btn-icon"
            onClick={handleDelete}
            disabled={deleting}
            style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}
            onMouseEnter={e=>e.currentTarget.style.transform="scale(1.12) rotate(3deg)"}
            onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
          >
            <Icon.Trash size={14}/>
          </button>
        </div>
      </div>

      {/* Username */}
      {item.username && (
        <div className="flex items-center gap-sm" style={{marginBottom:"0.4rem"}}>
          <Icon.User size={13} style={{color:"var(--text-muted)",flexShrink:0}}/>
          <span className="text-sm text-soft" style={{flex:1,wordBreak:"break-all"}}>{item.username}</span>
          <button
            onClick={()=>copyText(item.username,"u")}
            style={{
              padding:"0.2rem 0.55rem",fontSize:"0.7rem",borderRadius:7,
              border:`1px solid ${copiedU?"var(--sage)":"var(--warm-200)"}`,
              cursor:"pointer",
              fontFamily:"'Nunito Variable',sans-serif",fontWeight:600,
              animation:copiedU?"copyFlash 0.6s ease":"none",
              background:copiedU?"var(--sage-light)":"white",
              color:copiedU?"var(--sage-deep)":"var(--text-soft)",
              transition:"border-color 0.2s ease",
            }}
          >
            {copiedU?"✓ Copied":"Copy"}
          </button>
        </div>
      )}

      {/* Password */}
      <div className="flex items-center gap-sm">
        <Icon.Lock size={13} style={{color:"var(--text-muted)",flexShrink:0}}/>
        <span
          className="text-sm"
          style={{
            flex:1,fontFamily:"monospace",wordBreak:"break-all",
            animation: showPwd ? "pwdTextReveal 0.3s ease both" : "none",
          }}
        >
          {showPwd ? item.password : "•".repeat(Math.min(item.password?.length||8,16))}
        </span>
        <button
          className="btn btn-ghost btn-sm btn-icon"
          onClick={toggleShow}
          style={{
            transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)",
          }}
        >
          <div style={{animation:eyeAnim?"eyeSpinIn 0.35s ease":"none"}}>
            {showPwd ? <Icon.EyeOff size={14}/> : <Icon.Eye size={14}/>}
          </div>
        </button>
        <button
          onClick={()=>copyText(item.password,"p")}
          style={{
            padding:"0.2rem 0.55rem",fontSize:"0.7rem",borderRadius:7,
            border:`1px solid ${copiedP?"var(--sage)":"var(--warm-200)"}`,
            cursor:"pointer",
            fontFamily:"'Nunito Variable',sans-serif",fontWeight:600,
            animation:copiedP?"copyFlash 0.6s ease":"none",
            background:copiedP?"var(--sage-light)":"white",
            color:copiedP?"var(--sage-deep)":"var(--text-soft)",
            transition:"border-color 0.2s ease",
          }}
        >
          {copiedP?"✓ Copied":"Copy"}
        </button>
      </div>

      {/* Notes */}
      {item.notes && (
        <div className="text-sm text-soft" style={{marginTop:"0.5rem",padding:"0.4rem 0.6rem",background:"var(--warm-50)",borderRadius:8}}>
          {item.notes}
        </div>
      )}
    </div>
  );
}

export default function Passwords() {
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [search, setSearch]     = useState("");
  const [form, setForm]         = useState({ title:"", username:"", password:"", category:"Other", notes:"" });
  const [toast, setToast]       = useState(null);
  const [mounted, setMounted]   = useState(false);
  const [newItemId, setNewItemId] = useState(null);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),2500); };

  useEffect(()=>{
    fetch(`${API_URL}/passwords`,{headers:HDR})
      .then(r=>r.ok?r.json():[])
      .then(d=>{ if(Array.isArray(d)) setItems(d); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[]);

  const openAdd=()=>{
    setForm({title:"",username:"",password:"",category:"Other",notes:""});
    setEditItem(null); setModal(true);
  };

  const openEdit=(item)=>{
    setForm({title:item.title,username:item.username||"",password:item.password,category:item.category||"Other",notes:item.notes||""});
    setEditItem(item.id); setModal(true);
  };

  const handleSave=async()=>{
    if(!form.title||!form.password) return;
    try{
      if(editItem){
        const res=await fetch(`${API_URL}/passwords/${editItem}`,{method:"PUT",headers:HDR,body:JSON.stringify(form)});
        const saved=await res.json();
        setItems(prev=>prev.map(i=>i.id===editItem?saved:i));
      } else {
        const res=await fetch(`${API_URL}/passwords`,{method:"POST",headers:HDR,body:JSON.stringify(form)});
        const saved=await res.json();
        setItems(prev=>[saved,...prev]);
        setNewItemId(saved.id);
        setTimeout(()=>setNewItemId(null),700);
      }
    }catch{}
    setModal(false);
    showToast(editItem?"Updated! 🔐":"Saved securely! 🔐");
  };

  const handleDelete=async(id)=>{
    if (!(await confirmDialog({ title:"Delete this saved password?", message:"It will be gone for good — make sure you have it somewhere else.", confirmLabel:"Delete", danger:true }))) return;
    try{ await fetch(`${API_URL}/passwords/${id}`,{method:"DELETE",headers:HDR}); }catch{}
    setTimeout(()=>setItems(prev=>prev.filter(i=>i.id!==id)),600);
    showToast("Deleted");
  };

  const filtered = items.filter(i=>
    i.title?.toLowerCase().includes(search.toLowerCase())||
    i.username?.toLowerCase().includes(search.toLowerCase())||
    i.category?.toLowerCase().includes(search.toLowerCase())
  );

  const grouped = CATEGORIES.reduce((acc,cat)=>{
    const catItems=filtered.filter(i=>i.category===cat);
    if(catItems.length>0) acc[cat]=catItems;
    return acc;
  },{});

  let groupIdx = 0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div style={{animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
          <h1 className="page-title">
            <Icon.Lock size={26} style={{verticalAlign:"middle",marginRight:8,color:"var(--blush-400)"}}/>
            <em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Passwords</em>
          </h1>
          <p className="page-subtitle">Your private vault · {items.length} saved</p>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={openAdd}
          style={{animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.2s both":"none"}}
        >
          <Icon.Plus size={14}/> Add
        </button>
      </div>

      {/* ── Search ── */}
      <div
        className="card"
        style={{
          padding:"0.75rem 1rem", marginBottom:"1.25rem",
          display:"flex", alignItems:"center", gap:"0.75rem",
          transition:"all 0.25s cubic-bezier(0.34,1.56,0.64,1)",
          boxShadow: searchFocused
            ? "0 4px 20px rgba(196,31,96,0.12), 0 0 0 3px rgba(236,89,148,0.08)"
            : "var(--shadow-sm)",
          animation:mounted?"catCardIn 0.45s ease 0.1s both":"none",
        }}
      >
        <Icon.Search size={16} style={{color:searchFocused?"var(--blush-400)":"var(--text-muted)",flexShrink:0,transition:"color 0.2s ease"}}/>
        <input
          className="form-input"
          style={{border:"none",padding:0,background:"transparent",fontSize:"16px",flex:1,outline:"none"}}
          placeholder="Search passwords..."
          value={search}
          onChange={e=>setSearch(e.target.value)}
          onFocus={()=>setSearchFocused(true)}
          onBlur={()=>setSearchFocused(false)}
        />
        {search && (
          <button
            onClick={()=>setSearch("")}
            style={{
              background:"var(--warm-100)",border:"none",cursor:"pointer",
              color:"var(--text-muted)",borderRadius:"50%",
              width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:"0.7rem",transition:"all 0.15s cubic-bezier(0.34,1.56,0.64,1)",
            }}
            onMouseEnter={e=>e.currentTarget.style.transform="scale(1.1) rotate(90deg)"}
            onMouseLeave={e=>e.currentTarget.style.transform="scale(1) rotate(0deg)"}
          >✕</button>
        )}
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}>
          <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
        </div>
      ) : items.length===0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon anim-float"><Icon.Lock/></div>
            <div className="empty-state-text">No passwords saved</div>
            <div className="empty-state-sub">Tap + to add your first</div>
          </div>
        </div>
      ) : filtered.length===0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon anim-float"><Icon.Search/></div>
            <div className="empty-state-text">No results for "{search}"</div>
          </div>
        </div>
      ) : (
        Object.entries(grouped).map(([cat, catItems]) => {
          const catDelay = `${0.08 + groupIdx++ * 0.07}s`;
          return (
            <div key={cat} style={{marginBottom:"1.25rem"}}>
              {/* Category label */}
              <div style={{
                display:"flex", alignItems:"center", gap:"0.5rem",
                padding:"0 0.25rem 0.5rem",
                animation:mounted?`catLabelIn 0.4s cubic-bezier(0.0,0.0,0.2,1) ${catDelay} both`:"none",
              }}>
                <span style={{fontSize:"0.9rem"}}>{CAT_ICONS[cat]||"🔐"}</span>
                <span style={{fontSize:"0.72rem",fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em"}}>
                  {cat}
                </span>
                <div style={{
                  flex:1,height:1,
                  background:`linear-gradient(to right,var(--warm-200),transparent)`,
                  animation:mounted?`homeDividerIn 0.5s ease ${catDelay} both`:"none",
                }}/>
                <span style={{fontSize:"0.68rem",color:"var(--text-muted)",background:"var(--warm-100)",borderRadius:20,padding:"1px 7px"}}>
                  {catItems.length}
                </span>
              </div>

              {/* Category card */}
              <div
                className="card"
                style={{
                  padding:0, overflow:"hidden",
                  animation:mounted?`catCardIn 0.45s cubic-bezier(0.34,1.56,0.64,1) ${catDelay} both`:"none",
                }}
              >
                {catItems.map((item,idx)=>(
                  <div
                    key={item.id}
                    style={{borderBottom:idx<catItems.length-1?"1px solid var(--warm-100)":"none"}}
                  >
                    <PwdRow
                      item={item}
                      idx={idx}
                      onEdit={openEdit}
                      onDelete={handleDelete}
                      isNew={item.id===newItemId}
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}

      {/* ── Add/Edit Modal ── */}
      {modal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editItem?"Edit Password":"Add Password"}</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-row" key="titlecat">
                  <div className="form-group">
                    <label className="form-label">Title</label>
                    <input className="form-input" value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="Gmail, Netflix..." autoFocus/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>
                      {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>,
                <div className="form-group" key="user">
                  <label className="form-label">Username / Email</label>
                  <input className="form-input" value={form.username} onChange={e=>setForm(p=>({...p,username:e.target.value}))} placeholder="username or email"/>
                </div>,
                <div className="form-group" key="pwd">
                  <label className="form-label">Password</label>
                  <input className="form-input" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))} placeholder="password"/>
                </div>,
                <div className="form-group" key="notes">
                  <label className="form-label">Notes (optional)</label>
                  <input className="form-input" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="any extra info..."/>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"0.5rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleSave}>{editItem?"Update":"Save"}</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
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