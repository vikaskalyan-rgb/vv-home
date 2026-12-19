import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";
import { openDocument, toast, confirmDialog } from "../lib/ui";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS  = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const HDR     = { "Content-Type": "application/json" };

/* ══════════════════════════════════════════════════════════════
   PDF GENERATOR — DO NOT MODIFY
   ══════════════════════════════════════════════════════════════ */
function generateMilkPDF({ month, year, logs, settings, daysInMonth, deliveredDays, totalPackets, totalCost }) {
  const monthName = MONTHS[month];
  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const log = logs[key];
    const dayName = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(year,month,d).getDay()];
    const upcoming = new Date(year,month,d) > new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate());
    days.push({ day:d, dayName, key, upcoming, delivered:log?.delivered||false, packets:log?.delivered?(log.packets||settings.defaultPackets):0 });
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Milk Account – ${monthName} ${year}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Playfair+Display:ital,wght@0,700;1,400&display=swap');
  *{margin:0;padding:0;box-sizing:border-box;}
  body{font-family:'Nunito',sans-serif;background:#fdf8fa;color:#1a1a1a;min-height:100vh;padding:0;}
  .page{max-width:680px;margin:0 auto;background:white;min-height:100vh;position:relative;overflow:hidden;}
  .header{background:linear-gradient(135deg,#1a4a2e,#2d7a4f,#1a4a2e);padding:2.5rem 2rem 2rem;position:relative;overflow:hidden;}
  .header::before{content:'';position:absolute;top:-40px;right:-40px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,0.06);}
  .header::after{content:'';position:absolute;bottom:-60px;left:-20px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,0.04);}
  .header-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1.5rem;}
  .brand{display:flex;align-items:center;gap:0.6rem;}
  .brand-icon{width:44px;height:44px;background:rgba(255,255,255,0.15);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;}
  .brand-name{font-family:'Playfair Display',serif;font-size:1.1rem;color:white;line-height:1.1;}
  .brand-sub{font-size:0.7rem;color:rgba(255,255,255,0.65);font-weight:600;letter-spacing:0.05em;}
  .badge-paid{background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);color:white;border-radius:20px;padding:4px 14px;font-size:0.72rem;font-weight:700;letter-spacing:0.05em;}
  .header-title{font-family:'Playfair Display',serif;font-size:2rem;color:white;font-weight:700;margin-bottom:0.3rem;}
  .header-sub{font-size:0.82rem;color:rgba(255,255,255,0.7);font-weight:600;letter-spacing:0.03em;}
  .header-divider{width:50px;height:2px;background:rgba(255,255,255,0.35);border-radius:2px;margin:1rem 0;}
  .milk-type{display:inline-flex;align-items:center;gap:0.4rem;background:rgba(255,255,255,0.12);border-radius:20px;padding:5px 14px;font-size:0.78rem;color:white;font-weight:700;}
  .milk-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;}
  .stats{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:0;background:#f0faf4;border-bottom:2px solid #e8f5ed;}
  .stat{padding:1.25rem 0.75rem;text-align:center;border-right:1px solid #daeee3;}
  .stat:last-child{border-right:none;}
  .stat-num{font-family:'Playfair Display',serif;font-size:1.6rem;font-weight:700;color:#1a4a2e;line-height:1;margin-bottom:0.25rem;}
  .stat-lbl{font-size:0.62rem;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#5a8a6a;}
  .stat-num.cost{color:#c44d8a;}
  .recipient-section{padding:1.25rem 2rem;border-bottom:1px solid #f0e8ec;display:flex;justify-content:space-between;align-items:center;}
  .recipient-label{font-size:0.65rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#aaa;margin-bottom:4px;}
  .recipient-name{font-size:1rem;font-weight:800;color:#1a1a1a;}
  .recipient-role{font-size:0.75rem;color:#777;font-weight:600;}
  .amount-due{text-align:right;}
  .amount-label{font-size:0.65rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#aaa;margin-bottom:4px;}
  .amount-value{font-family:'Playfair Display',serif;font-size:1.6rem;font-weight:700;color:#c44d8a;}
  .cal-section{padding:1.5rem 2rem;}
  .cal-title{font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#aaa;margin-bottom:1rem;}
  .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;}
  .cal-header{text-align:center;font-size:0.6rem;font-weight:800;color:#888;text-transform:uppercase;letter-spacing:0.05em;padding:4px 0;}
  .cal-cell{aspect-ratio:1;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;gap:1px;position:relative;}
  .cal-cell.delivered{background:linear-gradient(135deg,#2d7a4f,#1a5a35);color:white;}
  .cal-cell.not-delivered{background:#fdf0f5;color:#e88ab0;border:1px solid #f5d0e0;}
  .cal-cell.empty{background:transparent;}
  .cal-cell.upcoming{background:#fafafa;color:#c8c8c8;border:1px dashed #e8e8e8;}
  .cal-cell .packets-badge{font-size:0.5rem;font-weight:800;background:rgba(255,255,255,0.25);border-radius:6px;padding:1px 4px;color:white;line-height:1.2;}
  .cal-cell.not-delivered .packets-badge{display:none;}
  .table-section{padding:0 2rem 1.5rem;}
  .table-title{font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#aaa;margin-bottom:0.75rem;}
  table{width:100%;border-collapse:collapse;font-size:0.8rem;}
  thead th{background:#f8f2f5;padding:8px 10px;text-align:left;font-size:0.65rem;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#888;}
  thead th:last-child{text-align:right;}
  tbody tr{border-bottom:1px solid #faf4f7;}
  tbody tr:last-child{border-bottom:none;}
  tbody td{padding:7px 10px;color:#333;font-weight:600;}
  tbody td:last-child{text-align:right;}
  .status-pill{display:inline-flex;align-items:center;gap:3px;border-radius:20px;padding:2px 8px;font-size:0.65rem;font-weight:700;}
  .status-pill.delivered{background:#e8f8ed;color:#1a5a35;}
  .status-pill.not-delivered{background:#fdf0f5;color:#c44d8a;}
  .total-row td{font-weight:800;color:#1a1a1a;padding-top:12px;border-top:2px solid #e8e0ec;}
  .footer{padding:1.5rem 2rem;background:#f8f2f5;border-top:1px solid #ecdde4;}
  .footer-note{font-size:0.72rem;color:#999;text-align:center;line-height:1.6;}
  .footer-brand{text-align:center;margin-top:0.5rem;font-size:0.68rem;font-weight:700;color:#c44d8a;letter-spacing:0.05em;}
  @media print{body{background:white;}.page{max-width:100%;}.no-print{display:none;}}
</style>
</head>
<body>
<div class="page">
  <div class="no-print" style="padding:1rem;background:#1a4a2e;display:flex;justify-content:flex-end;gap:0.5rem;">
    <button onclick="window.print()" style="background:#4ade80;color:#14532d;border:none;border-radius:10px;padding:8px 20px;font-weight:800;font-size:0.85rem;cursor:pointer;font-family:'Nunito',sans-serif;">🖨️ Print / Save PDF</button>
    <button onclick="window.close()" style="background:rgba(255,255,255,0.15);color:white;border:none;border-radius:10px;padding:8px 14px;font-weight:700;font-size:0.85rem;cursor:pointer;font-family:'Nunito',sans-serif;">✕ Close</button>
  </div>
  <div class="header">
    <div class="header-top">
      <div class="brand"><div class="brand-icon">🥛</div><div><div class="brand-name">VV Home</div><div class="brand-sub">Milk Account</div></div></div>
      <div class="badge-paid">MONTHLY STATEMENT</div>
    </div>
    <div class="header-title">${monthName} ${year}</div>
    <div class="header-sub">Milk Delivery Account Statement</div>
    <div class="header-divider"></div>
    <div class="milk-type"><div class="milk-dot"></div>Aavin Green Packet · ₹${settings.pricePerPacket}/packet</div>
  </div>
  <div class="stats">
    <div class="stat"><div class="stat-num">${deliveredDays}</div><div class="stat-lbl">Delivered</div></div>
    <div class="stat"><div class="stat-num">${days.filter(d=>!d.delivered&&!d.upcoming).length}</div><div class="stat-lbl">Not Delivered</div></div>
    <div class="stat"><div class="stat-num">${totalPackets}</div><div class="stat-lbl">Total Packets</div></div>
    <div class="stat"><div class="stat-num cost">₹${totalCost}</div><div class="stat-lbl">Amount Due</div></div>
  </div>
  <div class="recipient-section">
    <div><div class="recipient-label">Statement For</div><div class="recipient-name">Mr. Sangaiya</div><div class="recipient-role">Milk Delivery — Aavin Distributor</div></div>
    <div class="amount-due"><div class="amount-label">Total Due</div><div class="amount-value">₹${totalCost}</div></div>
  </div>
  <div class="cal-section">
    <div class="cal-title">📅 Delivery Calendar</div>
    <div class="cal-grid">
      ${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>`<div class="cal-header">${d}</div>`).join("")}
      ${Array(new Date(year,month,1).getDay()).fill('<div class="cal-cell empty"></div>').join("")}
      ${days.map(d=>{const extraPkts=d.packets>settings.defaultPackets;return `<div class="cal-cell ${d.delivered?"delivered":d.upcoming?"upcoming":"not-delivered"}"><span>${d.day}</span>${d.delivered&&extraPkts?`<span class="packets-badge">${d.packets}p</span>`:""}</div>`;}).join("")}
    </div>
    <div style="display:flex;gap:1rem;margin-top:0.75rem;font-size:0.68rem;font-weight:700;color:#666;">
      <span style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg,#2d7a4f,#1a5a35);display:inline-block;"></span> Delivered</span>
      <span style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:3px;background:#fdf0f5;border:1px solid #f5d0e0;display:inline-block;"></span> Not Delivered</span>
    </div>
  </div>
  <div class="table-section">
    <div class="table-title">📋 Daily Delivery Log</div>
    <table>
      <thead><tr><th>Date</th><th>Day</th><th>Status</th><th>Packets</th><th>Amount</th></tr></thead>
      <tbody>
        ${days.filter(d=>d.delivered).map(d=>`<tr><td>${String(d.day).padStart(2,"0")} ${monthName.slice(0,3)}</td><td>${d.dayName}</td><td><span class="status-pill delivered">✓ Delivered</span></td><td>${d.packets} pkt${d.packets>1?"s":""}</td><td>₹${d.packets*settings.pricePerPacket}</td></tr>`).join("")}
        ${days.filter(d=>!d.delivered&&!d.upcoming).map(d=>`<tr><td style="color:#bbb">${String(d.day).padStart(2,"0")} ${monthName.slice(0,3)}</td><td style="color:#bbb">${d.dayName}</td><td><span class="status-pill not-delivered">✕ Not Delivered</span></td><td style="color:#bbb">—</td><td style="color:#bbb">—</td></tr>`).join("")}
        <tr class="total-row"><td colspan="3">Total</td><td>${totalPackets} packets</td><td>₹${totalCost}</td></tr>
      </tbody>
    </table>
  </div>
  <div class="footer">
    <div class="footer-note">Generated on ${new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})} &nbsp;·&nbsp; Rate: ₹${settings.pricePerPacket}/packet &nbsp;·&nbsp; Default: ${settings.defaultPackets} packets/day &nbsp;·&nbsp; Aavin Green Packet</div>
    <div class="footer-brand">VV Home — Family Dashboard</div>
  </div>
</div>
</body>
</html>`;
}
/* ══ END PDF GENERATOR ══ */

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes milkCellIn {
    from { opacity:0; transform:scale(0.4); }
    60%  { transform:scale(1.22); }
    to   { opacity:1; transform:scale(1); }
  }
  @keyframes milkDeliveredPop {
    0%   { transform:scale(1); }
    20%  { transform:scale(1.4); box-shadow:0 0 0 8px rgba(45,122,79,0.22); }
    50%  { transform:scale(0.88); }
    75%  { transform:scale(1.1); }
    100% { transform:scale(1); box-shadow:0 0 0 0 rgba(45,122,79,0); }
  }
  @keyframes milkNotDeliveredPop {
    0%   { transform:scale(1); }
    20%  { transform:scale(1.28); box-shadow:0 0 0 7px rgba(236,89,148,0.2); }
    55%  { transform:scale(0.9); }
    80%  { transform:scale(1.07); }
    100% { transform:scale(1); }
  }
  @keyframes milkClearPop {
    0%   { transform:scale(1); opacity:1; }
    40%  { transform:scale(0.65); opacity:0.4; }
    100% { transform:scale(1); opacity:1; }
  }
  @keyframes milkBadgeIn {
    from { opacity:0; transform:scale(0.5) translateY(-3px); }
    60%  { transform:scale(1.3) translateY(0); }
    to   { opacity:1; transform:scale(1) translateY(0); }
  }
  @keyframes milkStatIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes milkMonthIn {
    from { opacity:0; transform:translateX(26px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes milkMonthInLeft {
    from { opacity:0; transform:translateX(-26px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes milkTodayRing {
    0%,100% { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 5px rgba(45,122,79,0.15); }
    50%      { box-shadow:0 0 0 2px var(--sage-deep), 0 0 0 8px rgba(45,122,79,0.06); }
  }
  @keyframes milkFooterReveal {
    from { opacity:0; transform:scale(0.85) translateY(4px); }
    to   { opacity:1; transform:scale(1) translateY(0); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes packetCountPop {
    0%   { transform:scale(1); }
    40%  { transform:scale(1.35); }
    70%  { transform:scale(0.9); }
    100% { transform:scale(1); }
  }
  @keyframes statementGlow {
    0%,100% { box-shadow:0 4px 16px rgba(26,74,46,0.3); }
    50%      { box-shadow:0 4px 28px rgba(26,74,46,0.55), 0 0 0 4px rgba(74,222,128,0.15); }
  }
`;

function injectStyles() {
  if (!document.getElementById("milk-anim-styles")) {
    const s = document.createElement("style");
    s.id = "milk-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up hook ── */
function useCountUp(target, duration=750) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(()=>{
    const to=Number(target)||0;
    const start=performance.now();
    const tick=(now)=>{
      const p=Math.min((now-start)/duration,1);
      setVal(Math.round(to*(1-Math.pow(1-p,3))));
      if(p<1) raf.current=requestAnimationFrame(tick);
    };
    raf.current=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf.current);
  },[target]);
  return val;
}

export default function Milk() {
  const now = new Date();
  const [year,  setYear]   = useState(now.getFullYear());
  const [month, setMonth]  = useState(now.getMonth());
  const [logs,  setLogs]   = useState({});
  const [settings, setSettings] = useState({defaultPackets:2,pricePerPacket:24});
  const [settingsModal, setSettingsModal] = useState(false);
  const [editModal, setEditModal]         = useState(null);
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState(null);
  const [generating, setGenerating] = useState(false);
  const [mounted, setMounted]     = useState(false);
  const [tapAnim, setTapAnim]     = useState({});
  const [navDir, setNavDir]       = useState("left");
  const [calKey, setCalKey]       = useState(0);
  const [packetAnim, setPacketAnim] = useState(false);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),3000); };

  useEffect(()=>{
    fetch(`${API_URL}/milk/settings`,{headers:HDR})
      .then(r=>r.ok?r.json():null)
      .then(d=>{ if(d) setSettings({defaultPackets:d.defaultPackets,pricePerPacket:Number(d.pricePerPacket)}); })
      .catch(()=>{});
  },[]);

  useEffect(()=>{
    setLoading(true);
    fetch(`${API_URL}/milk?month=${month+1}&year=${year}`,{headers:HDR})
      .then(r=>r.ok?r.json():[])
      .then(data=>{
        if(Array.isArray(data)){
          const map={};
          data.forEach(l=>{ map[l.date?.split("T")[0]||l.date]={delivered:Boolean(l.delivered),packets:l.packets||2}; });
          setLogs(map);
        }
      })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[month,year]);

  const daysInMonth=new Date(year,month+1,0).getDate();
  const firstDay=new Date(year,month,1).getDay();
  const ds=(d)=>`${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;

  const saveLog=async(key,e,prevVal)=>{
    try{
      const r=await fetch(`${API_URL}/milk`,{method:"POST",headers:HDR,body:JSON.stringify({date:key,delivered:e.delivered,packets:e.packets})});
      if(!r.ok) throw new Error();
    }catch{
      // roll back so the calendar never shows something that isn't saved
      setLogs(p=>{ const n={...p}; if(prevVal) n[key]=prevVal; else delete n[key]; return n; });
    }
  };

  const isFuture=(day)=>new Date(year,month,day) > new Date(now.getFullYear(),now.getMonth(),now.getDate());

  const tap=(day)=>{
    if(isFuture(day)) return;
    const key=ds(day), ex=logs[key];
    if(ex){
      setEditModal({day,key,delivered:ex.delivered,packets:ex.packets||settings.defaultPackets});
    } else {
      const e={delivered:true,packets:settings.defaultPackets};
      setTapAnim(p=>({...p,[key]:"delivered"}));
      setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[key];return n;}),520);
      setLogs(p=>({...p,[key]:e}));
      saveLog(key,e,undefined);
      toast(`${day} ${MONTHS[month].slice(0,3)} · ${e.packets} packet${e.packets>1?"s":""} delivered`);
    }
  };

  // Mark every unmarked day up to today as delivered (for when you forget for a few days)
  const fillMonth=async()=>{
    const last = (year===now.getFullYear()&&month===now.getMonth()) ? now.getDate() : daysInMonth;
    const missing=[];
    for(let d=1; d<=last; d++){ if(!isFuture(d) && !logs[ds(d)]) missing.push(d); }
    if(!missing.length){ toast("Every day so far is already marked"); return; }
    const ok=await confirmDialog({
      title:`Mark ${missing.length} day${missing.length>1?"s":""} as delivered?`,
      message:`All unmarked days in ${MONTHS[month]} up to ${last===daysInMonth?"month end":"today"} get ${settings.defaultPackets} packet${settings.defaultPackets>1?"s":""}. Days you've already marked stay as they are.`,
      confirmLabel:"Mark delivered", icon:"🥛",
    });
    if(!ok) return;
    const e={delivered:true,packets:settings.defaultPackets};
    setLogs(p=>{ const n={...p}; missing.forEach(d=>{ n[ds(d)]=e; }); return n; });
    let failed=0;
    for(const d of missing){
      try{ const r=await fetch(`${API_URL}/milk`,{method:"POST",headers:HDR,body:JSON.stringify({date:ds(d),...e}),__silent:true}); if(!r.ok) throw 0; }
      catch{ failed++; setLogs(p=>{ const n={...p}; delete n[ds(d)]; return n; }); }
    }
    if(failed) toast.error(`${failed} day${failed>1?"s":""} couldn't be saved — try again`);
    else toast(`${missing.length} day${missing.length>1?"s":""} marked`);
  };

  const saveEdit=()=>{
    const e={delivered:editModal.delivered,packets:Number(editModal.packets)||settings.defaultPackets};
    const prevVal=logs[editModal.key];
    const anim=editModal.delivered?"delivered":"notdelivered";
    setTapAnim(p=>({...p,[editModal.key]:anim}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[editModal.key];return n;}),520);
    setLogs(p=>({...p,[editModal.key]:e}));
    saveLog(editModal.key,e,prevVal);
    setEditModal(null);
    toast(e.delivered?`Updated · ${e.packets} packet${e.packets>1?"s":""}`:"Marked as not delivered");
  };

  const unmark=()=>{
    setTapAnim(p=>({...p,[editModal.key]:"clear"}));
    setTimeout(()=>setTapAnim(p=>{const n={...p};delete n[editModal.key];return n;}),420);
    setLogs(p=>{ const n={...p}; delete n[editModal.key]; return n; });
    fetch(`${API_URL}/milk/delete`,{method:"POST",headers:HDR,body:JSON.stringify({date:editModal.key})}).catch(()=>{});
    setEditModal(null);
    toast("Cleared");
  };

  const saveSettings=async()=>{
    try{
      const r=await fetch(`${API_URL}/milk/settings`,{method:"PUT",headers:HDR,body:JSON.stringify(settings)});
      if(!r.ok) return;
      setSettingsModal(false); toast("Milk settings saved");
    }catch{}
  };

  const changePackets=(delta)=>{
    setPacketAnim(true);
    setTimeout(()=>setPacketAnim(false),350);
    setEditModal(p=>({...p,packets:Math.min(10,Math.max(1,(p.packets||2)+delta))}));
  };

  let del=0, pkts=0;
  for(let d=1;d<=daysInMonth;d++){
    const l=logs[ds(d)];
    if(l?.delivered){ del++; pkts+=l.packets||settings.defaultPackets; }
  }
  const cost=pkts*Number(settings.pricePerPacket||0);

  const cDel  = useCountUp(del,  700);
  let notDel=0;
  for(let d=1;d<=daysInMonth;d++){ if(!logs[ds(d)]?.delivered && !isFuture(d)) notDel++; }
  const cNot  = useCountUp(notDel, 700);
  const cPkts = useCountUp(pkts, 800);
  const cCost = useCountUp(cost, 900);

  const prev=()=>{ setNavDir("right"); setCalKey(k=>k+1); month===0?(setMonth(11),setYear(y=>y-1)):setMonth(m=>m-1); };
  const next=()=>{ setNavDir("left");  setCalKey(k=>k+1); month===11?(setMonth(0),setYear(y=>y+1)):setMonth(m=>m+1); };

  const downloadPDF=()=>{
    const html=generateMilkPDF({month,year,logs,settings,daysInMonth,deliveredDays:del,totalPackets:pkts,totalCost:cost});
    openDocument({ html, title:`Milk statement · ${MONTHS[month]} ${year}`, filename:`Milk-Statement-${MONTHS[month]}-${year}.pdf` });
  };

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header vv-page-head">
        <div>
          <h1 className="page-title">Milk delivery</h1>
          <p className="page-subtitle">Tap a day to mark it · tap again to edit</p>
        </div>
        <div className="vv-head-actions">
          <button className="vv-icon-btn" onClick={()=>setSettingsModal(true)} aria-label="Milk settings" title="Settings">
            <Icon.Settings size={17}/>
          </button>
        </div>
      </div>

      <div className="vv-action-row">
        <button className="btn btn-primary" onClick={downloadPDF} style={{background:"linear-gradient(180deg,#2d7a4f,#1a4a2e)",boxShadow:"0 6px 16px -6px rgba(26,74,46,.55)"}}>
          <Icon.FileText size={16}/> {MONTHS[month].slice(0,3)} statement
        </button>
        <button className="btn btn-secondary" onClick={fillMonth}>
          <Icon.Check size={16}/> Mark missed days
        </button>
      </div>

      {/* ── Summary strip ── */}
      <div className="vv-summary">
        {[
          ["Delivered", `${cDel} days`],
          ["Missed", `${cNot} days`],
          ["Packets", cPkts],
          ["This month", `₹${cCost.toLocaleString("en-IN")}`],
        ].map(([l,v],i)=>(
          <div key={l} className={`vv-summary-cell ${i===3?"hero":""}`}>
            <div className="vv-summary-label">{l}</div>
            <div className="vv-summary-value vv-num">{v}</div>
          </div>
        ))}
      </div>

      {/* ── Calendar Card ── */}
      <div className="card" style={{animation:mounted?"milkStatIn 0.5s ease 0.32s both":"none"}}>
        {/* Month nav */}
        <div className="vv-month-nav">
          <button className="vv-icon-btn" onClick={prev} aria-label="Previous month"><Icon.ChevronLeft size={18}/></button>
          <h2 key={`${month}-${year}`} className="vv-month-title" aria-live="polite"
            style={{animation:`${navDir==="left"?"milkMonthIn":"milkMonthInLeft"} 0.3s ease both`}}>
            {MONTHS[month]} <span>{year}</span>
          </h2>
          <button className="vv-icon-btn" onClick={next} aria-label="Next month"><Icon.ChevronRight size={18}/></button>
        </div>

        {loading ? (
          <div style={{textAlign:"center",padding:"2rem"}}>
            <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
          </div>
        ) : (
          <div
            key={calKey}
            className="cal-grid"
            style={{animation:`${navDir==="left"?"milkMonthIn":"milkMonthInLeft"} 0.38s cubic-bezier(0.34,1.56,0.64,1) both`}}
          >
            {DAYS.map(d=><div key={d} className="cal-day-header">{d}</div>)}
            {Array(firstDay).fill(null).map((_,i)=><div key={`e${i}`} className="cal-day empty"/>)}

            {Array(daysInMonth).fill(null).map((_,i)=>{
              const day=i+1, key=ds(day), log=logs[key];
              const isToday=year===now.getFullYear()&&month===now.getMonth()&&day===now.getDate();
              const isDelivered=log?.delivered;
              const isExtra=isDelivered&&log.packets>settings.defaultPackets;
              const anim=tapAnim[key];

              let tapStyle="none";
              if(anim==="delivered")    tapStyle="milkDeliveredPop 0.5s cubic-bezier(0.34,1.56,0.64,1)";
              else if(anim==="notdelivered") tapStyle="milkNotDeliveredPop 0.42s cubic-bezier(0.34,1.56,0.64,1)";
              else if(anim==="clear")   tapStyle="milkClearPop 0.35s ease";

              return (
                <button
                  key={day}
                  className={`cal-day ${log?(isDelivered?"delivered":"not-delivered"):""} ${isToday?"today":""} ${isFuture(day)?"future":""}`}
                  onClick={()=>tap(day)}
                  disabled={isFuture(day)}
                  aria-label={`${day} ${MONTHS[month]}: ${log?(isDelivered?`delivered, ${log.packets} packets`:"not delivered"):isFuture(day)?"upcoming":"not marked"}`}
                  style={{
                    position:"relative", userSelect:"none",
                    flexDirection:"column", display:"flex",
                    alignItems:"center", justifyContent:"center", gap:0,
                    transition:"background 0.2s ease",
                    animation: anim
                      ? tapStyle
                      : `milkCellIn 0.4s cubic-bezier(0.34,1.56,0.64,1) ${0.03+i*0.018}s both`,
                    ...(isToday && !anim
                      ? {
                          animationName:"milkTodayRing, milkCellIn",
                          animationDuration:"2.5s, 0.4s",
                          animationDelay:`0.9s, ${0.03+i*0.018}s`,
                          animationIterationCount:"infinite, 1",
                          animationTimingFunction:"ease-in-out, cubic-bezier(0.34,1.56,0.64,1)",
                          animationFillMode:"none, both",
                        }
                      : {}),
                  }}
                >
                  <span>{day}</span>
                  {isExtra && (
                    <span style={{
                      fontSize:"0.55rem", fontWeight:800, lineHeight:1, marginTop:1,
                      background:"rgba(0,0,0,0.25)", color:"#fff",
                      borderRadius:4, padding:"1px 3px", letterSpacing:"0.02em",
                      animation:"milkBadgeIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both",
                    }}>
                      {log.packets}p
                    </span>
                  )}

                </button>
              );
            })}
          </div>
        )}

        <div className="divider"/>
        <div
          className="text-sm text-soft"
          style={{
            textAlign:"center",
            animation:mounted?"milkFooterReveal 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.5s both":"none",
          }}
        >
          ₹{settings.pricePerPacket}/packet · Default: {settings.defaultPackets}/day ·{" "}
          <strong style={{color:"var(--blush-500)",fontFamily:"'Fraunces Variable',serif"}}>
            ₹{cost.toLocaleString("en-IN")} this month
          </strong>
        </div>
      </div>

      {/* ── Settings Modal ── */}
      {settingsModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setSettingsModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Milk Settings</div>
              <button className="modal-close" onClick={()=>setSettingsModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-row" key="settings">
                  <div className="form-group">
                    <label className="form-label">Price/Packet (₹)</label>
                    <input type="number" className="form-input" value={settings.pricePerPacket}
                      onChange={e=>setSettings(s=>({...s,pricePerPacket:parseFloat(e.target.value)||0}))} autoFocus/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Packets/Day</label>
                    <input type="number" min="1" max="10" className="form-input" value={settings.defaultPackets}
                      onChange={e=>setSettings(s=>({...s,defaultPackets:parseInt(e.target.value)||2}))}/>
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"1rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setSettingsModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveSettings}>Save</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.08+i*0.09}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      {editModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setEditModal(null)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit — {editModal.day} {MONTHS[month]}</div>
              <button className="modal-close" onClick={()=>setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="delivered">
                  <label className="form-label">Delivered?</label>
                  <div className="flex gap-sm">
                    <button className={`chip ${editModal.delivered?"selected":""}`}
                      onClick={()=>setEditModal(p=>({...p,delivered:true}))}>
                      <Icon.CheckCircle size={13}/> Yes
                    </button>
                    <button className={`chip ${!editModal.delivered?"selected":""}`}
                      onClick={()=>setEditModal(p=>({...p,delivered:false}))}>
                      <Icon.X size={13}/> No
                    </button>
                  </div>
                </div>,

                editModal.delivered && (
                  <div className="form-group" key="packets">
                    <label className="form-label">Packets</label>
                    <div className="flex gap-sm items-center">
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{fontSize:"1.2rem",padding:"0.3rem 0.8rem"}}
                        onClick={()=>changePackets(-1)}
                      >−</button>
                      <span style={{
                        fontSize:"1.4rem", fontFamily:"'Fraunces Variable',serif",
                        minWidth:32, textAlign:"center", fontWeight:600,
                        display:"inline-block",
                        animation: packetAnim ? "packetCountPop 0.35s cubic-bezier(0.34,1.56,0.64,1)" : "none",
                      }}>
                        {editModal.packets}
                      </span>
                      <button
                        className="btn btn-ghost btn-sm"
                        style={{fontSize:"1.2rem",padding:"0.3rem 0.8rem"}}
                        onClick={()=>changePackets(1)}
                      >+</button>
                    </div>
                  </div>
                ),

                <div className="flex gap-sm" key="btns" style={{justifyContent:"space-between",marginTop:"1rem"}}>
                  <button className="btn btn-danger btn-sm" onClick={unmark}>
                    <Icon.Trash size={14}/> Unmark
                  </button>
                  <div className="flex gap-sm">
                    <button className="btn btn-ghost" onClick={()=>setEditModal(null)}>Cancel</button>
                    <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                  </div>
                </div>,
              ].filter(Boolean).map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.08+i*0.09}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className="toast success"><Icon.CheckCircle size={16}/> {toast}</div>
        </div>
      )}
    </div>
  );
}