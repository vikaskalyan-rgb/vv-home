import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const CATEGORIES = ["Social Media","Banking","Shopping","Email","Streaming","Work","Wifi","Other"];
const HDR        = { "Content-Type": "application/json" };

export default function Passwords() {
  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [search, setSearch]     = useState("");
  const [showPwd, setShowPwd]   = useState({});
  const [copied, setCopied]     = useState(null);
  const [form, setForm]         = useState({ title:"", username:"", password:"", category:"Other", notes:"" });
  const [toast, setToast]       = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  useEffect(() => {
    fetch(`${API_URL}/passwords`, { headers: HDR })
      .then(r => r.ok ? r.json() : [])
      .then(d => { if (Array.isArray(d)) setItems(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const openAdd = () => {
    setForm({ title:"", username:"", password:"", category:"Other", notes:"" });
    setEditItem(null);
    setModal(true);
  };

  const openEdit = (item) => {
    setForm({ title:item.title, username:item.username||"", password:item.password, category:item.category||"Other", notes:item.notes||"" });
    setEditItem(item.id);
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.password) return;
    try {
      if (editItem) {
        const res = await fetch(`${API_URL}/passwords/${editItem}`, { method:"PUT", headers:HDR, body:JSON.stringify(form) });
        const saved = await res.json();
        setItems(prev => prev.map(i => i.id === editItem ? saved : i));
      } else {
        const res = await fetch(`${API_URL}/passwords`, { method:"POST", headers:HDR, body:JSON.stringify(form) });
        const saved = await res.json();
        setItems(prev => [saved, ...prev]);
      }
    } catch {}
    setModal(false);
    showToast(editItem ? "Updated!" : "Saved!");
  };

  const handleDelete = async (id) => {
    try { await fetch(`${API_URL}/passwords/${id}`, { method:"DELETE", headers:HDR }); } catch {}
    setItems(prev => prev.filter(i => i.id !== id));
    showToast("Deleted");
  };

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key); setTimeout(() => setCopied(null), 2000);
    });
  };

  const filtered = items.filter(i =>
    i.title?.toLowerCase().includes(search.toLowerCase()) ||
    i.username?.toLowerCase().includes(search.toLowerCase()) ||
    i.category?.toLowerCase().includes(search.toLowerCase())
  );

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const catItems = filtered.filter(i => i.category === cat);
    if (catItems.length > 0) acc[cat] = catItems;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Lock size={26} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Passwords</em>
          </h1>
          <p className="page-subtitle">Your private vault · {items.length} saved</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openAdd}><Icon.Plus size={14} /> Add</button>
      </div>

      <div className="card" style={{ padding:"0.75rem 1rem", marginBottom:"1.25rem", display:"flex", alignItems:"center", gap:"0.75rem" }}>
        <Icon.Search size={16} style={{ color:"var(--text-muted)", flexShrink:0 }} />
        <input className="form-input" style={{ border:"none", padding:0, background:"transparent", fontSize:"16px", flex:1, outline:"none" }}
          placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        {search && <button onClick={() => setSearch("")} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--text-muted)" }}>✕</button>}
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
        </div>
      ) : items.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="empty-state-icon"><Icon.Lock /></div><div className="empty-state-text">No passwords saved</div><div className="empty-state-sub">Tap + to add your first</div></div></div>
      ) : filtered.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="empty-state-icon"><Icon.Search /></div><div className="empty-state-text">No results for "{search}"</div></div></div>
      ) : (
        Object.entries(grouped).map(([cat, catItems]) => (
          <div key={cat} style={{ marginBottom:"1.25rem" }}>
            <div style={{ fontSize:"0.72rem", fontWeight:700, color:"var(--text-muted)", textTransform:"uppercase", letterSpacing:"0.1em", padding:"0 0.25rem 0.5rem" }}>{cat}</div>
            <div className="card" style={{ padding:0, overflow:"hidden" }}>
              {catItems.map((item, idx) => (
                <div key={item.id} style={{ padding:"1rem 1.25rem", borderBottom: idx < catItems.length-1 ? "1px solid var(--warm-100)" : "none" }}>
                  <div className="flex justify-between items-center" style={{ marginBottom:"0.5rem" }}>
                    <div style={{ fontWeight:700, fontSize:"0.95rem" }}>{item.title}</div>
                    <div className="flex gap-sm">
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEdit(item)}><Icon.Edit size={14} /></button>
                      <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(item.id)}><Icon.Trash size={14} /></button>
                    </div>
                  </div>
                  {item.username && (
                    <div className="flex items-center gap-sm" style={{ marginBottom:"0.4rem" }}>
                      <Icon.User size={13} style={{ color:"var(--text-muted)", flexShrink:0 }} />
                      <span className="text-sm text-soft" style={{ flex:1, wordBreak:"break-all" }}>{item.username}</span>
                      <button className="btn btn-ghost btn-sm" style={{ padding:"0.2rem 0.5rem", fontSize:"0.7rem" }} onClick={() => copyText(item.username, `u${item.id}`)}>
                        {copied===`u${item.id}` ? "✓ Copied" : "Copy"}
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-sm">
                    <Icon.Lock size={13} style={{ color:"var(--text-muted)", flexShrink:0 }} />
                    <span className="text-sm" style={{ flex:1, fontFamily:"monospace", wordBreak:"break-all" }}>
                      {showPwd[item.id] ? item.password : "•".repeat(Math.min(item.password?.length||8, 16))}
                    </span>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setShowPwd(p => ({ ...p, [item.id]:!p[item.id] }))}>
                      {showPwd[item.id] ? <Icon.EyeOff size={14} /> : <Icon.Eye size={14} />}
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ padding:"0.2rem 0.5rem", fontSize:"0.7rem" }} onClick={() => copyText(item.password, `p${item.id}`)}>
                      {copied===`p${item.id}` ? "✓ Copied" : "Copy"}
                    </button>
                  </div>
                  {item.notes && (
                    <div className="text-sm text-soft" style={{ marginTop:"0.5rem", padding:"0.4rem 0.6rem", background:"var(--warm-50)", borderRadius:8 }}>{item.notes}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {modal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editItem ? "Edit Password" : "Add Password"}</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={form.title} onChange={e => setForm(p=>({...p,title:e.target.value}))} placeholder="Gmail, Netflix..." autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category} onChange={e => setForm(p=>({...p,category:e.target.value}))}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Username / Email</label>
                <input className="form-input" value={form.username} onChange={e => setForm(p=>({...p,username:e.target.value}))} placeholder="username or email" />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" value={form.password} onChange={e => setForm(p=>({...p,password:e.target.value}))} placeholder="password" />
              </div>
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <input className="form-input" value={form.notes} onChange={e => setForm(p=>({...p,notes:e.target.value}))} placeholder="any extra info..." />
              </div>
              <div className="flex gap-sm" style={{ justifyContent:"flex-end", marginTop:"0.5rem" }}>
                <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave}>{editItem ? "Update" : "Save"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div></div>}
    </div>
  );
}