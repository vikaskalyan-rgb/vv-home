import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];


export default function Milk() {
  const now = new Date();
  const [year, setYear]           = useState(now.getFullYear());
  const [month, setMonth]         = useState(now.getMonth());
  const [logs, setLogs]           = useState({});
  const [settings, setSettings]   = useState({ defaultPackets: 2, pricePerPacket: 24 });
  const [settingsModal, setSettingsModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/milk/settings`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setSettings({ defaultPackets: d.defaultPackets, pricePerPacket: Number(d.pricePerPacket) }); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/milk?month=${month + 1}&year=${year}`, { headers: { "Content-Type": "application/json" } })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => {
            const key = l.date?.split("T")[0] || l.date;
            map[key] = { delivered: l.delivered, packets: l.packets }; // load all including false
          });
          setLogs(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month, year]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const dateStr     = (day) => `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

  const saveLog = async (key, entry) => {
    try {
      await fetch(`${API_URL}/milk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: key, delivered: entry.delivered, packets: entry.packets }),
      });
    } catch {}
  };

  // Single tap — if not yet marked, mark as delivered
  // If already marked, open edit modal
  const handleDayTap = (day) => {
    const key = dateStr(day);
    const existing = logs[key];
    if (existing) {
      // Already has entry — open edit modal to toggle or change packets
      setEditModal({ day, key, delivered: existing.delivered, packets: existing.packets || settings.defaultPackets });
    } else {
      // No entry yet — first tap marks as delivered
      const newEntry = { delivered: true, packets: settings.defaultPackets };
      setLogs(prev => ({ ...prev, [key]: newEntry }));
      saveLog(key, newEntry);
      showToast(`Milk delivered on ${day} ${MONTHS[month]}`);
    }
  };

  const saveEdit = () => {
    const entry = { delivered: editModal.delivered, packets: Number(editModal.packets) || settings.defaultPackets };
    setLogs(prev => ({ ...prev, [editModal.key]: entry }));
    saveLog(editModal.key, entry);
    setEditModal(null);
    showToast("Updated!");
  };

  const saveSettings = async () => {
    try {
      await fetch(`${API_URL}/milk/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
    } catch {}
    setSettingsModal(false);
    showToast("Settings saved!");
  };

  let deliveredDays = 0, totalPackets = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const log = logs[dateStr(d)];
    if (log?.delivered) { deliveredDays++; totalPackets += log.packets || settings.defaultPackets; }
  }
  const totalCost = totalPackets * Number(settings.pricePerPacket || 0);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Milk size={28} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Milk Delivery</em>
          </h1>
          <p className="page-subtitle">Tap a date to mark · Tap again to edit</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setSettingsModal(true)}>
          <Icon.Settings size={14} /> Settings
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-card-icon"><Icon.CheckCircle /></div>
          <div className="stat-label">Delivered</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{deliveredDays} days</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-card-icon"><Icon.X /></div>
          <div className="stat-label">Not Delivered</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{daysInMonth - deliveredDays} days</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-card-icon"><Icon.Package /></div>
          <div className="stat-label">Total Packets</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>{totalPackets}</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-card-icon"><Icon.IndianRupee /></div>
          <div className="stat-label">Monthly Cost</div>
          <div className="stat-value" style={{ fontSize:"1.6rem" }}>₹{totalCost}</div>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom:"1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prevMonth}>
            <Icon.ChevronLeft size={16} /> Prev
          </button>
          <h2 className="font-serif" style={{ fontSize:"1.4rem", fontWeight:600 }}>{MONTHS[month]} {year}</h2>
          <button className="btn btn-ghost btn-sm" onClick={nextMonth}>
            Next <Icon.ChevronRight size={16} />
          </button>
        </div>

        <div className="flex gap-md" style={{ marginBottom:"1rem", flexWrap:"wrap" }}>
          <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"var(--sage-light)",border:"1px solid var(--sage)",display:"inline-block" }} /><span className="text-sm text-soft">Delivered</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"var(--blush-50)",border:"1px solid var(--blush-200)",display:"inline-block" }} /><span className="text-sm text-soft">Not Delivered</span></div>
          <div className="flex items-center gap-sm"><span style={{ width:12,height:12,borderRadius:"50%",background:"var(--warm-100)",border:"1px solid var(--warm-200)",display:"inline-block" }} /><span className="text-sm text-soft">Tap to mark · Tap again to edit</span></div>
        </div>

        {loading ? (
          <div style={{ textAlign:"center", padding:"2rem" }}>
            <div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }} />
          </div>
        ) : (
          <div className="cal-grid">
            {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i) => <div key={`e${i}`} className="cal-day empty" />)}
            {Array(daysInMonth).fill(null).map((_,i) => {
              const day = i + 1;
              const key = dateStr(day);
              const log = logs[key];
              const isToday = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
              const cls = log ? (log.delivered ? "delivered" : "not-delivered") : "";
              return (
                <button key={day}
                  className={`cal-day ${cls} ${isToday ? "today" : ""}`}
                  onClick={() => handleDayTap(day)}
                  style={{ position:"relative", userSelect:"none" }}>
                  <span>{day}</span>
                  {/* Show pencil icon on marked days to hint edit is available */}
                  {log && (
                    <span style={{
                      position:"absolute", top:1, right:1,
                      fontSize:"0.45rem", opacity:0.6,
                      lineHeight:1
                    }}>✏️</span>
                  )}
                  {/* Show packet count badge if non-default */}
                  {log?.delivered && log.packets !== settings.defaultPackets && (
                    <span style={{
                      position:"absolute", bottom:1, right:1,
                      fontSize:"0.5rem", background:"var(--sage)", color:"white",
                      borderRadius:"50%", width:11, height:11,
                      display:"flex", alignItems:"center", justifyContent:"center"
                    }}>
                      {log.packets}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider" />
        <div className="text-sm text-soft" style={{ textAlign:"center" }}>
          ₹{settings.pricePerPacket}/packet · Default: {settings.defaultPackets} packets/day
        </div>
      </div>

      {/* Settings Modal */}
      {settingsModal && (
        <div className="modal-overlay" onClick={() => setSettingsModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Milk Settings</div>
              <button className="modal-close" onClick={() => setSettingsModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Price per Packet (₹)</label>
              <input type="number" className="form-input" value={settings.pricePerPacket}
                onChange={e => setSettings(s => ({ ...s, pricePerPacket: parseFloat(e.target.value) || 0 }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Default Packets per Day</label>
              <input type="number" min="1" max="10" className="form-input" value={settings.defaultPackets}
                onChange={e => setSettings(s => ({ ...s, defaultPackets: parseInt(e.target.value) || 2 }))} />
            </div>
            <div className="flex gap-sm" style={{ justifyContent:"flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setSettingsModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveSettings}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal — opens on second tap */}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <Icon.Edit size={16} style={{ marginRight:6, color:"var(--blush-400)" }} />
                Edit — {editModal.day} {MONTHS[month]}
              </div>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Delivered?</label>
              <div className="flex gap-sm">
                <button className={`chip ${editModal.delivered ? "selected" : ""}`}
                  onClick={() => setEditModal(p => ({ ...p, delivered: true }))}>
                  <Icon.CheckCircle size={13} /> Yes
                </button>
                <button className={`chip ${!editModal.delivered ? "selected" : ""}`}
                  onClick={() => setEditModal(p => ({ ...p, delivered: false }))}>
                  <Icon.X size={13} /> No
                </button>
              </div>
            </div>
            {editModal.delivered && (
              <div className="form-group">
                <label className="form-label">Number of Packets</label>
                <div className="flex gap-sm items-center">
                  <button className="btn btn-ghost btn-sm" style={{ fontSize:"1.2rem", padding:"0.3rem 0.8rem" }}
                    onClick={() => setEditModal(p => ({ ...p, packets: Math.max(1, (p.packets||2) - 1) }))}>−</button>
                  <span style={{ fontSize:"1.4rem", fontFamily:"'Bodoni Moda',serif", minWidth:32, textAlign:"center", fontWeight:600 }}>
                    {editModal.packets}
                  </span>
                  <button className="btn btn-ghost btn-sm" style={{ fontSize:"1.2rem", padding:"0.3rem 0.8rem" }}
                    onClick={() => setEditModal(p => ({ ...p, packets: Math.min(10, (p.packets||2) + 1) }))}>+</button>
                </div>
                <div className="text-sm text-soft mt-sm">Default is {settings.defaultPackets} packets</div>
              </div>
            )}
            <div className="flex gap-sm" style={{ justifyContent:"space-between" }}>
              <button className="btn btn-danger btn-sm" onClick={() => {
                setLogs(prev => { const n = {...prev}; delete n[editModal.key]; return n; });
                fetch(`${API_URL}/milk`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ date: editModal.key, delivered: false, packets: settings.defaultPackets }) }).catch(()=>{});
                setEditModal(null);
                showToast("Unmarked");
              }}>
                <Icon.X size={14} /> Unmark
              </button>
              <div className="flex gap-sm">
                <button className="btn btn-ghost" onClick={() => setEditModal(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveEdit}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success"><Icon.CheckCircle size={16} /> {toast}</div></div>}
    </div>
  );
}