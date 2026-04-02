import { useState } from "react";

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Food","Grocery","Transport","Shopping","Medical","Entertainment","Utilities","Education","Other"];

const MOCK_EXPENSES = [
  { id: 1, person: "Vikas",  category: "Food",      description: "Lunch",             amount: 180,  date: "2025-03-30" },
  { id: 2, person: "Varsha", category: "Shopping",  description: "Saree",             amount: 1500, date: "2025-03-29" },
  { id: 3, person: "Vikas",  category: "Transport", description: "Petrol",            amount: 800,  date: "2025-03-28" },
  { id: 4, person: "Varsha", category: "Grocery",   description: "Vegetables & fruits",amount: 450, date: "2025-03-27" },
];
const MOCK_SUMMARY = { today: 680, thisWeek: 3200, thisMonth: 32400, thisYear: 98000 };

function today() { return new Date().toISOString().split("T")[0]; }
function fmtDate(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
  catch { return d; }
}

export default function Expenses() {
  const [expenses, setExpenses]   = useState(MOCK_EXPENSES);
  const [summary]                 = useState(MOCK_SUMMARY);
  const [filter, setFilter]       = useState("all");
  const [modal, setModal]         = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);
  const [form, setForm]           = useState({ person: "Vikas", category: "Food", description: "", amount: "", date: today() });
  const [incomeForm, setIncomeForm] = useState({ person: "Vikas", source: "", amount: "", date: today() });
  const [toast, setToast]         = useState(null);

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const safeExpenses = Array.isArray(expenses) ? expenses : [];

  const handleAdd = () => {
    if (!form.description || !form.amount) return;
    const entry = { ...form, id: Date.now(), amount: parseFloat(form.amount) };
    setExpenses(prev => [entry, ...(Array.isArray(prev) ? prev : [])]);
    setModal(false);
    setForm({ person: "Vikas", category: "Food", description: "", amount: "", date: today() });
    showToast("Expense added! 💸");
  };

  const handleDelete = (id) => {
    setExpenses(prev => (Array.isArray(prev) ? prev : []).filter(e => e.id !== id));
    showToast("Removed");
  };

  const handleAddIncome = () => {
    if (!incomeForm.source || !incomeForm.amount) return;
    setIncomeModal(false);
    setIncomeForm({ person: "Vikas", source: "", amount: "", date: today() });
    showToast("Income logged! 💰");
  };

  const filtered = filter === "all" ? safeExpenses : safeExpenses.filter(e => e.person === filter);
  const vikasTotal   = safeExpenses.filter(e => e.person === "Vikas").reduce((s, e) => s + Number(e.amount), 0);
  const varshaTotal  = safeExpenses.filter(e => e.person === "Varsha").reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 className="page-title">💸 <span>Expenses</span></h1>
          <p className="page-subtitle">Track every rupee, together.</p>
        </div>
        <div className="flex gap-sm">
          <button className="btn btn-secondary btn-sm" onClick={() => setIncomeModal(true)}>+ Income</button>
          <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>+ Add</button>
        </div>
      </div>

      {/* Summary */}
      <div className="stats-grid">
        {[["Today", summary.today], ["This Week", summary.thisWeek], ["This Month", summary.thisMonth], ["This Year", summary.thisYear]].map(([label, val]) => (
          <div className="stat-card rose" key={label}>
            <div className="stat-label">{label}</div>
            <div className="stat-value" style={{ fontSize: "1.4rem" }}>{fmt(val)}</div>
          </div>
        ))}
      </div>

      {/* Person split */}
      <div className="cards-grid" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: "1.5rem" }}>
        <div className="stat-card rose" style={{ padding: "1rem" }}>
          <div className="stat-icon" style={{ fontSize: "1.2rem" }}>👨</div>
          <div className="stat-label">Vikas</div>
          <div className="stat-value" style={{ fontSize: "1.4rem" }}>{fmt(vikasTotal)}</div>
        </div>
        <div className="stat-card sage" style={{ padding: "1rem" }}>
          <div className="stat-icon" style={{ fontSize: "1.2rem" }}>👩</div>
          <div className="stat-label">Varsha</div>
          <div className="stat-value" style={{ fontSize: "1.4rem" }}>{fmt(varshaTotal)}</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-sm mb-md" style={{ flexWrap: "wrap" }}>
        {["all", "Vikas", "Varsha"].map(f => (
          <button key={f} className={`chip ${filter === f ? "selected" : ""}`} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Person</th>
                <th>Description</th>
                <th className="hide-mobile">Category</th>
                <th className="hide-mobile">Date</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <div className="empty-state-icon">💸</div>
                    <div className="empty-state-text">No expenses yet</div>
                    <div className="empty-state-sub">Add your first expense!</div>
                  </div>
                </td></tr>
              ) : filtered.map(e => (
                <tr key={e.id}>
                  <td><span className={`badge ${e.person === "Vikas" ? "badge-rose" : "badge-sage"}`}>{e.person}</span></td>
                  <td className="fw-600">{e.description}</td>
                  <td className="hide-mobile"><span className="badge badge-gray">{e.category}</span></td>
                  <td className="hide-mobile text-muted">{fmtDate(e.date)}</td>
                  <td className="text-rose fw-600">{fmt(e.amount)}</td>
                  <td><button className="btn btn-icon btn-danger btn-sm" onClick={() => handleDelete(e.id)}>🗑</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Expense 💸</div>
              <button className="modal-close" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Person</label>
                <select className="form-select" value={form.person} onChange={e => setForm(p => ({ ...p, person: e.target.value }))}>
                  <option>Vikas</option><option>Varsha</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="What was this for?" autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent: "flex-end", marginTop: "0.5rem" }}>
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
              <div className="modal-title">Log Income 💰</div>
              <button className="modal-close" onClick={() => setIncomeModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Person</label>
              <select className="form-select" value={incomeForm.person} onChange={e => setIncomeForm(p => ({ ...p, person: e.target.value }))}>
                <option>Vikas</option><option>Varsha</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Source</label>
              <input className="form-input" value={incomeForm.source} onChange={e => setIncomeForm(p => ({ ...p, source: e.target.value }))} placeholder="Salary, freelance, etc." />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={incomeForm.amount} onChange={e => setIncomeForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={incomeForm.date} onChange={e => setIncomeForm(p => ({ ...p, date: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-sm" style={{ justifyContent: "flex-end", marginTop: "0.5rem" }}>
              <button className="btn btn-ghost" onClick={() => setIncomeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddIncome}>Log Income</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className={`toast ${toast.type}`}>{toast.type === "success" ? "✅" : "❌"} {toast.msg}</div></div>}
    </div>
  );
}