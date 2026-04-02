import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const CATEGORIES = ["Vegetables","Fruits","Dairy","Grains","Meat","Snacks","Beverages","Cleaning","Personal Care","Other"];
const CAT_ICONS  = { Vegetables:Icon.Leaf, Fruits:Icon.Star, Dairy:Icon.Milk, Grains:Icon.Package, Meat:Icon.Star, Snacks:Icon.Star, Beverages:Icon.Droplet, Cleaning:Icon.Sparkles, "Personal Care":Icon.Heart, Other:Icon.Package };

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("vv_token") || ""}`,
  };
}

export default function Grocery() {
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(false);
  const [filterCat, setFilterCat] = useState("all");
  const [form, setForm]           = useState({ name:"", category:"Vegetables", qty:"", addedBy:"Varsha" });
  const [toast, setToast]         = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const loadItems = () => {
    fetch(`${API_URL}/grocery`, { headers: getHeaders() })
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data)) setItems(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadItems(); }, []);

  const safeItems = Array.isArray(items) ? items : [];

  const handleAdd = async () => {
    if (!form.name.trim()) return;
    const payload = { ...form, checked: false };
    try {
      const res = await fetch(`${API_URL}/grocery`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const saved = res.ok ? await res.json() : null;
      setItems(prev => [...prev, saved || { ...payload, id: Date.now() }]);
    } catch {
      setItems(prev => [...prev, { ...payload, id: Date.now() }]);
    }
    setModal(false);
    setForm({ name:"", category:"Vegetables", qty:"", addedBy:"Varsha" });
    showToast("Added to list!");
  };

  const handleToggle = async (id) => {
    try {
      await fetch(`${API_URL}/grocery/${id}/toggle`, { method:"PATCH", headers: getHeaders() });
    } catch {}
    setItems(prev => prev.map(i => i.id === id ? { ...i, checked: !i.checked } : i));
  };

  const handleDelete = async (id) => {
    try {
      await fetch(`${API_URL}/grocery/${id}`, { method:"DELETE", headers: getHeaders() });
    } catch {}
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const handleClearChecked = async () => {
    try {
      await fetch(`${API_URL}/grocery/clear-checked`, { method:"DELETE", headers: getHeaders() });
    } catch {}
    setItems(prev => prev.filter(i => !i.checked));
    showToast("Cleared checked items!");
  };

  const filtered     = filterCat === "all" ? safeItems : safeItems.filter(i => i.category === filterCat);
  const unchecked    = filtered.filter(i => !i.checked);
  const checked      = filtered.filter(i => i.checked);
  const totalItems   = safeItems.length;
  const checkedCount = safeItems.filter(i => i.checked).length;
  const categories   = [...new Set(safeItems.map(i => i.category))];

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.ShoppingCart size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Grocery List</em>
          </h1>
          <p className="page-subtitle">{checkedCount}/{totalItems} items picked · Shared list</p>
        </div>
        <div className="flex gap-sm">
          {checkedCount > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={handleClearChecked}>
              <Icon.Trash size={14} /> Clear Done
            </button>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>
            <Icon.Plus size={14} /> Add Item
          </button>
        </div>
      </div>

      {/* Progress */}
      {totalItems > 0 && (
        <div className="card" style={{ marginBottom:"1.5rem", padding:"1.25rem" }}>
          <div className="flex justify-between mb-sm">
            <span className="text-sm fw-600">Shopping Progress</span>
            <span className="text-sm text-soft">{totalItems > 0 ? Math.round((checkedCount/totalItems)*100) : 0}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill sage" style={{ width:`${totalItems > 0 ? (checkedCount/totalItems)*100 : 0}%` }} />
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex gap-sm mb-md" style={{ flexWrap:"wrap" }}>
        <button className={`chip ${filterCat === "all" ? "selected" : ""}`} onClick={() => setFilterCat("all")}>All</button>
        {categories.map(c => (
          <button key={c} className={`chip ${filterCat === c ? "selected" : ""}`} onClick={() => setFilterCat(c)}>
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          <div className="text-sm mt-md text-soft">Loading grocery list...</div>
        </div>
      ) : (
        <>
          {/* To Buy */}
          {unchecked.length > 0 && (
            <div className="card" style={{ marginBottom:"1rem" }}>
              <div className="card-title"><Icon.ShoppingCart /> To Buy ({unchecked.length})</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.5rem" }}>
                {unchecked.map(item => <GroceryItem key={item.id} item={item} onToggle={handleToggle} onDelete={handleDelete} />)}
              </div>
            </div>
          )}

          {/* Done */}
          {checked.length > 0 && (
            <div className="card">
              <div className="card-title" style={{ color:"var(--text-soft)" }}>
                <Icon.CheckCircle /> Done ({checked.length})
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.5rem", opacity:0.65 }}>
                {checked.map(item => <GroceryItem key={item.id} item={item} onToggle={handleToggle} onDelete={handleDelete} />)}
              </div>
            </div>
          )}

          {safeItems.length === 0 && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon"><Icon.ShoppingCart /></div>
                <div className="empty-state-text">Your grocery list is empty</div>
                <div className="empty-state-sub">Add items and shop together!</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Item Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add to Grocery</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Item Name</label>
              <input className="form-input" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="What do you need?" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category}
                  onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input className="form-input" value={form.qty}
                  onChange={e => setForm(p => ({ ...p, qty: e.target.value }))}
                  placeholder="500g, 2 pcs..." />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Added by</label>
              <div className="flex gap-sm">
                <button className={`chip ${form.addedBy === "Vikas" ? "selected" : ""}`}
                  onClick={() => setForm(p => ({ ...p, addedBy: "Vikas" }))}>Vikas</button>
                <button className={`chip ${form.addedBy === "Varsha" ? "selected" : ""}`}
                  onClick={() => setForm(p => ({ ...p, addedBy: "Varsha" }))}>Varsha</button>
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add Item</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div>
        </div>
      )}
    </div>
  );
}

function GroceryItem({ item, onToggle, onDelete }) {
  const CAT_ICONS = { Vegetables:Icon.Star, Fruits:Icon.Star, Dairy:Icon.Milk, Grains:Icon.Package, Meat:Icon.Star, Snacks:Icon.Star, Beverages:Icon.Droplet, Cleaning:Icon.Sparkles, "Personal Care":Icon.Heart, Other:Icon.Package };
  const CatIcon = CAT_ICONS[item.category] || Icon.Package;
  return (
    <div className="flex items-center gap-sm" style={{ padding:"0.6rem 0.5rem", borderRadius:10 }}>
      <button onClick={() => onToggle(item.id)} style={{
        width:22, height:22, borderRadius:"50%", flexShrink:0,
        border: item.checked ? "none" : "2px solid var(--warm-200)",
        background: item.checked ? "var(--sage)" : "white",
        cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
        color:"white", transition:"all 0.2s"
      }}>
        {item.checked && <Icon.Check size={12} />}
      </button>
      <div style={{ width:28, height:28, borderRadius:8, background:"var(--warm-50)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, color:"var(--blush-400)" }}>
        <CatIcon size={14} />
      </div>
      <div style={{ flex:1 }}>
        <span className={`text-sm fw-600 ${item.checked ? "text-soft" : ""}`}
          style={{ textDecoration: item.checked ? "line-through" : "none" }}>
          {item.name}
        </span>
        {item.qty && <span className="text-sm text-soft"> · {item.qty}</span>}
      </div>
      <span className={`badge ${item.addedBy === "Vikas" ? "badge-pink" : "badge-mauve"}`}
        style={{ fontSize:"0.7rem" }}>
        {item.addedBy}
      </span>
      <button className="btn btn-icon btn-ghost btn-sm" onClick={() => onDelete(item.id)}>
        <Icon.Trash size={13} />
      </button>
    </div>
  );
}