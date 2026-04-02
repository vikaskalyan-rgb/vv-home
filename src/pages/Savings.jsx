import { useState } from "react";

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const ICONS = ["🏖️","🏠","🚗","💍","📱","👶","✈️","🎓","💻","🏥","🎁","💰"];

const INITIAL_GOALS = [
  { id: 1, name: "Emergency Fund", icon: "🏥", target: 100000, current: 35000, color: "rose" },
  { id: 2, name: "Goa Trip",        icon: "✈️", target: 30000,  current: 12500, color: "sage" },
  { id: 3, name: "New TV",          icon: "📱", target: 25000,  current: 22000, color: "gold" },
];

export default function Savings() {
  const [goals, setGoals]       = useState(INITIAL_GOALS);
  const [modal, setModal]       = useState(false);
  const [addModal, setAddModal] = useState(null);
  const [form, setForm]         = useState({ name: "", icon: "💰", target: "", current: "0" });
  const [addAmount, setAddAmount] = useState("");
  const [toast, setToast]       = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const safeGoals = Array.isArray(goals) ? goals : [];

  const handleAdd = () => {
    if (!form.name || !form.target) return;
    const entry = { ...form, id: Date.now(), target: parseFloat(form.target), current: parseFloat(form.current || 0), color: "rose" };
    setGoals(prev => [...(Array.isArray(prev) ? prev : []), entry]);
    setModal(false);
    setForm({ name: "", icon: "💰", target: "", current: "0" });
    showToast("Goal created! 🎯");
  };

  const handleContribute = (goal) => {
    const amt = parseFloat(addAmount);
    if (!amt || amt <= 0) return;
    setGoals(prev => (Array.isArray(prev) ? prev : []).map(g =>
      g.id === goal.id ? { ...g, current: Math.min(g.target, g.current + amt) } : g
    ));
    setAddModal(null);
    setAddAmount("");
    showToast(`Added ${fmt(amt)} to ${goal.name}! 🌱`);
  };

  const handleDelete = (id) => {
    setGoals(prev => (Array.isArray(prev) ? prev : []).filter(g => g.id !== id));
    showToast("Goal removed");
  };

  const totalTarget = safeGoals.reduce((s, g) => s + Number(g.target || 0), 0);
  const totalSaved  = safeGoals.reduce((s, g) => s + Number(g.current || 0), 0);
  const overallPct  = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 className="page-title">🏦 <span>Savings Goals</span></h1>
          <p className="page-subtitle">Dream together, save together 💕</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>+ New Goal</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-icon">💰</div>
          <div className="stat-label">Total Saved</div>
          <div className="stat-value">{fmt(totalSaved)}</div>
        </div>
        <div className="stat-card gold">
          <div className="stat-icon">🎯</div>
          <div className="stat-label">Total Target</div>
          <div className="stat-value">{fmt(totalTarget)}</div>
        </div>
        <div className="stat-card rose">
          <div className="stat-icon">📊</div>
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{overallPct}%</div>
        </div>
      </div>

      <div className="cards-grid">
        {safeGoals.map(goal => {
          const pct = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
          const remaining = goal.target - goal.current;
          const fillColor = pct >= 100 ? "sage" : goal.color || "rose";
          return (
            <div className="card" key={goal.id}>
              <div className="flex justify-between items-center" style={{ marginBottom: "1rem" }}>
                <div className="flex items-center gap-sm">
                  <span style={{ fontSize: "1.8rem" }}>{goal.icon}</span>
                  <div>
                    <div className="fw-600" style={{ fontSize: "1rem" }}>{goal.name}</div>
                    <div className="text-sm text-muted">
                      {pct >= 100 ? "🎉 Goal reached!" : `${fmt(remaining)} to go`}
                    </div>
                  </div>
                </div>
                <button className="btn btn-icon btn-danger btn-sm" onClick={() => handleDelete(goal.id)}>🗑</button>
              </div>
              <div style={{ marginBottom: "0.75rem" }}>
                <div className="flex justify-between mb-sm">
                  <span className="text-sm text-muted">Saved</span>
                  <span className="text-sm fw-600">{fmt(goal.current)} / {fmt(goal.target)}</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${fillColor}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="text-sm text-muted mt-sm">{pct}% complete</div>
              </div>
              <button className="btn btn-secondary full-width btn-sm" onClick={() => { setAddModal(goal); setAddAmount(""); }}>
                + Add Money
              </button>
            </div>
          );
        })}

        {/* Add new goal card */}
        <button className="card" style={{ border: "2px dashed var(--light-gray)", background: "rgba(255,255,255,0.5)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "0.5rem", minHeight: 180, color: "var(--warm-gray)" }}
          onClick={() => setModal(true)}>
          <span style={{ fontSize: "2rem" }}>+</span>
          <span className="text-sm">New Savings Goal</span>
        </button>
      </div>

      {/* New Goal Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">New Savings Goal 🎯</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Goal Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Goa Trip, Emergency Fund" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Pick an Icon</label>
              <div className="chip-group">
                {ICONS.map(ic => (
                  <button key={ic} className={`chip ${form.icon === ic ? "selected" : ""}`} style={{ fontSize: "1.2rem" }} onClick={() => setForm(p => ({ ...p, icon: ic }))}>{ic}</button>
                ))}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Target Amount (₹)</label>
                <input type="number" className="form-input" value={form.target} onChange={e => setForm(p => ({ ...p, target: e.target.value }))} placeholder="50000" />
              </div>
              <div className="form-group">
                <label className="form-label">Already Saved (₹)</label>
                <input type="number" className="form-input" value={form.current} onChange={e => setForm(p => ({ ...p, current: e.target.value }))} placeholder="0" />
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Create Goal 🎯</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Money Modal */}
      {addModal && (
        <div className="modal-overlay" onClick={() => setAddModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{addModal.icon} Add to {addModal.name}</div>
              <button className="modal-close" onClick={() => setAddModal(null)}>✕</button>
            </div>
            <div className="text-sm text-muted mb-md">{fmt(addModal.current)} saved of {fmt(addModal.target)}</div>
            <div className="form-group">
              <label className="form-label">Amount to Add (₹)</label>
              <input type="number" className="form-input" value={addAmount} onChange={e => setAddAmount(e.target.value)} placeholder="1000" autoFocus />
            </div>
            <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setAddModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => handleContribute(addModal)}>Add Money 💰</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success">{toast}</div></div>}
    </div>
  );
}