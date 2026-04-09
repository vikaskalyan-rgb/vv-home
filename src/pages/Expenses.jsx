import { useState, useEffect, useMemo } from "react";
import { Icon } from "../components/Icons";

const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt        = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Food","Grocery","Transport","Shopping","Medical","Entertainment","Utilities","Education","Other"];
const DAYS       = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MONTHS     = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HDR        = { "Content-Type": "application/json" };

function today() { return new Date().toISOString().split("T")[0]; }
function thisMonthStart() {
  const d = new Date(); d.setDate(1);
  return d.toISOString().split("T")[0];
}

function fmtFull(d) {
  if (!d) return "";
  try {
    const dt  = new Date(d);
    const day = DAYS[dt.getDay()];
    const date = dt.toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
    return `${day}, ${date}`;
  } catch { return d; }
}

function fmtShort(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleDateString("en-IN", { day:"numeric", month:"short" }); }
  catch { return d; }
}

// Group expenses by date
function groupByDate(expenses) {
  const groups = {};
  expenses.forEach(e => {
    const key = e.date?.split("T")[0] || e.date || "Unknown";
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  });
  // Sort dates descending
  return Object.entries(groups).sort((a, b) => new Date(b[0]) - new Date(a[0]));
}

export default function Expenses() {
  const now = new Date();
  const [expenses, setExpenses]   = useState([]);
  const [summary, setSummary]     = useState({ today:0, thisWeek:0, thisMonth:0, thisYear:0 });
  const [loading, setLoading]     = useState(true);

  // Filters
  const [person, setPerson]       = useState("all");
  const [category, setCategory]   = useState("all");
  const [dateFrom, setDateFrom]   = useState(thisMonthStart());
  const [dateTo, setDateTo]       = useState(today());
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [modal, setModal]         = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);
  const [form, setForm]           = useState({ person:"Vikas", category:"Food", description:"", amount:"", date:today() });
  const [incomeForm, setIncomeForm] = useState({ person:"Vikas", source:"", amount:"", date:today() });
  const [toast, setToast]         = useState(null);

  const showToast = (msg, type="success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  // Load ALL expenses (we filter client-side for flexibility)
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API_URL}/expenses`, { headers: HDR }),
      fetch(`${API_URL}/expenses/summary`, { headers: HDR }),
    ])
      .then(async ([expRes, sumRes]) => {
        if (expRes.ok) {
          const data = await expRes.json();
          if (Array.isArray(data)) setExpenses(data);
        }
        if (sumRes.ok) {
          const data = await sumRes.json();
          if (data) setSummary(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Client-side filtering
  const filtered = useMemo(() => {
    const safe = Array.isArray(expenses) ? expenses : [];
    return safe.filter(e => {
      const eDate = e.date?.split("T")[0] || "";
      if (person   !== "all" && e.person   !== person)   return false;
      if (category !== "all" && e.category !== category) return false;
      if (dateFrom && eDate < dateFrom) return false;
      if (dateTo   && eDate > dateTo)   return false;
      return true;
    });
  }, [expenses, person, category, dateFrom, dateTo]);

  const grouped    = useMemo(() => groupByDate(filtered), [filtered]);
  const filteredTotal = filtered.reduce((s, e) => s + Number(e.amount || 0), 0);
  const vikasTotal    = filtered.filter(e => e.person === "Vikas").reduce((s,e) => s + Number(e.amount), 0);
  const varshaTotal   = filtered.filter(e => e.person === "Varsha").reduce((s,e) => s + Number(e.amount), 0);

  // Quick date presets
  const setPreset = (preset) => {
    const d = new Date();
    if (preset === "today") {
      setDateFrom(today()); setDateTo(today());
    } else if (preset === "week") {
      const start = new Date(d); start.setDate(d.getDate() - d.getDay());
      setDateFrom(start.toISOString().split("T")[0]); setDateTo(today());
    } else if (preset === "month") {
      setDateFrom(thisMonthStart()); setDateTo(today());
    } else if (preset === "last30") {
      const start = new Date(d); start.setDate(d.getDate() - 30);
      setDateFrom(start.toISOString().split("T")[0]); setDateTo(today());
    } else if (preset === "all") {
      setDateFrom(""); setDateTo("");
    }
  };

  const handleAdd = async () => {
    if (!form.description || !form.amount) return;
    const payload = { ...form, amount: parseFloat(form.amount) };
    try {
      const res  = await fetch(`${API_URL}/expenses`, { method:"POST", headers:HDR, body:JSON.stringify(payload) });
      const saved = res.ok ? await res.json() : null;
      setExpenses(prev => [saved || { ...payload, id:Date.now() }, ...prev]);
      setSummary(prev => ({
        ...prev,
        today:     Number(prev.today)     + payload.amount,
        thisWeek:  Number(prev.thisWeek)  + payload.amount,
        thisMonth: Number(prev.thisMonth) + payload.amount,
        thisYear:  Number(prev.thisYear)  + payload.amount,
      }));
    } catch {
      setExpenses(prev => [{ ...payload, id:Date.now() }, ...prev]);
    }
    setModal(false);
    setForm({ person:"Vikas", category:"Food", description:"", amount:"", date:today() });
    showToast("Expense added! 💸");
  };

  const handleDelete = async (id) => {
    try { await fetch(`${API_URL}/expenses/${id}`, { method:"DELETE", headers:HDR }); } catch {}
    setExpenses(prev => prev.filter(e => e.id !== id));
    showToast("Removed");
  };

  const handleAddIncome = async () => {
    if (!incomeForm.source || !incomeForm.amount) return;
    try {
      await fetch(`${API_URL}/income`, { method:"POST", headers:HDR, body:JSON.stringify({ ...incomeForm, amount:parseFloat(incomeForm.amount) }) });
    } catch {}
    setIncomeModal(false);
    setIncomeForm({ person:"Vikas", source:"", amount:"", date:today() });
    showToast("Income logged! 💰");
  };

  const activeFilters = [
    person !== "all",
    category !== "all",
    dateFrom !== thisMonthStart() || dateTo !== today(),
  ].filter(Boolean).length;

  return (
    <div>
      {/* Header */}
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">💸 <span style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Expenses</span></h1>
          <p className="page-subtitle">Track every rupee, together.</p>
        </div>
        <div className="flex gap-sm">
          <button className="btn btn-secondary btn-sm" onClick={() => setIncomeModal(true)}>
            <Icon.IndianRupee size={14} /> Income
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>
            <Icon.Plus size={14} /> Add
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="stats-grid">
        {[["Today", summary.today, Icon.Clock], ["This Week", summary.thisWeek, Icon.Calendar],
          ["This Month", summary.thisMonth, Icon.Receipt], ["This Year", summary.thisYear, Icon.TrendingUp]].map(([label, val, Ic]) => (
          <div className="stat-card pink" key={label}>
            <div className="stat-card-icon"><Ic /></div>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ fontSize:"1.3rem" }}>{fmt(val)}</div>
          </div>
        ))}
      </div>

      {/* ── FILTER BAR ── */}
      <div className="card" style={{ marginBottom:"1.25rem", padding:"1rem 1.25rem" }}>
        {/* Person chips + filter toggle */}
        <div className="flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem", marginBottom:"0.75rem" }}>
          <div className="flex gap-sm" style={{ flexWrap:"wrap" }}>
            {["all","Vikas","Varsha"].map(p => (
              <button key={p}
                className={`chip ${person === p ? "selected" : ""}`}
                onClick={() => setPerson(p)}>
                {p === "all" ? "All" : p}
              </button>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowFilters(f => !f)}
            style={{ position:"relative" }}>
            <Icon.Settings size={14} /> Filters
            {activeFilters > 0 && (
              <span style={{ position:"absolute", top:-4, right:-4, width:16, height:16, borderRadius:"50%", background:"var(--blush-500)", color:"white", fontSize:"0.6rem", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700 }}>
                {activeFilters}
              </span>
            )}
          </button>
        </div>

        {/* Date presets — always visible */}
        <div className="flex gap-sm" style={{ flexWrap:"wrap", marginBottom: showFilters ? "0.75rem" : 0 }}>
          {[["today","Today"],["week","This Week"],["month","This Month"],["last30","Last 30 Days"],["all","All Time"]].map(([key, label]) => (
            <button key={key}
              className="chip"
              style={{
                fontSize:"0.75rem", padding:"0.3rem 0.7rem",
                background: (key === "month" && dateFrom === thisMonthStart() && dateTo === today()) ||
                            (key === "today" && dateFrom === today() && dateTo === today()) ||
                            (key === "all" && !dateFrom && !dateTo)
                  ? "var(--blush-100)" : "var(--warm-50)",
                border: "1px solid var(--warm-200)", borderRadius:8, cursor:"pointer",
                fontFamily:"'Nunito',sans-serif", fontWeight:500, color:"var(--text-soft)"
              }}
              onClick={() => setPreset(key)}>
              {label}
            </button>
          ))}
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <div style={{ borderTop:"1px solid var(--warm-100)", paddingTop:"0.75rem", display:"flex", flexDirection:"column", gap:"0.75rem" }}>
            {/* Date range */}
            <div className="form-row" style={{ margin:0 }}>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">From Date</label>
                <input type="date" className="form-input" value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)} />
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">To Date</label>
                <input type="date" className="form-input" value={dateTo}
                  onChange={e => setDateTo(e.target.value)} />
              </div>
            </div>

            {/* Category filter */}
            <div>
              <label className="form-label">Category</label>
              <div className="chip-group">
                <button className={`chip ${category === "all" ? "selected" : ""}`}
                  onClick={() => setCategory("all")}>All</button>
                {CATEGORIES.map(c => (
                  <button key={c} className={`chip ${category === c ? "selected" : ""}`}
                    onClick={() => setCategory(c)}>{c}</button>
                ))}
              </div>
            </div>

            <button className="btn btn-ghost btn-sm" style={{ alignSelf:"flex-end" }}
              onClick={() => { setPerson("all"); setCategory("all"); setDateFrom(thisMonthStart()); setDateTo(today()); }}>
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Filtered totals */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0.75rem", marginBottom:"1.25rem" }}>
        {[
          ["Total", filteredTotal, "var(--blush-500)", "var(--blush-50)"],
          ["Vikas", vikasTotal,    "var(--blush-400)", "var(--warm-50)"],
          ["Varsha", varshaTotal,  "var(--mauve-deep)", "rgba(196,181,212,0.1)"],
        ].map(([label, val, color, bg]) => (
          <div key={label} style={{ background:bg, borderRadius:14, padding:"0.9rem", textAlign:"center", border:"1px solid rgba(0,0,0,0.04)" }}>
            <div className="text-sm text-soft" style={{ marginBottom:"0.25rem" }}>{label}</div>
            <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1.15rem", fontWeight:400, color }}>{fmt(val)}</div>
          </div>
        ))}
      </div>

      {/* Results count */}
      <div className="flex justify-between items-center mb-sm" style={{ marginBottom:"0.75rem" }}>
        <span className="text-sm text-soft">
          {filtered.length} expense{filtered.length !== 1 ? "s" : ""}
          {dateFrom && ` · ${fmtShort(dateFrom)}`}
          {dateFrom && dateTo && dateTo !== dateFrom && ` – ${fmtShort(dateTo)}`}
        </span>
      </div>

      {/* Expenses grouped by date */}
      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}>
          <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          <div className="text-sm mt-md text-soft">Loading expenses...</div>
        </div>
      ) : grouped.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon"><Icon.Receipt /></div>
            <div className="empty-state-text">No expenses found</div>
            <div className="empty-state-sub">Try changing the filters or add a new expense</div>
          </div>
        </div>
      ) : (
        grouped.map(([dateKey, dayExpenses]) => {
          const dayTotal = dayExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
          return (
            <div key={dateKey} style={{ marginBottom:"1rem" }}>
              {/* Date header */}
              <div className="flex justify-between items-center" style={{ padding:"0.4rem 0.25rem 0.5rem", marginBottom:"0.4rem" }}>
                <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:"0.85rem", color:"var(--text-soft)" }}>
                  {fmtFull(dateKey)}
                </span>
                <span style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"0.95rem", color:"var(--blush-500)", fontWeight:400 }}>
                  {fmt(dayTotal)}
                </span>
              </div>

              {/* Day's expenses */}
              <div className="card" style={{ padding:0, overflow:"hidden" }}>
                {dayExpenses.map((e, idx) => (
                  <div key={e.id} className="flex items-center gap-sm"
                    style={{
                      padding:"0.85rem 1rem",
                      borderBottom: idx < dayExpenses.length - 1 ? "1px solid var(--warm-100)" : "none",
                      transition:"background 0.15s"
                    }}>
                    {/* Avatar */}
                    <div style={{
                      width:36, height:36, borderRadius:"50%", flexShrink:0,
                      background: e.person === "Vikas" ? "var(--blush-50)" : "rgba(196,181,212,0.2)",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontFamily:"'Bodoni Moda',serif", fontSize:"0.9rem", fontWeight:600,
                      color: e.person === "Vikas" ? "var(--blush-500)" : "var(--mauve-deep)"
                    }}>
                      {e.person?.[0]}
                    </div>

                    {/* Info */}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div className="fw-600 text-sm" style={{ marginBottom:"0.1rem" }}>{e.description}</div>
                      <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap" }}>
                        <span className={`badge ${e.person === "Vikas" ? "badge-pink" : "badge-mauve"}`} style={{ fontSize:"0.68rem" }}>
                          {e.person}
                        </span>
                        <span className="badge badge-gray" style={{ fontSize:"0.68rem" }}>{e.category}</span>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="fw-600" style={{ color:"var(--blush-500)", fontFamily:"'Bodoni Moda',serif", fontSize:"1rem", marginRight:"0.5rem" }}>
                      {fmt(e.amount)}
                    </div>

                    {/* Delete */}
                    <button className="btn btn-icon btn-danger btn-sm" onClick={() => handleDelete(e.id)}>
                      <Icon.Trash size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}

      {/* Add Expense Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Expense</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Person</label>
                <select className="form-select" value={form.person} onChange={e => setForm(p => ({ ...p, person:e.target.value }))}>
                  <option>Vikas</option><option>Varsha</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm(p => ({ ...p, category:e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" value={form.description} onChange={e => setForm(p => ({ ...p, description:e.target.value }))} placeholder="What was this for?" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={form.amount} onChange={e => setForm(p => ({ ...p, amount:e.target.value }))} placeholder="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={form.date} onChange={e => setForm(p => ({ ...p, date:e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add Expense</button>
            </div>
          </div>
        </div>
      )}

      {/* Income Modal */}
      {incomeModal && (
        <div className="modal-overlay" onClick={() => setIncomeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Log Income</div>
              <button className="modal-close" onClick={() => setIncomeModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Person</label>
              <select className="form-select" value={incomeForm.person} onChange={e => setIncomeForm(p => ({ ...p, person:e.target.value }))}>
                <option>Vikas</option><option>Varsha</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Source</label>
              <input className="form-input" value={incomeForm.source} onChange={e => setIncomeForm(p => ({ ...p, source:e.target.value }))} placeholder="Salary, freelance, etc." />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={incomeForm.amount} onChange={e => setIncomeForm(p => ({ ...p, amount:e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={incomeForm.date} onChange={e => setIncomeForm(p => ({ ...p, date:e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setIncomeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddIncome}>Log Income</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === "success" ? <Icon.CheckCircle size={16} /> : <Icon.AlertCircle size={16} />}
            {toast.msg}
          </div>
        </div>
      )}
    </div>
  );
}