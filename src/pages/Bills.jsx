import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Rent","Electricity","Water","Internet","Gas","Mobile","OTT","Insurance","Loan EMI","Other"];
const CAT_ICONS  = { Rent:Icon.Home, Electricity:Icon.Sparkles, Water:Icon.Droplet, Internet:Icon.Star, Gas:Icon.AlertCircle, Mobile:Icon.Star, OTT:Icon.Star, Insurance:Icon.Star, "Loan EMI":Icon.PiggyBank, Other:Icon.Receipt };

function today() { return new Date().toISOString().split("T")[0]; }
function getDaysLeft(dueDate) {
  try {
    const now = new Date(); now.setHours(0,0,0,0);
    const due = new Date(dueDate); due.setHours(0,0,0,0);
    return Math.ceil((due - now) / (1000*60*60*24));
  } catch { return 0; }
}

export default function Bills() {
  const [bills, setBills]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]   = useState(false);
  const [form, setForm]     = useState({ name:"", category:"Electricity", amount:"", dueDate:today(), recurring:false });
  const [toast, setToast]   = useState(null);

  
  // Lock body scroll when any modal is open
  useEffect(() => {
    const anyOpen = !!modal;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [modal]);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/bills`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data)) setBills(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const safeBills = Array.isArray(bills) ? bills : [];

  const handleAdd = async () => {
    if (!form.name || !form.amount || !form.dueDate) return;
    const payload = { ...form, amount: parseFloat(form.amount), paid: false };
    try {
      const res = await fetch(`${API_URL}/bills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const saved = res.ok ? await res.json() : null;
      setBills(prev => [...prev, saved || { ...payload, id: Date.now() }]);
    } catch {
      setBills(prev => [...prev, { ...payload, id: Date.now() }]);
    }
    setModal(false);
    setForm({ name:"", category:"Electricity", amount:"", dueDate:today(), recurring:false });
    showToast("Bill added!");
  };

  const handlePay = async (id) => {
    try {
      await fetch(`${API_URL}/bills/${id}/pay`, { method:"PATCH", headers: { "Content-Type": "application/json" } });
    } catch {}
    setBills(prev => prev.map(b => b.id === id ? { ...b, paid: true } : b));
    showToast("Marked as paid! ✅");
  };

  const handleDelete = async (id) => {
    try {
      await fetch(`${API_URL}/bills/${id}`, { method:"DELETE", headers: { "Content-Type": "application/json" } });
    } catch {}
    setBills(prev => prev.filter(b => b.id !== id));
    showToast("Removed");
  };

  const unpaid   = safeBills.filter(b => !b.paid).sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate));
  const paid     = safeBills.filter(b => b.paid);
  const totalDue = unpaid.reduce((s, b) => s + Number(b.amount || 0), 0);
  const overdue  = unpaid.filter(b => getDaysLeft(b.dueDate) < 0);
  const dueSoon  = unpaid.filter(b => { const d = getDaysLeft(b.dueDate); return d >= 0 && d <= 5; });

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title"><Icon.Bell size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} /><em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Bill Reminders</em></h1>
          <p className="page-subtitle">Never miss a payment together</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>
          <Icon.Plus size={14} /> Add Bill
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.IndianRupee /></div>
          <div className="stat-label">Total Due</div>
          <div className="stat-value" style={{ fontSize:"1.4rem" }}>{fmt(totalDue)}</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.AlertCircle /></div>
          <div className="stat-label">Overdue</div>
          <div className="stat-value" style={{ fontSize:"1.4rem" }}>{overdue.length}</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-card-icon"><Icon.Clock /></div>
          <div className="stat-label">Due in 5 Days</div>
          <div className="stat-value" style={{ fontSize:"1.4rem" }}>{dueSoon.length}</div>
        </div>
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.CheckCircle /></div>
          <div className="stat-label">Paid</div>
          <div className="stat-value" style={{ fontSize:"1.4rem" }}>{paid.length}</div>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          <div className="text-sm mt-md text-soft">Loading bills...</div>
        </div>
      ) : (
        <>
          {/* Unpaid */}
          <div className="card" style={{ marginBottom:"1.5rem" }}>
            <div className="card-title"><Icon.Clock /> Upcoming ({unpaid.length})</div>
            {unpaid.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><Icon.CheckCircle /></div>
                <div className="empty-state-text">All bills paid!</div>
                <div className="empty-state-sub">You're all caught up 🎉</div>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                {unpaid.map(bill => {
                  const days = getDaysLeft(bill.dueDate);
                  const urgency = days < 0 ? "overdue" : days <= 3 ? "urgent" : days <= 7 ? "soon" : "ok";
                  const colors = {
                    overdue: { text:"var(--blush-600)", bg:"rgba(224,53,119,0.06)", border:"rgba(224,53,119,0.15)" },
                    urgent:  { text:"var(--blush-500)", bg:"rgba(236,89,148,0.06)", border:"rgba(236,89,148,0.12)" },
                    soon:    { text:"#8a6520",          bg:"rgba(212,168,83,0.06)", border:"rgba(212,168,83,0.15)" },
                    ok:      { text:"var(--text-soft)", bg:"transparent",           border:"transparent" },
                  }[urgency];
                  const CatIcon = CAT_ICONS[bill.category] || Icon.Receipt;
                  return (
                    <div key={bill.id} className="flex items-center gap-sm"
                      style={{ padding:"0.9rem 1rem", background:colors.bg, borderRadius:12, border:`1px solid ${colors.border}` }}>
                      <div style={{ width:36, height:36, borderRadius:10, background:"var(--warm-100)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, color:"var(--blush-400)" }}>
                        <CatIcon size={18} />
                      </div>
                      <div style={{ flex:1 }}>
                        <div className="fw-600 text-sm">{bill.name}</div>
                        <div className="text-sm" style={{ color:colors.text }}>
                          {days < 0 ? `⚠️ Overdue by ${Math.abs(days)} days`
                            : days === 0 ? "Due TODAY!"
                            : `Due in ${days} day${days !== 1 ? "s" : ""}`}
                          {bill.recurring && " · Monthly"}
                        </div>
                      </div>
                      <div className="fw-600 text-sm">{fmt(bill.amount)}</div>
                      <button className="btn btn-secondary btn-sm" onClick={() => handlePay(bill.id)}>
                        <Icon.Check size={13} /> Pay
                      </button>
                      <button className="btn btn-icon btn-danger btn-sm" onClick={() => handleDelete(bill.id)}>
                        <Icon.Trash size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Paid */}
          {paid.length > 0 && (
            <div className="card">
              <div className="card-title" style={{ color:"var(--text-soft)" }}>
                <Icon.CheckCircle /> Paid ({paid.length})
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.6rem", opacity:0.7 }}>
                {paid.map(bill => {
                  const CatIcon = CAT_ICONS[bill.category] || Icon.Receipt;
                  return (
                    <div key={bill.id} className="flex items-center gap-sm" style={{ padding:"0.7rem 0.5rem" }}>
                      <div style={{ width:32, height:32, borderRadius:8, background:"var(--sage-light)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, color:"var(--sage-deep)" }}>
                        <CatIcon size={16} />
                      </div>
                      <span className="text-sm fw-600" style={{ flex:1, textDecoration:"line-through" }}>{bill.name}</span>
                      <span className="text-sm text-soft">{fmt(bill.amount)}</span>
                      <span className="badge badge-sage"><Icon.Check size={10} /> Paid</span>
                      <button className="btn btn-icon btn-ghost btn-sm" onClick={() => handleDelete(bill.id)}>
                        <Icon.Trash size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Bill Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Bill</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Bill Name</label>
              <input className="form-input" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Electricity, Rent" autoFocus />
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
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={form.amount}
                  onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" className="form-input" value={form.dueDate}
                onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Recurring Monthly?</label>
              <div className="flex gap-sm">
                <button className={`chip ${form.recurring ? "selected" : ""}`}
                  onClick={() => setForm(p => ({ ...p, recurring: true }))}>Yes, Monthly</button>
                <button className={`chip ${!form.recurring ? "selected" : ""}`}
                  onClick={() => setForm(p => ({ ...p, recurring: false }))}>One Time</button>
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add Bill</button>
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