import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS   = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HDR    = { "Content-Type": "application/json" };

export default function Milk() {
  const now = new Date();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [logs, setLogs]   = useState({});
  const [settings, setSettings] = useState({ defaultPackets: 2, pricePerPacket: 24 });
  const [settingsModal, setSettingsModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    fetch(`${API_URL}/milk/settings`, { headers: HDR })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setSettings({ defaultPackets: d.defaultPackets, pricePerPacket: Number(d.pricePerPacket) }); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/milk?month=${month + 1}&year=${year}`, { headers: HDR })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const map = {};
          data.forEach(l => {
            map[l.date?.split("T")[0] || l.date] = { delivered: Boolean(l.delivered), packets: l.packets || 2 };
          });
          setLogs(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month, year]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay    = new Date(year, month, 1).getDay();
  const ds = (d) => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const saveLog = async (key, e) => {
    try {
      await fetch(`${API_URL}/milk`, {
        method: "POST", headers: HDR,
        body: JSON.stringify({ date: key, delivered: e.delivered, packets: e.packets })
      });
    } catch {}
  };

  const tap = (day) => {
    const key = ds(day), ex = logs[key];
    if (ex) {
      setEditModal({ day, key, delivered: ex.delivered, packets: ex.packets || settings.defaultPackets });
    } else {
      const e = { delivered: true, packets: settings.defaultPackets };
      setLogs(p => ({ ...p, [key]: e }));
      saveLog(key, e);
      showToast(`Delivered on ${day} ${MONTHS[month]}`);
    }
  };

  const saveEdit = () => {
    const e = { delivered: editModal.delivered, packets: Number(editModal.packets) || settings.defaultPackets };
    setLogs(p => ({ ...p, [editModal.key]: e }));
    saveLog(editModal.key, e);
    setEditModal(null);
    showToast("Updated!");
  };

  const unmark = () => {
    setLogs(p => { const n = { ...p }; delete n[editModal.key]; return n; });
    fetch(`${API_URL}/milk/delete`, { method: "POST", headers: HDR, body: JSON.stringify({ date: editModal.key }) }).catch(() => {});
    setEditModal(null);
    showToast("Unmarked");
  };

  const saveSettings = async () => {
    try { await fetch(`${API_URL}/milk/settings`, { method: "PUT", headers: HDR, body: JSON.stringify(settings) }); } catch {}
    setSettingsModal(false);
    showToast("Saved!");
  };

  let del = 0, pkts = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const l = logs[ds(d)];
    if (l?.delivered) { del++; pkts += l.packets || settings.defaultPackets; }
  }
  const cost = pkts * Number(settings.pricePerPacket || 0);
  const prev = () => month === 0 ? (setMonth(11), setYear(y => y - 1)) : setMonth(m => m - 1);
  const next = () => month === 11 ? (setMonth(0), setYear(y => y + 1)) : setMonth(m => m + 1);

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.Milk size={28} style={{ verticalAlign: "middle", marginRight: 8, color: "var(--blush-400)" }} />
            <em style={{ fontStyle: "italic", color: "var(--blush-500)" }}>Milk Delivery</em>
          </h1>
          <p className="page-subtitle">Tap to mark · Tap again to edit</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setSettingsModal(true)}>
          <Icon.Settings size={14} /> Settings
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card sage">
          <div className="stat-label">Delivered</div>
          <div className="stat-value" style={{ fontSize: "1.3rem" }}>{del} days</div>
        </div>
        <div className="stat-card pink">
          <div className="stat-label">Not Delivered</div>
          <div className="stat-value" style={{ fontSize: "1.3rem" }}>{daysInMonth - del} days</div>
        </div>
        <div className="stat-card lavender">
          <div className="stat-label">Total Packets</div>
          <div className="stat-value" style={{ fontSize: "1.3rem" }}>{pkts}</div>
        </div>
        <div className="stat-card mauve">
          <div className="stat-label">Monthly Cost</div>
          <div className="stat-value" style={{ fontSize: "1.3rem" }}>₹{cost}</div>
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center" style={{ marginBottom: "1.5rem" }}>
          <button className="btn btn-ghost btn-sm" onClick={prev}><Icon.ChevronLeft size={16} /> Prev</button>
          <h2 className="font-serif" style={{ fontSize: "1.4rem", fontWeight: 600 }}>{MONTHS[month]} {year}</h2>
          <button className="btn btn-ghost btn-sm" onClick={next}>Next <Icon.ChevronRight size={16} /></button>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "2rem" }}>
            <div className="login-spinner" style={{ margin: "0 auto", borderTopColor: "var(--blush-400)" }} />
          </div>
        ) : (
          <div className="cal-grid">
            {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_, i) => <div key={`e${i}`} className="cal-day empty" />)}
            {Array(daysInMonth).fill(null).map((_, i) => {
              const day = i + 1, key = ds(day), log = logs[key];
              const isToday = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();
              return (
                <button key={day}
                  className={`cal-day ${log ? (log.delivered ? "delivered" : "not-delivered") : ""} ${isToday ? "today" : ""}`}
                  onClick={() => tap(day)}
                  style={{ position: "relative", userSelect: "none", flexDirection: "column", display: "flex", alignItems: "center", justifyContent: "center", gap: 0 }}>
                  <span>{day}</span>
                  {log?.delivered && log.packets > settings.defaultPackets && (
                    <span style={{ fontSize: "0.55rem", fontWeight: 700, color: log.delivered ? "rgba(255,255,255,0.9)" : "var(--blush-500)", lineHeight: 1, marginTop: 1 }}>
                      {log.packets}p
                    </span>
                  )}
                  {log && <span style={{ position: "absolute", top: 1, right: 1, fontSize: "0.4rem", opacity: 0.7 }}>✏️</span>}
                </button>
              );
            })}
          </div>
        )}

        <div className="divider" />
        <div className="text-sm text-soft" style={{ textAlign: "center" }}>
          ₹{settings.pricePerPacket}/packet · Default: {settings.defaultPackets}/day
        </div>
      </div>

      {settingsModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Milk Settings</div>
              <button className="modal-close" onClick={() => setSettingsModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Price/Packet (₹)</label>
                  <input type="number" className="form-input" value={settings.pricePerPacket}
                    onChange={e => setSettings(s => ({ ...s, pricePerPacket: parseFloat(e.target.value) || 0 }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Packets/Day</label>
                  <input type="number" min="1" max="10" className="form-input" value={settings.defaultPackets}
                    onChange={e => setSettings(s => ({ ...s, defaultPackets: parseInt(e.target.value) || 2 }))} />
                </div>
              </div>
              <div className="flex gap-sm" style={{ justifyContent: "flex-end", marginTop: "1rem" }}>
                <button className="btn btn-ghost" onClick={() => setSettingsModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveSettings}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit — {editModal.day} {MONTHS[month]}</div>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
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
                  <label className="form-label">Packets</label>
                  <div className="flex gap-sm items-center">
                    <button className="btn btn-ghost btn-sm" style={{ fontSize: "1.2rem", padding: "0.3rem 0.8rem" }}
                      onClick={() => setEditModal(p => ({ ...p, packets: Math.max(1, (p.packets || 2) - 1) }))}>
                      −
                    </button>
                    <span style={{ fontSize: "1.4rem", fontFamily: "'Bodoni Moda',serif", minWidth: 32, textAlign: "center", fontWeight: 600 }}>
                      {editModal.packets}
                    </span>
                    <button className="btn btn-ghost btn-sm" style={{ fontSize: "1.2rem", padding: "0.3rem 0.8rem" }}
                      onClick={() => setEditModal(p => ({ ...p, packets: Math.min(10, (p.packets || 2) + 1) }))}>
                      +
                    </button>
                  </div>
                </div>
              )}
              <div className="flex gap-sm" style={{ justifyContent: "space-between", marginTop: "1rem" }}>
                <button className="btn btn-danger btn-sm" onClick={unmark}>
                  <Icon.Trash size={14} /> Unmark
                </button>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost" onClick={() => setEditModal(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                </div>
              </div>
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