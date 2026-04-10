import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
}

function thisMonthStart() {
  const d = new Date(); d.setDate(1);
  return d.toISOString().split("T")[0];
}
function today() { return new Date().toISOString().split("T")[0]; }

const PRESETS = [
  { label: "This Month", key: "month" },
  { label: "Last Month", key: "last-month" },
  { label: "Last 30d",   key: "last30" },
  { label: "This Year",  key: "year" },
];

function getPresetDates(key) {
  const now = new Date();
  if (key === "month") {
    const s = new Date(now.getFullYear(), now.getMonth(), 1);
    const e = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return [s.toISOString().split("T")[0], e.toISOString().split("T")[0]];
  }
  if (key === "last-month") {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const e = new Date(now.getFullYear(), now.getMonth(), 0);
    return [s.toISOString().split("T")[0], e.toISOString().split("T")[0]];
  }
  if (key === "last30") {
    const s = new Date(now); s.setDate(now.getDate() - 30);
    return [s.toISOString().split("T")[0], today()];
  }
  if (key === "year") {
    return [`${now.getFullYear()}-01-01`, today()];
  }
  return [thisMonthStart(), today()];
}

const EMPTY = {
  totalIncome: 0, totalExpenses: 0, totalSavings: 0,
  vikasIncome: 0, vikasExpenses: 0, vikasSavings: 0,
  varshaIncome: 0, varshaExpenses: 0, varshaSavings: 0,
  milkThisMonth: 0, maidDaysPresent: 0, maidDaysAbsent: 0,
  savingsGoals: [], recentExpenses: [], upcomingBills: [],
};

export default function Dashboard() {
  const [stats, setStats]       = useState(EMPTY);
  const [loading, setLoading]   = useState(true);
  const [preset, setPreset]     = useState("month");
  const [dateFrom, setDateFrom] = useState(thisMonthStart());
  const [dateTo, setDateTo]     = useState(today());
  const [showFilters, setShowFilters] = useState(false);

  const load = (from, to) => {
    setLoading(true);
    fetch(`${API_URL}/dashboard?from=${from}&to=${to}`, {
      headers: { "Content-Type": "application/json" }
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) setStats({ ...EMPTY, ...data,
          savingsGoals:   Array.isArray(data.savingsGoals)   ? data.savingsGoals   : [],
          recentExpenses: Array.isArray(data.recentExpenses) ? data.recentExpenses : [],
          upcomingBills:  Array.isArray(data.upcomingBills)  ? data.upcomingBills  : [],
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const [from, to] = getPresetDates("month");
    setDateFrom(from);
    setDateTo(to);
    load(from, to);
  }, []);

  const applyPreset = (key) => {
    setPreset(key);
    const [from, to] = getPresetDates(key);
    setDateFrom(from); setDateTo(to);
    load(from, to);
  };

  const applyCustom = () => {
    setPreset(null);
    load(dateFrom, dateTo);
    setShowFilters(false);
  };

  const fmtRange = () => {
    const s = new Date(dateFrom).toLocaleDateString("en-IN", { day:"numeric", month:"short" });
    const e = new Date(dateTo).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
    return dateFrom === dateTo ? s : `${s} – ${e}`;
  };

  const totalSavings = Number(stats.totalIncome) - Number(stats.totalExpenses);
  const savingsPct   = Number(stats.totalIncome) > 0
    ? Math.round((totalSavings / Number(stats.totalIncome)) * 100) : 0;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          Good {greeting()}, <em style={{ color:"var(--blush-500)" }}>Vikas & Varsha</em>
        </h1>
        <p className="page-subtitle">{fmtRange()} · Family Overview</p>
      </div>

      {/* ── DATE FILTER BAR ── */}
      <div className="card" style={{ padding:"0.9rem 1.1rem", marginBottom:"1.25rem" }}>
        <div className="flex gap-sm" style={{ flexWrap:"wrap", marginBottom:"0.6rem" }}>
          {PRESETS.map(p => (
            <button key={p.key}
              onClick={() => applyPreset(p.key)}
              style={{
                fontSize:"0.78rem", padding:"0.3rem 0.75rem",
                borderRadius:8, cursor:"pointer",
                fontFamily:"'Nunito',sans-serif", fontWeight: preset===p.key ? 700 : 500,
                background: preset===p.key ? "var(--blush-500)" : "var(--warm-50)",
                color: preset===p.key ? "white" : "var(--text-soft)",
                border: preset===p.key ? "none" : "1px solid var(--warm-200)",
                transition:"all 0.15s"
              }}>
              {p.label}
            </button>
          ))}
          <button onClick={() => setShowFilters(f => !f)}
            style={{
              fontSize:"0.78rem", padding:"0.3rem 0.75rem",
              borderRadius:8, cursor:"pointer",
              fontFamily:"'Nunito',sans-serif", fontWeight: showFilters ? 700 : 500,
              background: showFilters ? "var(--blush-50)" : "var(--warm-50)",
              color: showFilters ? "var(--blush-500)" : "var(--text-soft)",
              border:`1px solid ${showFilters ? "var(--blush-300)" : "var(--warm-200)"}`,
            }}>
            <Icon.Settings size={12} style={{ marginRight:4 }} />Custom
          </button>
        </div>
        {showFilters && (
          <div style={{ borderTop:"1px solid var(--warm-100)", paddingTop:"0.75rem", display:"flex", gap:"0.75rem", alignItems:"flex-end", flexWrap:"wrap" }}>
            <div className="form-group" style={{ margin:0, flex:1, minWidth:130 }}>
              <label className="form-label">From</label>
              <input type="date" className="form-input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="form-group" style={{ margin:0, flex:1, minWidth:130 }}>
              <label className="form-label">To</label>
              <input type="date" className="form-input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-sm" onClick={applyCustom} style={{ marginBottom:2 }}>Apply</button>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"40vh", gap:"1rem" }}>
          <div className="login-spinner" style={{ width:36, height:36, borderWidth:3, borderTopColor:"var(--blush-400)" }} />
          <p className="text-soft">Loading...</p>
        </div>
      ) : (
        <>
          {/* ── VIKAS CARD ── */}
          <div className="card" style={{ marginBottom:"1rem", background:"linear-gradient(135deg,rgba(236,89,148,0.06),rgba(253,248,250,0.8))", border:"1.5px solid rgba(236,89,148,0.15)" }}>
            <div className="flex items-center gap-sm" style={{ marginBottom:"1rem" }}>
              <div style={{ width:38, height:38, borderRadius:"50%", background:"var(--blush-500)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem" }}>V</div>
              <div>
                <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem", fontWeight:600 }}>Vikas</div>
                <div className="text-sm text-soft">Personal summary</div>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0.75rem" }}>
              {[
                ["Income",   stats.vikasIncome,   "var(--sage-deep)"],
                ["Expenses", stats.vikasExpenses,  "var(--blush-500)"],
                ["Saved",    Number(stats.vikasIncome)-Number(stats.vikasExpenses), Number(stats.vikasIncome)-Number(stats.vikasExpenses) >= 0 ? "var(--sage-deep)" : "var(--blush-500)"],
              ].map(([label, val, color]) => (
                <div key={label} style={{ textAlign:"center", padding:"0.75rem 0.5rem", background:"rgba(255,255,255,0.7)", borderRadius:12 }}>
                  <div className="text-sm text-soft" style={{ marginBottom:"0.25rem" }}>{label}</div>
                  <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1rem", color, fontWeight:400 }}>{fmt(val)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── VARSHA CARD ── */}
          <div className="card" style={{ marginBottom:"1.25rem", background:"linear-gradient(135deg,rgba(196,181,212,0.1),rgba(253,248,250,0.8))", border:"1.5px solid rgba(196,181,212,0.3)" }}>
            <div className="flex items-center gap-sm" style={{ marginBottom:"1rem" }}>
              <div style={{ width:38, height:38, borderRadius:"50%", background:"var(--mauve-deep)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem" }}>V</div>
              <div>
                <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem", fontWeight:600 }}>Varsha</div>
                <div className="text-sm text-soft">Personal summary</div>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0.75rem" }}>
              {[
                ["Income",   stats.varshaIncome,   "var(--sage-deep)"],
                ["Expenses", stats.varshaExpenses,  "var(--blush-500)"],
                ["Saved",    Number(stats.varshaIncome)-Number(stats.varshaExpenses), Number(stats.varshaIncome)-Number(stats.varshaExpenses) >= 0 ? "var(--sage-deep)" : "var(--blush-500)"],
              ].map(([label, val, color]) => (
                <div key={label} style={{ textAlign:"center", padding:"0.75rem 0.5rem", background:"rgba(255,255,255,0.7)", borderRadius:12 }}>
                  <div className="text-sm text-soft" style={{ marginBottom:"0.25rem" }}>{label}</div>
                  <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1rem", color, fontWeight:400 }}>{fmt(val)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── FAMILY TOTALS ── */}
          <div className="stats-grid" style={{ marginBottom:"1.25rem" }}>
            <div className="stat-card pink">
              <div className="stat-card-icon"><Icon.IndianRupee /></div>
              <div className="stat-label">Family Income</div>
              <div className="stat-value">{fmt(stats.totalIncome)}</div>
            </div>
            <div className="stat-card mauve">
              <div className="stat-card-icon"><Icon.Receipt /></div>
              <div className="stat-label">Family Expenses</div>
              <div className="stat-value">{fmt(stats.totalExpenses)}</div>
            </div>
            <div className="stat-card sage">
              <div className="stat-card-icon"><Icon.PiggyBank /></div>
              <div className="stat-label">Family Saved</div>
              <div className="stat-value">{fmt(totalSavings)}</div>
              <div className={`stat-change ${savingsPct >= 20 ? "up" : "down"}`}>
                {savingsPct >= 20 ? <Icon.TrendingUp size={12} /> : <Icon.TrendingDown size={12} />}
                {savingsPct}% of income
              </div>
            </div>
            <div className="stat-card lavender">
              <div className="stat-card-icon"><Icon.Milk /></div>
              <div className="stat-label">Milk This Month</div>
              <div className="stat-value">{fmt(stats.milkThisMonth)}</div>
            </div>
          </div>

          <div className="cards-grid">
            {/* Expense Split */}
            <div className="card">
              <div className="card-title"><Icon.User /> Expense Split</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
                {[["Vikas", stats.vikasExpenses, "pink"], ["Varsha", stats.varshaExpenses, "mauve"]].map(([name, val, color]) => (
                  <div key={name}>
                    <div className="flex justify-between mb-sm">
                      <span className="text-sm fw-600">{name}</span>
                      <span className="text-sm text-pink">{fmt(val)}</span>
                    </div>
                    <div className="progress-bar">
                      <div className={`progress-fill ${color}`}
                        style={{ width:`${Number(stats.totalExpenses) > 0 ? (Number(val)/Number(stats.totalExpenses))*100 : 0}%` }} />
                    </div>
                  </div>
                ))}
                <div className="divider" style={{ margin:"0.25rem 0" }} />
                <div className="flex justify-between">
                  <span className="text-sm text-soft">Total</span>
                  <span className="text-sm fw-600">{fmt(stats.totalExpenses)}</span>
                </div>
              </div>
            </div>

            {/* Savings Goals */}
            <div className="card">
              <div className="card-title"><Icon.Target /> Savings Goals</div>
              {stats.savingsGoals.length === 0 ? (
                <div className="empty-state" style={{ padding:"1.5rem" }}>
                  <div className="empty-state-icon"><Icon.PiggyBank /></div>
                  <div className="empty-state-text">No goals yet</div>
                  <div className="empty-state-sub">Go to Savings to create one!</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
                  {stats.savingsGoals.map((g, i) => {
                    const pct = Number(g.target) > 0 ? Math.min(100, Math.round((Number(g.current)/Number(g.target))*100)) : 0;
                    return (
                      <div key={i}>
                        <div className="flex justify-between mb-sm">
                          <span className="text-sm fw-600">{g.name}</span>
                          <span className="text-sm text-soft">{fmt(g.current)} / {fmt(g.target)}</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill sage" style={{ width:`${pct}%` }} />
                        </div>
                        <div className="text-sm text-soft mt-sm">{pct}% saved</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Expenses */}
            <div className="card">
              <div className="card-title"><Icon.Receipt /> Recent Expenses</div>
              {stats.recentExpenses.length === 0 ? (
                <div className="empty-state" style={{ padding:"1.5rem" }}>
                  <div className="empty-state-icon"><Icon.Wallet /></div>
                  <div className="empty-state-text">No expenses in range</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                  {stats.recentExpenses.map((e, i) => (
                    <div key={e.id || i} className="flex justify-between items-center">
                      <div className="flex items-center gap-sm">
                        <div style={{
                          width:34, height:34, borderRadius:"50%", flexShrink:0,
                          background: e.person==="Vikas" ? "var(--blush-50)" : "rgba(196,181,212,0.2)",
                          display:"flex", alignItems:"center", justifyContent:"center",
                          color: e.person==="Vikas" ? "var(--blush-500)" : "var(--mauve-deep)",
                          fontFamily:"'Bodoni Moda',serif", fontSize:"0.9rem", fontWeight:600
                        }}>{e.person?.[0]||"?"}</div>
                        <div>
                          <div className="text-sm fw-600">{e.description}</div>
                          <div className="text-sm text-soft">{e.person} · {e.category}</div>
                        </div>
                      </div>
                      <div className="text-sm text-pink fw-600">{fmt(e.amount)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Bills */}
            <div className="card">
              <div className="card-title"><Icon.Bell /> Upcoming Bills</div>
              {stats.upcomingBills.length === 0 ? (
                <div className="empty-state" style={{ padding:"1.5rem" }}>
                  <div className="empty-state-icon"><Icon.CheckCircle /></div>
                  <div className="empty-state-text">All bills paid!</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                  {stats.upcomingBills.map((b, i) => (
                    <div key={i} className="flex justify-between items-center">
                      <div>
                        <div className="text-sm fw-600">{b.name}</div>
                        <div className="text-sm text-soft">Due in {b.daysLeft} day{b.daysLeft!==1?"s":""}</div>
                      </div>
                      <div className="flex items-center gap-sm">
                        <span className="text-sm fw-600">{fmt(b.amount)}</span>
                        <span className={`badge ${Number(b.daysLeft)<=3?"badge-pink":"badge-lavender"}`}>
                          {Number(b.daysLeft)<=3 ? <><Icon.AlertCircle size={10}/> Soon</> : <>{b.daysLeft}d</>}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Maid */}
            <div className="card">
              <div className="card-title"><Icon.Broom /> Maid This Period</div>
              <div className="flex gap-md">
                {[["Present", stats.maidDaysPresent, "var(--sage-light)", "var(--sage-deep)"],
                  ["Absent",  stats.maidDaysAbsent,  "var(--blush-50)",  "var(--blush-500)"]].map(([label, val, bg, color]) => (
                  <div key={label} style={{ flex:1, textAlign:"center", padding:"1rem", background:bg, borderRadius:14 }}>
                    <div style={{ fontSize:"2rem", fontFamily:"'Bodoni Moda',serif", color }}>{val}</div>
                    <div className="text-sm text-soft">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Insight */}
            <div className="card" style={{ background:"linear-gradient(135deg,rgba(247,168,200,0.1),rgba(196,181,212,0.08))", border:"1px solid rgba(247,168,200,0.3)" }}>
              <div className="card-title"><Icon.Sparkles /> Insights</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.65rem" }}>
                {totalSavings > 0 && (
                  <div className="flex items-center gap-sm">
                    <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                    <span className="text-sm">Family saved <strong>{fmt(totalSavings)}</strong> in this period!</span>
                  </div>
                )}
                {totalSavings <= 0 && Number(stats.totalExpenses) > 0 && (
                  <div className="flex items-center gap-sm">
                    <Icon.AlertCircle size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                    <span className="text-sm">Expenses exceed income — watch spending!</span>
                  </div>
                )}
                {Number(stats.vikasSavings) > 0 && (
                  <div className="flex items-center gap-sm">
                    <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                    <span className="text-sm">Vikas saved <strong>{fmt(stats.vikasSavings)}</strong></span>
                  </div>
                )}
                {Number(stats.varshaSavings) > 0 && (
                  <div className="flex items-center gap-sm">
                    <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                    <span className="text-sm">Varsha saved <strong>{fmt(stats.varshaSavings)}</strong></span>
                  </div>
                )}
                {stats.upcomingBills.some(b => Number(b.daysLeft) <= 3) && (
                  <div className="flex items-center gap-sm">
                    <Icon.AlertCircle size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                    <span className="text-sm">Some bills are due very soon!</span>
                  </div>
                )}
                <div className="flex items-center gap-sm">
                  <Icon.Heart size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                  <span className="text-sm">You're doing great together as a family!</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}