import { useState } from "react";

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Rent","Electricity","Water","Internet","Gas","Mobile","OTT","Insurance","Loan EMI","Other"];
const CAT_ICONS  = { Rent:"🏠",Electricity:"⚡",Water:"💧",Internet:"📡",Gas:"🔥",Mobile:"📱",OTT:"🎬",Insurance:"🛡️","Loan EMI":"🏦",Other:"📋" };

const INITIAL_BILLS = [
  { id: 1, name: "Rent",       category: "Rent",        amount: 12000, dueDate: "2025-04-01", paid: false, recurring: true },
  { id: 2, name: "Electricity",category: "Electricity", amount: 1200,  dueDate: "2025-04-05", paid: false, recurring: true },
  { id: 3, name: "Jio Fiber",  category: "Internet",    amount: 999,   dueDate: "2025-04-08", paid: false, recurring: true },
  { id: 4, name: "Netflix",    category: "OTT",         amount: 649,   dueDate: "2025-04-15", paid: true,  recurring: true },
];

function today() { return new Date().toISOString().split("T")[0]; }

export default function Bills() {
  const [bills, setBills]   = useState(INITIAL_BILLS);
  const [modal, setModal]   = useState(false);
  const [form, setForm]     = useState({ name: "", category: "Electricity", amount: "", dueDate: today(), recurring: false });
  const [toast, setToast]   = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const safeBills = Array.isArray(bills) ? bills : [];

  const handleAdd = () => {
    if (!form.name || !form.amount || !form.dueDate) return;
    setBills(prev => [...(Array.isArray(prev) ? prev : []), { ...form, id: Date.now(), amount: parseFloat(form.amount), paid: false }]);
    setModal(false);
    setForm({ name: "", category: "Electricity", amount: "", dueDate: today(), recurring: false });
    showToast("Bill added! 📋");
  };

  const handlePay = (id) => {
    setBills(prev => (Array.isArray(prev) ? prev : []).map(b => b.id === id ? { ...b, paid: true } : b));
    showToast("Marked as paid! ✅");
  };

  const handleDelete = (id) => {
    setBills(prev => (Array.isArray(prev) ? prev : []).filter(b => b.id !== id));
    showToast("Removed");
  };

  const getDaysLeft = (dueDate) => {
    try {
      const now = new Date(); now.setHours(0,0,0,0);
      const due = new Date(dueDate); due.setHours(0,0,0,0);
      return Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    } catch { return 0; }
  };

  const unpaid   = safeBills.filter(b => !b.paid).sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate));
  const paid     = safeBills.filter(b => b.paid);
  const totalDue = unpaid.reduce((s, b) => s + Number(b.amount || 0), 0);
  const overdue  = unpaid.filter(b => getDaysLeft(b.dueDate) < 0);
  const dueSoon  = unpaid.filter(b => { const d = getDaysLeft(b.dueDate); return d >= 0 && d <= 5; });

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 className="page-title">📋 <span>Bill Reminders</span></h1>
          <p className="page-subtitle">Never miss a payment together</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>+ Add Bill</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card rose">
          <div className="stat-icon">💸</div>
          <div className="stat-label">Total Due</div>
          <div className="stat-value" style={{ fontSize: "1.4rem" }}>{fmt(totalDue)}</div>
        </div>
        <div className="stat-card terracotta">
          <div className="stat-icon">⚠️</div>
          <div className="stat-label">Overdue</div>
          <div className="stat-value" style={{ fontSize: "1.4rem" }}>{overdue.length}</div>
        </div>
        <div className="stat-card gold">
          <div className="stat-icon">⏰</div>
          <div className="stat-label">Due in 5 Days</div>
          <div className="stat-value" style={{ fontSize: "1.4rem" }}>{dueSoon.length}</div>
        </div>
        <div className="stat-card sage">
          <div className="stat-icon">✅</div>
          <div className="stat-label">Paid</div>
          <div className="stat-value" style={{ fontSize: "1.4rem" }}>{paid.length}</div>
        </div>
      </div>

      {/* Unpaid */}
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <div className="card-title">⏳ Upcoming ({unpaid.length})</div>
        {unpaid.length === 0 ? (
          <div className="empty-state" style={{ padding: "2rem" }}>
            <div className="empty-state-icon">🎉</div>
            <div className="empty-state-text">All bills paid!</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {unpaid.map(bill => {
              const days = getDaysLeft(bill.dueDate);
              const urgency = days < 0 ? "overdue" : days <= 3 ? "urgent" : days <= 7 ? "soon" : "ok";
              const urgencyColor = { overdue: "var(--deep-rose)", urgent: "var(--terracotta)", soon: "#8a6520", ok: "var(--warm-gray)" }[urgency];
              const urgencyBg    = { overdue: "rgba(160,65,46,0.08)", urgent: "rgba(201,106,80,0.08)", soon: "rgba(212,168,83,0.08)", ok: "transparent" }[urgency];
              return (
                <div key={bill.id} className="flex items-center gap-sm" style={{ padding: "0.9rem 1rem", background: urgencyBg, borderRadius: 12 }}>
                  <span style={{ fontSize: "1.5rem" }}>{CAT_ICONS[bill.category] || "📋"}</span>
                  <div style={{ flex: 1 }}>
                    <div className="fw-600 text-sm">{bill.name}</div>
                    <div className="text-sm" style={{ color: urgencyColor }}>
                      {days < 0 ? `⚠️ Overdue by ${Math.abs(days)} days` : days === 0 ? "Due TODAY!" : `Due in ${days} day${days !== 1 ? "s" : ""}`}
                      {bill.recurring && " 🔄"}
                    </div>
                  </div>
                  <div className="fw-600 text-sm">{fmt(bill.amount)}</div>
                  <button className="btn btn-secondary btn-sm" onClick={() => handlePay(bill.id)}>Pay ✓</button>
                  <button className="btn btn-icon btn-ghost btn-sm" onClick={() => handleDelete(bill.id)}>🗑</button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Paid */}
      {paid.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ color: "var(--warm-gray)" }}>✅ Paid ({paid.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", opacity: 0.7 }}>
            {paid.map(bill => (
              <div key={bill.id} className="flex items-center gap-sm" style={{ padding: "0.7rem 0.5rem" }}>
                <span style={{ fontSize: "1.3rem" }}>{CAT_ICONS[bill.category] || "📋"}</span>
                <span className="text-sm fw-600" style={{ flex: 1, textDecoration: "line-through" }}>{bill.name}</span>
                <span className="text-sm text-muted">{fmt(bill.amount)}</span>
                <span className="badge badge-sage">Paid ✓</span>
                <button className="btn btn-icon btn-ghost btn-sm" onClick={() => handleDelete(bill.id)}>🗑</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Bill 📋</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Bill Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Electricity, Rent" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" className="form-input" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Recurring Monthly?</label>
              <div className="flex gap-sm">
                <button className={`chip ${form.recurring ? "selected" : ""}`} onClick={() => setForm(p => ({ ...p, recurring: true }))}>🔄 Yes</button>
                <button className={`chip ${!form.recurring ? "selected" : ""}`} onClick={() => setForm(p => ({ ...p, recurring: false }))}>Once</button>
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add Bill</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}