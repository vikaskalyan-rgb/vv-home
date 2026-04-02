import { useState } from "react";
import { Icon } from "../components/Icons";

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const MOCK = {
  totalIncome: 85000, totalExpenses: 32400, totalSavings: 15000,
  vikasExpenses: 18200, varshaExpenses: 14200, milkThisMonth: 768,
  maidDaysPresent: 18, maidDaysAbsent: 4,
  savingsGoals: [
    { name: "Emergency Fund", target: 50000, current: 18000 },
    { name: "Vacation",        target: 30000, current: 8500  },
    { name: "New Appliance",   target: 15000, current: 12000 },
  ],
  recentExpenses: [
    { id:1, person:"Vikas",  category:"Food",      description:"Lunch",    amount:180,  date:"2025-03-30" },
    { id:2, person:"Varsha", category:"Shopping",  description:"Saree",    amount:1500, date:"2025-03-29" },
    { id:3, person:"Vikas",  category:"Transport", description:"Petrol",   amount:800,  date:"2025-03-28" },
    { id:4, person:"Varsha", category:"Grocery",   description:"Groceries",amount:450,  date:"2025-03-27" },
  ],
  upcomingBills: [
    { name:"Rent",        amount:12000, daysLeft:1 },
    { name:"Electricity", amount:1200,  daysLeft:5 },
    { name:"Jio Fiber",   amount:999,   daysLeft:8 },
  ],
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
}

export default function Dashboard() {
  const [stats] = useState(MOCK);
  const savings    = Number(stats.totalIncome) - Number(stats.totalExpenses);
  const savingsPct = stats.totalIncome ? Math.round((savings / stats.totalIncome) * 100) : 0;
  const monthName  = new Date().toLocaleString("default", { month: "long" });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Good {greeting()}, <em>Vikas & Varsha</em></h1>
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
            {savingsPct > 20 ? <Icon.TrendingUp size={12}/> : <Icon.TrendingDown size={12}/>}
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
                  <div className={`progress-fill ${color}`} style={{ width:`${stats.totalExpenses ? (val/stats.totalExpenses)*100 : 0}%` }} />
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
          <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
            {stats.savingsGoals.map((g, i) => {
              const pct = g.target ? Math.min(100, Math.round((g.current/g.target)*100)) : 0;
              return (
                <div key={i}>
                  <div className="flex justify-between mb-sm">
                    <span className="text-sm fw-600">{g.name}</span>
                    <span className="text-sm text-soft">{fmt(g.current)} / {fmt(g.target)}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill sage" style={{ width:`${pct}%` }} />
                  </div>
                  <div className="text-sm text-muted mt-sm">{pct}% saved</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Expenses */}
        <div className="card">
          <div className="card-title"><Icon.Receipt /> Recent Expenses</div>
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
                    {e.person?.[0]}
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
        </div>

        {/* Upcoming Bills */}
        <div className="card">
          <div className="card-title"><Icon.Bell /> Upcoming Bills</div>
          <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
            {stats.upcomingBills.map((b, i) => (
              <div key={i} className="flex justify-between items-center">
                <div>
                  <div className="text-sm fw-600">{b.name}</div>
                  <div className="text-sm text-soft">Due in {b.daysLeft} day{b.daysLeft!==1?"s":""}</div>
                </div>
                <div className="flex items-center gap-sm">
                  <span className="text-sm fw-600">{fmt(b.amount)}</span>
                  <span className={`badge ${b.daysLeft<=3?"badge-pink":"badge-lavender"}`}>
                    {b.daysLeft<=3 ? <><Icon.AlertCircle size={11}/> Soon</> : <><Icon.Calendar size={11}/> {b.daysLeft}d</>}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Maid Summary */}
        <div className="card">
          <div className="card-title"><Icon.Broom /> Maid This Month</div>
          <div className="flex gap-md">
            {[["Present", stats.maidDaysPresent, "var(--sage-light)", "var(--sage-deep)"], ["Absent", stats.maidDaysAbsent, "var(--blush-50)", "var(--blush-500)"]].map(([label, val, bg, color]) => (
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
            {stats.upcomingBills.some(b=>b.daysLeft<=3) && (
              <div className="flex items-center gap-sm">
                <Icon.AlertCircle size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                <span className="text-sm">Bills are due very soon — don't forget!</span>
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