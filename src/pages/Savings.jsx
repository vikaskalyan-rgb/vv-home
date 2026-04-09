import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const ICONS = ["🏖️","🏠","🚗","💍","📱","👶","✈️","🎓","💻","🏥","🎁","💰"];


export default function Savings() {
  const [goals, setGoals]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [addModal, setAddModal] = useState(null);
  const [form, setForm]         = useState({ name:"", icon:"💰", target:"", current:"0" });
  const [addAmount, setAddAmount] = useState("");
  const [toast, setToast]       = useState(null);

  
  // Lock body scroll when any modal is open
  useEffect(() => {
    const anyOpen = !!modal || !!addModal;
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [modal, addModal]);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/savings`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data)) setGoals(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const safeGoals = Array.isArray(goals) ? goals : [];

  const handleAdd = async () => {
    if (!form.name || !form.target) return;
    const payload = {
      name: form.name,
      icon: form.icon,
      target: parseFloat(form.target),
      current: parseFloat(form.current || 0),
      color: "rose",
    };
    try {
      const res = await fetch(`${API_URL}/savings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const saved = res.ok ? await res.json() : null;
      setGoals(prev => [...prev, saved || { ...payload, id: Date.now() }]);
    } catch {
      setGoals(prev => [...prev, { ...payload, id: Date.now() }]);
    }
    setModal(false);
    setForm({ name:"", icon:"💰", target:"", current:"0" });
    showToast("Goal created! 🎯");
  };

  const handleContribute = async (goal) => {
    const amt = parseFloat(addAmount);
    if (!amt || amt <= 0) return;
    const updated = { ...goal, current: Math.min(Number(goal.target), Number(goal.current) + amt) };
    try {
      await fetch(`${API_URL}/savings/${goal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
    } catch {}
    setGoals(prev => prev.map(g => g.id === goal.id ? updated : g));
    setAddModal(null);
    setAddAmount("");
    showToast(`Added ${fmt(amt)} to ${goal.name}! 🌱`);
  };

  const handleDelete = async (id) => {
    try {
      await fetch(`${API_URL}/savings/${id}`, { method:"DELETE", headers: { "Content-Type": "application/json" } });
    } catch {}
    setGoals(prev => prev.filter(g => g.id !== id));
    showToast("Goal removed");
  };

  const totalTarget = safeGoals.reduce((s, g) => s + Number(g.target || 0), 0);
  const totalSaved  = safeGoals.reduce((s, g) => s + Number(g.current || 0), 0);
  const overallPct  = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title"><Icon.PiggyBank size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} /><em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Savings Goals</em></h1>
          <p className="page-subtitle">Dream together, save together 💕</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>
          <Icon.Plus size={14} /> New Goal
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.IndianRupee /></div>
          <div className="stat-label">Total Saved</div>
          <div className="stat-value">{fmt(totalSaved)}</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-card-icon"><Icon.Target /></div>
          <div className="stat-label">Total Target</div>
          <div className="stat-value">{fmt(totalTarget)}</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.TrendingUp /></div>
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{overallPct}%</div>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          <div className="text-sm mt-md text-soft">Loading goals...</div>
        </div>
      ) : (
        <div className="cards-grid">
          {safeGoals.map(goal => {
            const pct = Number(goal.target) > 0
              ? Math.min(100, Math.round((Number(goal.current) / Number(goal.target)) * 100))
              : 0;
            const remaining = Number(goal.target) - Number(goal.current);
            const fillColor = pct >= 100 ? "sage" : "pink";
            return (
              <div className="card" key={goal.id}>
                <div className="flex justify-between items-center" style={{ marginBottom:"1rem" }}>
                  <div className="flex items-center gap-sm">
                    <span style={{ fontSize:"1.8rem" }}>{goal.icon}</span>
                    <div>
                      <div className="fw-600" style={{ fontSize:"1rem" }}>{goal.name}</div>
                      <div className="text-sm text-soft">
                        {pct >= 100 ? "🎉 Goal reached!" : `${fmt(remaining)} to go`}
                      </div>
                    </div>
                  </div>
                  <button className="btn btn-icon btn-danger btn-sm" onClick={() => handleDelete(goal.id)}>
                    <Icon.Trash size={14} />
                  </button>
                </div>

                <div style={{ marginBottom:"0.75rem" }}>
                  <div className="flex justify-between mb-sm">
                    <span className="text-sm text-soft">Saved</span>
                    <span className="text-sm fw-600">{fmt(goal.current)} / {fmt(goal.target)}</span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-fill ${fillColor}`} style={{ width:`${pct}%` }} />
                  </div>
                  <div className="text-sm text-soft mt-sm">{pct}% complete</div>
                </div>

                <button className="btn btn-secondary full-width btn-sm"
                  onClick={() => { setAddModal(goal); setAddAmount(""); }}>
                  <Icon.Plus size={13} /> Add Money
                </button>
              </div>
            );
          })}

          {/* Add goal card */}
          <button className="card" style={{ border:"2px dashed var(--warm-200)", background:"rgba(255,255,255,0.5)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:"0.5rem", minHeight:180, color:"var(--text-soft)" }}
            onClick={() => setModal(true)}>
            <Icon.Plus size={28} />
            <span className="text-sm">New Savings Goal</span>
          </button>
        </div>
      )}

      {/* New Goal Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">New Savings Goal</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Goal Name</label>
              <input className="form-input" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Goa Trip, Emergency Fund" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Pick an Icon</label>
              <div className="chip-group">
                {ICONS.map(ic => (
                  <button key={ic} className={`chip ${form.icon === ic ? "selected" : ""}`}
                    style={{ fontSize:"1.2rem" }} onClick={() => setForm(p => ({ ...p, icon: ic }))}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Target Amount (₹)</label>
                <input type="number" className="form-input" value={form.target}
                  onChange={e => setForm(p => ({ ...p, target: e.target.value }))} placeholder="50000" />
              </div>
              <div className="form-group">
                <label className="form-label">Already Saved (₹)</label>
                <input type="number" className="form-input" value={form.current}
                  onChange={e => setForm(p => ({ ...p, current: e.target.value }))} placeholder="0" />
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Create Goal</button>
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
            <div className="text-sm text-soft mb-md">
              {fmt(addModal.current)} saved of {fmt(addModal.target)}
            </div>
            <div className="form-group">
              <label className="form-label">Amount to Add (₹)</label>
              <input type="number" className="form-input" value={addAmount}
                onChange={e => setAddAmount(e.target.value)} placeholder="1000" autoFocus />
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setAddModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => handleContribute(addModal)}>
                <Icon.IndianRupee size={14} /> Add Money
              </button>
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