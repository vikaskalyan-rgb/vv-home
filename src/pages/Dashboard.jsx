import { useState, useEffect, useRef, useCallback } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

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
  if (key === "year") return [`${now.getFullYear()}-01-01`, today()];
  return [thisMonthStart(), today()];
}

const EMPTY = {
  totalIncome:0, totalExpenses:0, totalSavings:0,
  vikasIncome:0, vikasExpenses:0, vikasSavings:0,
  varshaIncome:0, varshaExpenses:0, varshaSavings:0,
  milkThisMonth:0, maidDaysPresent:0, maidDaysAbsent:0,
  savingsGoals:[], recentExpenses:[], upcomingBills:[],
};

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes slideFromLeft {
    from { opacity:0; transform:translateX(-28px) scale(0.97); }
    to   { opacity:1; transform:translateX(0)     scale(1); }
  }
  @keyframes slideFromRight {
    from { opacity:0; transform:translateX(28px) scale(0.97); }
    to   { opacity:1; transform:translateX(0)    scale(1); }
  }
  @keyframes statCardIn {
    from { opacity:0; transform:translateY(18px) scale(0.93); }
    to   { opacity:1; transform:translateY(0)    scale(1); }
  }
  @keyframes rowCascadeIn {
    from { opacity:0; transform:translateX(-12px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes insightPopIn {
    from { opacity:0; transform:translateY(8px) scale(0.94); }
    to   { opacity:1; transform:translateY(0)   scale(1); }
  }
  @keyframes filterSlideDown {
    from { opacity:0; transform:translateY(-10px); max-height:0; }
    to   { opacity:1; transform:translateY(0);     max-height:200px; }
  }
  @keyframes progressGrow {
    from { width:0%; }
    to   { width:var(--target-w); }
  }
  @keyframes cardRevealUp {
    from { opacity:0; transform:translateY(20px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes shimmerWave {
    0%   { background-position:200% 0; }
    100% { background-position:-200% 0; }
  }
  @keyframes personAvatarIn {
    from { opacity:0; transform:scale(0.6) rotate(-10deg); }
    to   { opacity:1; transform:scale(1)   rotate(0deg); }
  }
  @keyframes savingsBarIn {
    from { opacity:0; transform:scaleX(0); transform-origin:left; }
    to   { opacity:1; transform:scaleX(1); }
  }
`;

function injectStyles() {
  if (!document.getElementById("dashboard-anim-styles")) {
    const s = document.createElement("style");
    s.id = "dashboard-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Animated number count-up ── */
function CountUp({ target, prefix = "₹", duration = 900, triggerKey = 0 }) {
  const [display, setDisplay] = useState(0);
  const raf = useRef(null);

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    setDisplay(0);
    const to    = Number(target) || 0;
    const start = performance.now();
    const tick  = (now) => {
      const p     = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(to * eased));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, triggerKey]);

  if (prefix === "₹") return <span>{`₹${display.toLocaleString("en-IN")}`}</span>;
  return <span>{display}</span>;
}

/* ── Animated progress bar ── */
function AnimBar({ pct, color = "pink", delay = "0s", triggerKey = 0 }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    setWidth(0);
    const t = setTimeout(() => setWidth(pct), 80);
    return () => clearTimeout(t);
  }, [pct, triggerKey]);

  return (
    <div className="progress-bar">
      <div
        className={`progress-fill ${color}`}
        style={{
          width: `${width}%`,
          transition: `width 1.1s cubic-bezier(0.77,0,0.175,1) ${delay}`,
        }}
      />
    </div>
  );
}

/* ── Skeleton shimmer block ── */
function Skeleton({ w = "100%", h = 18, radius = 8, mb = 0 }) {
  return (
    <div style={{
      width:w, height:h, borderRadius:radius, marginBottom:mb,
      background:"linear-gradient(90deg,var(--warm-100) 25%,var(--warm-50) 50%,var(--warm-100) 75%)",
      backgroundSize:"200% 100%",
      animation:"shimmerWave 1.5s ease infinite",
    }}/>
  );
}

export default function Dashboard() {
  const [stats, setStats]       = useState(EMPTY);
  const [loading, setLoading]   = useState(true);
  const [preset, setPreset]     = useState("month");
  const [dateFrom, setDateFrom] = useState(thisMonthStart());
  const [dateTo,   setDateTo]   = useState(today());
  const [showFilters, setShowFilters] = useState(false);
  const [mounted,  setMounted]  = useState(false);
  const [triggerKey, setTriggerKey] = useState(0); // re-trigger count-ups on reload

  useEffect(() => { injectStyles(); setMounted(true); }, []);

  const load = useCallback((from, to) => {
    setLoading(true);
    setStats(EMPTY);
    fetch(`${API_URL}/dashboard?from=${from}&to=${to}`, {
      headers: { "Content-Type": "application/json" },
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) {
          setStats({
            ...EMPTY, ...data,
            savingsGoals:   Array.isArray(data.savingsGoals)   ? data.savingsGoals   : [],
            recentExpenses: Array.isArray(data.recentExpenses) ? data.recentExpenses : [],
            upcomingBills:  Array.isArray(data.upcomingBills)  ? data.upcomingBills  : [],
          });
          setTriggerKey(k => k + 1);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const [from, to] = getPresetDates("month");
    setDateFrom(from); setDateTo(to);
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
    const e = new Date(dateTo).toLocaleDateString("en-IN",   { day:"numeric", month:"short", year:"numeric" });
    return dateFrom === dateTo ? s : `${s} – ${e}`;
  };

  const totalSavings = Number(stats.totalIncome) - Number(stats.totalExpenses);
  const savingsPct   = Number(stats.totalIncome) > 0
    ? Math.round((totalSavings / Number(stats.totalIncome)) * 100) : 0;
  const vikasExpPct  = Number(stats.totalExpenses) > 0
    ? (Number(stats.vikasExpenses) / Number(stats.totalExpenses)) * 100 : 0;
  const varshaExpPct = Number(stats.totalExpenses) > 0
    ? (Number(stats.varshaExpenses) / Number(stats.totalExpenses)) * 100 : 0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header" style={{ animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both" }}>
        <p className="page-subtitle">{fmtRange()} · Family Overview</p>
      </div>

      {/* ── Date Filter Bar ── */}
      <div
        className="card"
        style={{
          padding:"0.9rem 1.1rem",
          marginBottom:"1.25rem",
          animation: mounted ? "cardRevealUp 0.45s cubic-bezier(0.0,0.0,0.2,1) 0.08s both" : "none",
        }}
      >
        <div className="flex gap-sm" style={{ flexWrap:"wrap", marginBottom: showFilters ? "0.6rem" : 0 }}>
          {PRESETS.map((p, i) => (
            <button
              key={p.key}
              onClick={() => applyPreset(p.key)}
              style={{
                fontSize:"0.78rem", padding:"0.3rem 0.75rem",
                borderRadius:8, cursor:"pointer",
                fontFamily:"'Nunito',sans-serif",
                fontWeight: preset===p.key ? 700 : 500,
                background: preset===p.key ? "var(--blush-500)" : "var(--warm-50)",
                color:      preset===p.key ? "white" : "var(--text-soft)",
                border:     preset===p.key ? "none"  : "1px solid var(--warm-200)",
                transition: "all 0.2s cubic-bezier(0.34,1.56,0.64,1)",
                transform:  preset===p.key ? "scale(1.04)" : "scale(1)",
                animation:  mounted ? `insightPopIn 0.35s ease ${i*0.05}s both` : "none",
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            onClick={() => setShowFilters(f => !f)}
            style={{
              fontSize:"0.78rem", padding:"0.3rem 0.75rem",
              borderRadius:8, cursor:"pointer",
              fontFamily:"'Nunito',sans-serif",
              fontWeight: showFilters ? 700 : 500,
              background: showFilters ? "var(--blush-50)"  : "var(--warm-50)",
              color:      showFilters ? "var(--blush-500)" : "var(--text-soft)",
              border:`1px solid ${showFilters ? "var(--blush-300)" : "var(--warm-200)"}`,
              transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)",
            }}
          >
            <Icon.Settings size={12} style={{ marginRight:4 }} />Custom
          </button>
        </div>

        {showFilters && (
          <div style={{
            borderTop:"1px solid var(--warm-100)",
            paddingTop:"0.75rem",
            display:"flex", gap:"0.75rem",
            alignItems:"flex-end", flexWrap:"wrap",
            animation:"filterSlideDown 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
            overflow:"hidden",
          }}>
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

      {/* ── Loading skeletons ── */}
      {loading ? (
        <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
          {/* Person card skeletons */}
          {[0,1].map(i => (
            <div key={i} className="card" style={{ animation:`cardRevealUp 0.4s ease ${i*0.1}s both` }}>
              <div className="flex items-center gap-sm" style={{ marginBottom:"1rem" }}>
                <Skeleton w={38} h={38} radius={50} />
                <div style={{ flex:1 }}>
                  <Skeleton w="40%" h={16} mb={6} />
                  <Skeleton w="60%" h={12} />
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0.75rem" }}>
                {[0,1,2].map(j => <Skeleton key={j} h={56} radius={12} />)}
              </div>
            </div>
          ))}
          {/* Stat skeletons */}
          <div className="stats-grid">
            {[0,1,2,3].map(i => <Skeleton key={i} h={110} radius={20} />)}
          </div>
          {/* Card grid skeletons */}
          <div className="cards-grid">
            {[0,1,2,3].map(i => <Skeleton key={i} h={180} radius={20} />)}
          </div>
        </div>
      ) : (
        <>
          {/* ── VIKAS CARD — slides from left ── */}
          <div
            className="card"
            style={{
              marginBottom:"1rem",
              background:"linear-gradient(135deg,rgba(236,89,148,0.06),rgba(253,248,250,0.8))",
              border:"1.5px solid rgba(236,89,148,0.15)",
              animation: mounted ? "slideFromLeft 0.55s cubic-bezier(0.34,1.56,0.64,1) both" : "none",
            }}
          >
            <div className="flex items-center gap-sm" style={{ marginBottom:"1rem" }}>
              <div style={{
                width:38, height:38, borderRadius:"50%",
                background:"var(--blush-500)",
                display:"flex", alignItems:"center", justifyContent:"center",
                color:"white", fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem",
                animation: mounted ? "personAvatarIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.1s both" : "none",
                boxShadow:"0 4px 12px rgba(236,89,148,0.3)",
              }}>V</div>
              <div>
                <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem", fontWeight:600 }}>Vikas</div>
                <div className="text-sm text-soft">Personal summary</div>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0.75rem" }}>
              {[
                ["Income",   stats.vikasIncome,   "var(--sage-deep)"],
                ["Expenses", stats.vikasExpenses,  "var(--blush-500)"],
                ["Saved",    Number(stats.vikasIncome)-Number(stats.vikasExpenses),
                  Number(stats.vikasIncome)-Number(stats.vikasExpenses) >= 0 ? "var(--sage-deep)" : "var(--blush-500)"],
              ].map(([label, val, color], i) => (
                <div key={label} style={{
                  textAlign:"center", padding:"0.75rem 0.5rem",
                  background:"rgba(255,255,255,0.7)", borderRadius:12,
                  animation: mounted ? `insightPopIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${0.15 + i*0.07}s both` : "none",
                  transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",
                }}>
                  <div className="text-sm text-soft" style={{ marginBottom:"0.25rem" }}>{label}</div>
                  <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1rem", color, fontWeight:400 }}>
                    <CountUp target={val} prefix="₹" duration={800} triggerKey={triggerKey} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── VARSHA CARD — slides from right ── */}
          <div
            className="card"
            style={{
              marginBottom:"1.25rem",
              background:"linear-gradient(135deg,rgba(196,181,212,0.1),rgba(253,248,250,0.8))",
              border:"1.5px solid rgba(196,181,212,0.3)",
              animation: mounted ? "slideFromRight 0.55s cubic-bezier(0.34,1.56,0.64,1) 0.08s both" : "none",
            }}
          >
            <div className="flex items-center gap-sm" style={{ marginBottom:"1rem" }}>
              <div style={{
                width:38, height:38, borderRadius:"50%",
                background:"var(--mauve-deep)",
                display:"flex", alignItems:"center", justifyContent:"center",
                color:"white", fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem",
                animation: mounted ? "personAvatarIn 0.6s cubic-bezier(0.34,1.56,0.64,1) 0.18s both" : "none",
                boxShadow:"0 4px 12px rgba(158,107,126,0.3)",
              }}>V</div>
              <div>
                <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1.1rem", fontWeight:600 }}>Varsha</div>
                <div className="text-sm text-soft">Personal summary</div>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0.75rem" }}>
              {[
                ["Income",   stats.varshaIncome,   "var(--sage-deep)"],
                ["Expenses", stats.varshaExpenses,  "var(--blush-500)"],
                ["Saved",    Number(stats.varshaIncome)-Number(stats.varshaExpenses),
                  Number(stats.varshaIncome)-Number(stats.varshaExpenses) >= 0 ? "var(--sage-deep)" : "var(--blush-500)"],
              ].map(([label, val, color], i) => (
                <div key={label} style={{
                  textAlign:"center", padding:"0.75rem 0.5rem",
                  background:"rgba(255,255,255,0.7)", borderRadius:12,
                  animation: mounted ? `insightPopIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${0.22 + i*0.07}s both` : "none",
                }}>
                  <div className="text-sm text-soft" style={{ marginBottom:"0.25rem" }}>{label}</div>
                  <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"1rem", color, fontWeight:400 }}>
                    <CountUp target={val} prefix="₹" duration={800} triggerKey={triggerKey} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── FAMILY STAT CARDS ── */}
          <div className="stats-grid" style={{ marginBottom:"1.25rem" }}>
            {[
              { cls:"pink",     icon:<Icon.IndianRupee />, label:"Family Income",   val:stats.totalIncome,   delay:"0.1s"  },
              { cls:"mauve",    icon:<Icon.Receipt />,     label:"Family Expenses", val:stats.totalExpenses, delay:"0.17s" },
              { cls:"sage",     icon:<Icon.PiggyBank />,   label:"Family Saved",    val:totalSavings,        delay:"0.24s" },
              { cls:"lavender", icon:<Icon.Milk />,        label:"Milk This Month", val:stats.milkThisMonth, delay:"0.31s" },
            ].map(({ cls, icon, label, val, delay }) => (
              <div
                key={label}
                className={`stat-card ${cls}`}
                style={{ animation: mounted ? `statCardIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both` : "none" }}
              >
                <div className="stat-card-icon">{icon}</div>
                <div className="stat-label">{label}</div>
                <div className="stat-value">
                  <CountUp target={val} prefix="₹" duration={900} triggerKey={triggerKey} />
                </div>
                {label === "Family Saved" && (
                  <div className={`stat-change ${savingsPct >= 20 ? "up" : "down"}`}>
                    {savingsPct >= 20 ? <Icon.TrendingUp size={12} /> : <Icon.TrendingDown size={12} />}
                    {savingsPct}% of income
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* ── CARDS GRID ── */}
          <div className="cards-grid">

            {/* Expense Split */}
            <div className="card" style={{ animation: mounted ? "cardRevealUp 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.35s both" : "none" }}>
              <div className="card-title"><Icon.User /> Expense Split</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
                {[
                  ["Vikas",  stats.vikasExpenses,  vikasExpPct,  "pink",  "0s"],
                  ["Varsha", stats.varshaExpenses, varshaExpPct, "mauve", "0.15s"],
                ].map(([name, val, pct, color, barDelay]) => (
                  <div key={name}>
                    <div className="flex justify-between mb-sm">
                      <span className="text-sm fw-600">{name}</span>
                      <span className="text-sm text-pink">
                        <CountUp target={val} prefix="₹" duration={700} triggerKey={triggerKey} />
                      </span>
                    </div>
                    <AnimBar pct={pct} color={color} delay={barDelay} triggerKey={triggerKey} />
                  </div>
                ))}
                <div className="divider" style={{ margin:"0.25rem 0" }} />
                <div className="flex justify-between">
                  <span className="text-sm text-soft">Total</span>
                  <span className="text-sm fw-600">
                    <CountUp target={stats.totalExpenses} prefix="₹" duration={700} triggerKey={triggerKey} />
                  </span>
                </div>
              </div>
            </div>

            {/* Savings Goals */}
            <div className="card" style={{ animation: mounted ? "cardRevealUp 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.42s both" : "none" }}>
              <div className="card-title"><Icon.Target /> Savings Goals</div>
              {stats.savingsGoals.length === 0 ? (
                <div className="empty-state" style={{ padding:"1.5rem" }}>
                  <div className="empty-state-icon anim-float"><Icon.PiggyBank /></div>
                  <div className="empty-state-text">No goals yet</div>
                  <div className="empty-state-sub">Go to Savings to create one!</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:"1rem" }}>
                  {stats.savingsGoals.map((g, i) => {
                    const pct = Number(g.target) > 0
                      ? Math.min(100, Math.round((Number(g.current)/Number(g.target))*100)) : 0;
                    return (
                      <div key={i} style={{ animation: mounted ? `rowCascadeIn 0.4s ease ${i*0.08}s both` : "none" }}>
                        <div className="flex justify-between mb-sm">
                          <span className="text-sm fw-600">{g.name}</span>
                          <span className="text-sm text-soft">{fmt(g.current)} / {fmt(g.target)}</span>
                        </div>
                        <AnimBar pct={pct} color="sage" delay={`${0.1 + i*0.1}s`} triggerKey={triggerKey} />
                        <div className="text-sm text-soft mt-sm">{pct}% saved</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Expenses */}
            <div className="card" style={{ animation: mounted ? "cardRevealUp 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.49s both" : "none" }}>
              <div className="card-title"><Icon.Receipt /> Recent Expenses</div>
              {stats.recentExpenses.length === 0 ? (
                <div className="empty-state" style={{ padding:"1.5rem" }}>
                  <div className="empty-state-icon anim-float"><Icon.Wallet /></div>
                  <div className="empty-state-text">No expenses in range</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                  {stats.recentExpenses.map((e, i) => (
                    <div
                      key={e.id || i}
                      className="flex justify-between items-center"
                      style={{
                        animation: mounted ? `rowCascadeIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${0.05 + i*0.065}s both` : "none",
                        paddingBottom:"0.5rem",
                        borderBottom: i < stats.recentExpenses.length - 1 ? "1px solid rgba(240,220,228,0.35)" : "none",
                      }}
                    >
                      <div className="flex items-center gap-sm">
                        <div style={{
                          width:34, height:34, borderRadius:"50%", flexShrink:0,
                          background: e.person==="Vikas" ? "var(--blush-50)" : "rgba(196,181,212,0.2)",
                          display:"flex", alignItems:"center", justifyContent:"center",
                          color: e.person==="Vikas" ? "var(--blush-500)" : "var(--mauve-deep)",
                          fontFamily:"'Bodoni Moda',serif", fontSize:"0.9rem", fontWeight:600,
                          animation: mounted ? `personAvatarIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${0.1+i*0.06}s both` : "none",
                        }}>
                          {e.person?.[0]||"?"}
                        </div>
                        <div>
                          <div className="text-sm fw-600">{e.description}</div>
                          <div className="text-sm text-soft">{e.person} · {e.category}</div>
                        </div>
                      </div>
                      <div className="text-sm text-pink fw-600" style={{ flexShrink:0 }}>{fmt(e.amount)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Bills */}
            <div className="card" style={{ animation: mounted ? "cardRevealUp 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.56s both" : "none" }}>
              <div className="card-title"><Icon.Bell /> Upcoming Bills</div>
              {stats.upcomingBills.length === 0 ? (
                <div className="empty-state" style={{ padding:"1.5rem" }}>
                  <div className="empty-state-icon anim-float"><Icon.CheckCircle /></div>
                  <div className="empty-state-text">All bills paid!</div>
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                  {stats.upcomingBills.map((b, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center"
                      style={{
                        animation: mounted ? `rowCascadeIn 0.38s ease ${0.05+i*0.07}s both` : "none",
                        paddingBottom:"0.5rem",
                        borderBottom: i < stats.upcomingBills.length-1 ? "1px solid rgba(240,220,228,0.35)" : "none",
                      }}
                    >
                      <div>
                        <div className="text-sm fw-600">{b.name}</div>
                        <div className="text-sm text-soft">Due in {b.daysLeft} day{b.daysLeft!==1?"s":""}</div>
                      </div>
                      <div className="flex items-center gap-sm">
                        <span className="text-sm fw-600">{fmt(b.amount)}</span>
                        <span className={`badge ${Number(b.daysLeft)<=3 ? "badge-pink" : "badge-lavender"}`}
                          style={{ animation: Number(b.daysLeft)<=3 ? "anim-breathe 2s ease-in-out infinite" : "none" }}
                        >
                          {Number(b.daysLeft)<=3
                            ? <><Icon.AlertCircle size={10}/> Soon</>
                            : <>{b.daysLeft}d</>}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Maid */}
            <div className="card" style={{ animation: mounted ? "cardRevealUp 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.63s both" : "none" }}>
              <div className="card-title"><Icon.Broom /> Maid This Period</div>
              <div className="flex gap-md">
                {[
                  ["Present", stats.maidDaysPresent, "var(--sage-light)",  "var(--sage-deep)"],
                  ["Absent",  stats.maidDaysAbsent,  "var(--blush-50)",    "var(--blush-500)"],
                ].map(([label, val, bg, color], i) => (
                  <div key={label} style={{
                    flex:1, textAlign:"center", padding:"1rem",
                    background:bg, borderRadius:14,
                    animation: mounted ? `insightPopIn 0.45s cubic-bezier(0.34,1.56,0.64,1) ${0.7+i*0.1}s both` : "none",
                  }}>
                    <div style={{ fontSize:"2rem", fontFamily:"'Bodoni Moda',serif", color }}>
                      <CountUp target={val} prefix="" duration={700} triggerKey={triggerKey} />
                    </div>
                    <div className="text-sm text-soft">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Insights */}
            <div
              className="card"
              style={{
                background:"linear-gradient(135deg,rgba(247,168,200,0.1),rgba(196,181,212,0.08))",
                border:"1px solid rgba(247,168,200,0.3)",
                animation: mounted ? "cardRevealUp 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.7s both" : "none",
              }}
            >
              <div className="card-title"><Icon.Sparkles /> Insights</div>
              <div style={{ display:"flex", flexDirection:"column", gap:"0.65rem" }}>
                {[
                  totalSavings > 0 && (
                    <div className="flex items-center gap-sm">
                      <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                      <span className="text-sm">Family saved <strong>{fmt(totalSavings)}</strong> in this period!</span>
                    </div>
                  ),
                  totalSavings <= 0 && Number(stats.totalExpenses) > 0 && (
                    <div className="flex items-center gap-sm">
                      <Icon.AlertCircle size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                      <span className="text-sm">Expenses exceed income — watch spending!</span>
                    </div>
                  ),
                  Number(stats.vikasSavings) > 0 && (
                    <div className="flex items-center gap-sm">
                      <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                      <span className="text-sm">Vikas saved <strong>{fmt(stats.vikasSavings)}</strong></span>
                    </div>
                  ),
                  Number(stats.varshaSavings) > 0 && (
                    <div className="flex items-center gap-sm">
                      <Icon.CheckCircle size={16} style={{ color:"var(--sage-deep)", flexShrink:0 }} />
                      <span className="text-sm">Varsha saved <strong>{fmt(stats.varshaSavings)}</strong></span>
                    </div>
                  ),
                  stats.upcomingBills.some(b => Number(b.daysLeft) <= 3) && (
                    <div className="flex items-center gap-sm">
                      <Icon.AlertCircle size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                      <span className="text-sm">Some bills are due very soon!</span>
                    </div>
                  ),
                  <div className="flex items-center gap-sm">
                    <Icon.Heart size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
                    <span className="text-sm">You're doing great together as a family!</span>
                  </div>,
                ]
                  .filter(Boolean)
                  .map((item, i) => (
                    <div
                      key={i}
                      style={{ animation: mounted ? `insightPopIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${0.75 + i*0.08}s both` : "none" }}
                    >
                      {item}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}