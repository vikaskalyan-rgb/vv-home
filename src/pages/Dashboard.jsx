import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("vv_token") || ""}`,
  };
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
}

const EMPTY = {
  totalIncome: 0, totalExpenses: 0, totalSavings: 0,
  vikasExpenses: 0, varshaExpenses: 0, milkThisMonth: 0,
  maidDaysPresent: 0, maidDaysAbsent: 0,
  savingsGoals: [], recentExpenses: [], upcomingBills: [],
};

export default function Dashboard() {
  const [stats, setStats]     = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/dashboard`, { headers: getHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) {
          setStats({
            ...EMPTY,
            ...data,
            savingsGoals:   Array.isArray(data.savingsGoals)   ? data.savingsGoals   : [],
            recentExpenses: Array.isArray(data.recentExpenses) ? data.recentExpenses : [],
            upcomingBills:  Array.isArray(data.upcomingBills)  ? data.upcomingBills  : [],
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const savings    = Number(stats.totalIncome) - Number(stats.totalExpenses);
  const savingsPct = Number(stats.totalIncome) > 0
    ? Math.round((savings / Number(stats.totalIncome)) * 100) : 0;
  const monthName  = new Date().toLocaleString("default", { month: "long" });

  if (loading) {
    return (
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"60vh", gap:"1rem" }}>
        <div className="login-spinner" style={{ width:36, height:36, borderWidth:3, borderTopColor:"var(--blush-400)" }} />
        <p className="text-soft">Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Good {greeting()}, <em style={{ color:"var(--blush-500)" }}>Vikas & Varsha</em></h1>
        <p className="page-subtitle">{monthName} {new Date().getFullYear()} · Here's how you're doing</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.IndianRupee /></div>
          <div className="stat-label">Monthly Income</div>
          <div className="stat-value">{fmt(stats.totalIncome)}</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.Receipt /></div>
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value">{fmt(stats.totalExpenses)}</div>
        </div>
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.PiggyBank /></div>
          <div className="stat-label">Saved This Month</div>
          <div className="stat-value">{fmt(savings)}</div>
          <div className={`stat-change ${savingsPct > 20 ? "up" : "down"}`}>
            {savingsPct > 20
              ? <Icon.TrendingUp size={12} />
              : <Icon.TrendingDown size={12} />}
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
                const pct = Number(g.target) > 0
                  ? Math.min(100, Math.round((Number(g.current)/Number(g.target))*100)) : 0;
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
              <div className="empty-state-text">No expenses yet</div>
              <div className="empty-state-sub">Add your first expense!</div>
            </div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
              {stats.recentExpenses.map((e, i) => (
                <div key={e.id || i} className="flex justify-between items-center">
                  <div className="flex items-center gap-sm">
                    <div style={{
                      width:36, height:36, borderRadius:"50%", flexShrink:0,
                      background: e.person==="Vikas" ? "var(--blush-50)" : "var(--mauve-light)",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      color: e.person==="Vikas" ? "var(--blush-500)" : "var(--mauve-deep)",
                      fontFamily:"'Bodoni Moda',serif", fontSize:"0.9rem", fontWeight:600
                    }}>
                      {e.person?.[0] || "?"}
                    </div>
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
                    <div className="text-sm text-soft">
                      Due in {b.daysLeft} day{b.daysLeft !== 1 ? "s" : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-sm">
                    <span className="text-sm fw-600">{fmt(b.amount)}</span>
                    <span className={`badge ${Number(b.daysLeft) <= 3 ? "badge-pink" : "badge-lavender"}`}>
                      {Number(b.daysLeft) <= 3
                        ? <><Icon.AlertCircle size={10}/> Soon</>
                        : <><Icon.Calendar size={10}/> {b.daysLeft}d</>}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Maid Summary */}
        <div className="card">
          <div className="card-title"><Icon.Broom /> Maid This Month</div>
          <div className="flex gap-md">
            {[["Present", stats.maidDaysPresent, "var(--sage-light)", "var(--sage-deep)"],
              ["Absent",  stats.maidDaysAbsent,  "var(--blush-50)",  "var(--blush-500)"]].map(([label, val, bg, color]) => (
              <div key={label} style={{ flex:1, textAlign:"center", padding:"1rem", background:bg, borderRadius:14 }}>
                <div style={{ fontSize:"2rem", fontFamily:"'Bodoni Moda',serif", fontWeight:400, color }}>{val}</div>
                <div className="text-sm text-soft">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Insight card */}
        <div className="card" style={{ background:"linear-gradient(135deg,rgba(247,168,200,0.1),rgba(196,181,212,0.08))", border:"1px solid rgba(247,168,200,0.3)" }}>
          <div className="card-title"><Icon.Sparkles /> This Month</div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.65rem" }}>
            {savings > 0 && (
              <div className="flex items-center gap-sm">
                <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                <span className="text-sm">You saved <strong>{fmt(savings)}</strong> this month!</span>
              </div>
            )}
            {savings <= 0 && Number(stats.totalExpenses) > 0 && (
              <div className="flex items-center gap-sm">
                <Icon.AlertCircle size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                <span className="text-sm">Expenses exceed income this month — watch out!</span>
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
    </div>
  );
}