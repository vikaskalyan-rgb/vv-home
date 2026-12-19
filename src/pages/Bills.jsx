import { localISO } from "../lib/date";
import { confirmDialog } from "../lib/ui";
import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Rent","Electricity","Water","Internet","Gas","Mobile","OTT","Insurance","Loan EMI","Other"];
const CAT_ICONS  = {
  Rent: Icon.Home, Electricity: Icon.Sparkles, Water: Icon.Droplet,
  Internet: Icon.Star, Gas: Icon.AlertCircle, Mobile: Icon.Star,
  OTT: Icon.Star, Insurance: Icon.Star, "Loan EMI": Icon.PiggyBank, Other: Icon.Receipt
};

function today() { return localISO(); }
function getDaysLeft(dueDate) {
  try {
    const now = new Date(); now.setHours(0,0,0,0);
    const due = new Date(dueDate); due.setHours(0,0,0,0);
    return Math.ceil((due - now) / (1000*60*60*24));
  } catch { return 0; }
}

/* ── Animated number count-up ── */
function CountUp({ target, prefix = "", duration = 900 }) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef(null);
  const rafRef   = useRef(null);

  useEffect(() => {
    const start = performance.now();
    const from  = 0;
    const to    = Number(target) || 0;

    const tick = (now) => {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  if (prefix === "₹") {
    return <span>{`₹${display.toLocaleString("en-IN")}`}</span>;
  }
  return <span>{display}</span>;
}

/* ── Inline keyframes injected once ── */
const STYLES = `
  @keyframes billRowIn {
    from { opacity:0; transform:translateX(-16px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes shakeDelete {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-8px) rotate(-1deg); }
    30%      { transform:translateX(8px)  rotate(1deg); }
    45%      { transform:translateX(-6px); }
    60%      { transform:translateX(6px); }
    75%      { transform:translateX(-3px); }
    90%      { transform:translateX(3px); }
  }
  @keyframes dissolveOut {
    from { opacity:1; transform:scale(1); max-height:80px; }
    to   { opacity:0; transform:scale(0.94); max-height:0; padding:0; margin:0; }
  }
  @keyframes payPulse {
    0%   { box-shadow:0 0 0 0 rgba(106,154,132,0.6); }
    70%  { box-shadow:0 0 0 10px rgba(106,154,132,0); }
    100% { box-shadow:0 0 0 0 rgba(106,154,132,0); }
  }
  @keyframes overdueBreath {
    0%,100% { box-shadow:0 0 0 0 rgba(224,53,119,0.12); }
    50%     { box-shadow:0 0 0 6px rgba(224,53,119,0.06); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(60px) scale(0.97); }
    to   { opacity:1; transform:translateY(0)    scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(14px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes statIn {
    from { opacity:0; transform:translateY(18px) scale(0.94); }
    to   { opacity:1; transform:translateY(0)    scale(1); }
  }
  @keyframes paidStrike {
    from { width:0%; }
    to   { width:100%; }
  }
`;

function injectStyles() {
  if (!document.getElementById("bills-anim-styles")) {
    const s = document.createElement("style");
    s.id = "bills-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

export default function Bills() {
  const [bills, setBills]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState({ name:"", category:"Electricity", amount:"", dueDate:today(), recurring:false });
  const [toast, setToast]       = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [payingId, setPayingId]     = useState(null);
  const [mounted, setMounted]       = useState(false);

  useEffect(() => { injectStyles(); setMounted(true); }, []);

  useEffect(() => {
    document.body.style.overflow = modal ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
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
        method: "POST", headers: { "Content-Type": "application/json" },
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
    setPayingId(id);
    setTimeout(() => setPayingId(null), 800);
    try {
      await fetch(`${API_URL}/bills/${id}/pay`, { method:"PATCH", headers: { "Content-Type": "application/json" } });
    } catch {}
    setTimeout(() => {
      setBills(prev => prev.map(b => b.id === id ? { ...b, paid: true } : b));
      showToast("Marked as paid! ✅");
    }, 400);
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog({ title:"Delete this bill?", confirmLabel:"Delete", danger:true }))) return;
    // Shake first, then dissolve
    setDeletingId(id);
    setTimeout(async () => {
      try {
        await fetch(`${API_URL}/bills/${id}`, { method:"DELETE", headers: { "Content-Type": "application/json" } });
      } catch {}
      setBills(prev => prev.filter(b => b.id !== id));
      setDeletingId(null);
      showToast("Removed");
    }, 600);
  };

  const unpaid   = safeBills.filter(b => !b.paid).sort((a,b) => new Date(a.dueDate) - new Date(b.dueDate));
  const paid     = safeBills.filter(b => b.paid);
  const totalDue = unpaid.reduce((s, b) => s + Number(b.amount || 0), 0);
  const overdue  = unpaid.filter(b => getDaysLeft(b.dueDate) < 0);
  const dueSoon  = unpaid.filter(b => { const d = getDaysLeft(b.dueDate); return d >= 0 && d <= 5; });

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Bell size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Bill Reminders</em>
          </h1>
          <p className="page-subtitle">Never miss a payment together</p>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setModal(true)}
          style={{ animation: mounted ? "dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.3s both" : "none" }}
        >
          <Icon.Plus size={14} /> Add Bill
        </button>
      </div>

      {/* ── Stat Cards — stagger + count-up ── */}
      <div className="stats-grid">
        {[
          { cls:"pink",     icon:<Icon.IndianRupee />, label:"Total Due",    value:totalDue,    prefix:"₹",  delay:"0.05s" },
          { cls:"mauve",    icon:<Icon.AlertCircle />, label:"Overdue",      value:overdue.length, delay:"0.12s" },
          { cls:"lavender", icon:<Icon.Clock />,       label:"Due in 5 Days",value:dueSoon.length, delay:"0.19s" },
          { cls:"sage",     icon:<Icon.CheckCircle />, label:"Paid",         value:paid.length,    delay:"0.26s" },
        ].map(({ cls, icon, label, value, prefix, delay }) => (
          <div
            key={label}
            className={`stat-card ${cls}`}
            style={{ animation: mounted ? `statIn 0.6s cubic-bezier(0.34,1.56,0.64,1) ${delay} both` : "none" }}
          >
            <div className="stat-card-icon">{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ fontSize:"1.4rem" }}>
              {mounted ? <CountUp target={value} prefix={prefix} duration={800} /> : (prefix === "₹" ? fmt(value) : value)}
            </div>
          </div>
        ))}
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          <div className="text-sm mt-md text-soft">Loading bills...</div>
        </div>
      ) : (
        <>
          {/* Unpaid bills */}
          <div className="card reveal" style={{ marginBottom:"1.5rem" }}>
            <div className="card-title"><Icon.Clock /> Upcoming ({unpaid.length})</div>
            {unpaid.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon anim-float"><Icon.CheckCircle /></div>
                <div className="empty-state-text">All bills paid!</div>
                <div className="empty-state-sub">You're all caught up 🎉</div>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                {unpaid.map((bill, idx) => {
                  const days    = getDaysLeft(bill.dueDate);
                  const urgency = days < 0 ? "overdue" : days <= 3 ? "urgent" : days <= 7 ? "soon" : "ok";
                  const colors  = {
                    overdue: { text:"var(--blush-600)", bg:"rgba(224,53,119,0.06)", border:"rgba(224,53,119,0.15)" },
                    urgent:  { text:"var(--blush-500)", bg:"rgba(236,89,148,0.06)", border:"rgba(236,89,148,0.12)" },
                    soon:    { text:"#8a6520",          bg:"rgba(212,168,83,0.06)", border:"rgba(212,168,83,0.15)" },
                    ok:      { text:"var(--text-soft)", bg:"transparent",           border:"var(--warm-100)" },
                  }[urgency];
                  const CatIcon = CAT_ICONS[bill.category] || Icon.Receipt;
                  const isDeleting = deletingId === bill.id;
                  const isPaying   = payingId   === bill.id;

                  return (
                    <div
                      key={bill.id}
                      className="flex items-center gap-sm"
                      style={{
                        padding: "0.9rem 1rem",
                        background: colors.bg,
                        borderRadius: 12,
                        border: `1px solid ${colors.border}`,
                        overflow: "hidden",
                        // Cascade in
                        animation: isDeleting
                          ? `shakeDelete 0.3s ease, dissolveOut 0.35s ease 0.3s forwards`
                          : mounted
                            ? `billRowIn 0.45s cubic-bezier(0.0,0.0,0.2,1) ${0.1 + idx * 0.07}s both`
                            : "none",
                        // Breathing pulse on overdue
                        ...(urgency === "overdue" && !isDeleting
                          ? { animationName:"billRowIn, overdueBreath", animationDuration:`0.45s, 2.5s`, animationDelay:`${0.1 + idx * 0.07}s, 1s`, animationIterationCount:"1, infinite", animationTimingFunction:"cubic-bezier(0.0,0.0,0.2,1), ease-in-out", animationFillMode:"both, none" }
                          : {}),
                      }}
                    >
                      {/* Icon */}
                      <div style={{
                        width:36, height:36, borderRadius:10,
                        background:"var(--warm-100)",
                        display:"flex", alignItems:"center", justifyContent:"center",
                        flexShrink:0, color:"var(--blush-400)",
                        transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",
                      }}>
                        <CatIcon size={18} />
                      </div>

                      {/* Info */}
                      <div style={{ flex:1 }}>
                        <div className="fw-600 text-sm">{bill.name}</div>
                        <div className="text-sm" style={{ color:colors.text }}>
                          {days < 0
                            ? `⚠️ Overdue by ${Math.abs(days)} days`
                            : days === 0 ? "Due TODAY!"
                            : `Due in ${days} day${days !== 1?"s":""}`}
                          {bill.recurring && " · Monthly"}
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="fw-600 text-sm">{fmt(bill.amount)}</div>

                      {/* Pay button */}
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handlePay(bill.id)}
                        style={{
                          transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)",
                          animation: isPaying ? "payPulse 0.7s ease" : "none",
                          transform: isPaying ? "scale(0.94)" : "scale(1)",
                        }}
                      >
                        <Icon.Check size={13} /> Pay
                      </button>

                      {/* Delete button */}
                      <button
                        className="btn btn-icon btn-danger btn-sm"
                        onClick={() => handleDelete(bill.id)}
                        disabled={isDeleting}
                        style={{ transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)" }}
                      >
                        <Icon.Trash size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Paid bills */}
          {paid.length > 0 && (
            <div className="card reveal">
              <div className="card-title" style={{ color:"var(--text-soft)" }}>
                <Icon.CheckCircle /> Paid ({paid.length})
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.6rem" }}>
                {paid.map((bill, idx) => {
                  const CatIcon   = CAT_ICONS[bill.category] || Icon.Receipt;
                  const isDeleting = deletingId === bill.id;
                  return (
                    <div
                      key={bill.id}
                      className="flex items-center gap-sm"
                      style={{
                        padding:"0.7rem 0.5rem",
                        opacity: isDeleting ? 0 : 0.72,
                        animation: isDeleting
                          ? "dissolveOut 0.4s ease forwards"
                          : mounted
                            ? `billRowIn 0.4s cubic-bezier(0.0,0.0,0.2,1) ${0.05 + idx * 0.05}s both`
                            : "none",
                        transition:"opacity 0.3s ease",
                      }}
                    >
                      <div style={{
                        width:32, height:32, borderRadius:8,
                        background:"var(--sage-light)",
                        display:"flex", alignItems:"center", justifyContent:"center",
                        flexShrink:0, color:"var(--sage-deep)",
                      }}>
                        <CatIcon size={16} />
                      </div>
                      <span className="text-sm fw-600" style={{ flex:1, textDecoration:"line-through", color:"var(--text-muted)" }}>
                        {bill.name}
                      </span>
                      <span className="text-sm text-soft">{fmt(bill.amount)}</span>
                      <span className="badge badge-sage"><Icon.Check size={10} /> Paid</span>
                      <button
                        className="btn btn-icon btn-ghost btn-sm"
                        onClick={() => handleDelete(bill.id)}
                        disabled={isDeleting}
                      >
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

      {/* ── Add Bill Modal — spring sheet from bottom ── */}
      {modal && (
        <div
          className="modal-overlay"
          onClick={() => setModal(false)}
          style={{ animation:"overlayIn 0.2s ease both" }}
        >
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
            style={{ animation:"modalSheetUp 0.45s cubic-bezier(0.34,1.56,0.64,1) both" }}
          >
            <div className="modal-header">
              <div className="modal-title">Add Bill</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              {/* Fields stagger in */}
              {[
                <div className="form-group" key="name">
                  <label className="form-label">Bill Name</label>
                  <input className="form-input" value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Electricity, Rent" autoFocus />
                </div>,

                <div className="form-row" key="catamt">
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
                </div>,

                <div className="form-group" key="date">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.dueDate}
                    onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} />
                </div>,

                <div className="form-group" key="recurring">
                  <label className="form-label">Recurring Monthly?</label>
                  <div className="flex gap-sm">
                    <button className={`chip ${form.recurring ? "selected" : ""}`}
                      onClick={() => setForm(p => ({ ...p, recurring: true }))}>Yes, Monthly</button>
                    <button className={`chip ${!form.recurring ? "selected" : ""}`}
                      onClick={() => setForm(p => ({ ...p, recurring: false }))}>One Time</button>
                  </div>
                </div>,

                <div className="flex gap-sm" key="actions" style={{ justifyContent:"flex-end", marginTop:"0.5rem" }}>
                  <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAdd}>Add Bill</button>
                </div>,
              ].map((field, i) => (
                <div
                  key={i}
                  style={{
                    animation:`formFieldIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${0.08 + i * 0.06}s both`,
                  }}
                >
                  {field}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast — spring from side ── */}
      {toast && (
        <div className="toast-container">
          <div className="toast success">
            <Icon.CheckCircle size={16} /> {toast}
          </div>
        </div>
      )}
    </div>
  );
}