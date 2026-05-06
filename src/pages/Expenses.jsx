import { useState, useEffect, useMemo, useRef } from "react";
import { Icon } from "../components/Icons";

const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt        = (n) => `₹${Number(n||0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Food","Grocery","Transport","Shopping","Medical","Entertainment","Utilities","Education","Other"];
const DAYS       = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const HDR        = { "Content-Type": "application/json" };

const DAYS_FULL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const CAT_ICONS = {
  Food:"🍜", Grocery:"🛒", Transport:"🚌", Shopping:"🛍️",
  Medical:"💊", Entertainment:"🎬", Utilities:"⚡", Education:"📚", Other:"💳"
};
const CAT_COLORS = {
  Food:"#e85d94", Grocery:"#2d7a4f", Transport:"#2563eb",
  Shopping:"#7c3aed", Medical:"#dc2626", Entertainment:"#d97706",
  Utilities:"#0891b2", Education:"#059669", Other:"#6b7280"
};

/* ══════════════════════════════════════════════════════════════════
   PDF GENERATOR — DO NOT MODIFY (inlined to avoid Vercel import issues)
   ══════════════════════════════════════════════════════════════════ */
function pdfFmt(n) { return `₹${Number(n||0).toLocaleString("en-IN")}`; }
function fmtDate(d) {
  if (!d) return "";
  try { const dt=new Date(d); return dt.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}); } catch { return d; }
}
function fmtDay(d) {
  if (!d) return "";
  try { return DAYS_FULL[new Date(d).getDay()]; } catch { return ""; }
}
function donutChart(slices, size=160) {
  const total = slices.reduce((s,x)=>s+x.value,0);
  if (!total) return `<svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${size*0.35}" fill="#f0e8f0"/></svg>`;
  const cx=size/2, cy=size/2, r=size*0.38;
  let paths=[]; let angle=-90;
  slices.forEach(s=>{
    const sweep = (s.value/total)*360-1;
    const a1=angle*(Math.PI/180), a2=(angle+sweep)*(Math.PI/180);
    const x1=cx+r*Math.cos(a1), y1=cy+r*Math.sin(a1);
    const x2=cx+r*Math.cos(a2), y2=cy+r*Math.sin(a2);
    const lg = sweep>180?1:0;
    paths.push(`<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${lg},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${s.color}" opacity="0.88"/>`);
    angle += sweep+1;
  });
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${paths.join("")}<circle cx="${cx}" cy="${cy}" r="${r*0.52}" fill="white"/></svg>`;
}
function barChart(data, width=540, height=110) {
  if (!data.length) return "";
  const max = Math.max(...data.map(d=>d.value),1);
  const barW = Math.floor((width-40)/data.length)-3;
  const bars = data.map((d,i)=>{
    const bh = Math.max(3,Math.floor((d.value/max)*(height-30)));
    const x = 20+i*(barW+3);
    const y = height-20-bh;
    return `<rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="3" fill="${d.value===max?"#c44d8a":"#e8b8d0"}" opacity="0.9"/>
      <text x="${x+barW/2}" y="${height-5}" text-anchor="middle" font-size="8" fill="#999" font-family="Nunito,sans-serif">${d.label?.slice(0,3)||""}</text>`;
  });
  return `<svg width="100%" viewBox="0 0 ${width} ${height}" style="display:block;">
    <line x1="18" y1="2" x2="18" y2="${height-18}" stroke="#f0e8f0" stroke-width="1"/>
    <line x1="18" y1="${height-18}" x2="${width}" y2="${height-18}" stroke="#f0e8f0" stroke-width="1"/>
    ${bars.join("")}
  </svg>`;
}
function generateExpensePDF({ expenses, dateFrom, dateTo }) {
  const filtered = expenses.filter(e=>{
    const ed = e.date?.split("T")[0]||"";
    if (dateFrom && ed<dateFrom) return false;
    if (dateTo && ed>dateTo) return false;
    return true;
  });
  if (!filtered.length) return null;
  const total = filtered.reduce((s,e)=>s+Number(e.amount||0),0);
  const vikasTotal = filtered.filter(e=>e.person==="Vikas").reduce((s,e)=>s+Number(e.amount||0),0);
  const varshaTotal = filtered.filter(e=>e.person==="Varsha").reduce((s,e)=>s+Number(e.amount||0),0);
  const uniqueDays = new Set(filtered.map(e=>e.date?.split("T")[0])).size;
  const avgPerDay = total/Math.max(1,uniqueDays);
  const catMap = {};
  filtered.forEach(e=>{
    const c=e.category||"Other";
    if(!catMap[c]) catMap[c]={name:c,total:0,count:0,vikas:0,varsha:0};
    catMap[c].total+=Number(e.amount||0); catMap[c].count++;
    if(e.person==="Vikas") catMap[c].vikas+=Number(e.amount||0);
    else catMap[c].varsha+=Number(e.amount||0);
  });
  const catList = Object.values(catMap).sort((a,b)=>b.total-a.total);
  const dowMap = {};
  DAYS_FULL.forEach(d=>dowMap[d]={name:d,total:0,count:0});
  filtered.forEach(e=>{ try { const d=DAYS_FULL[new Date(e.date).getDay()]; if(dowMap[d]){dowMap[d].total+=Number(e.amount||0);dowMap[d].count++;} } catch{} });
  const dowList = DAYS_FULL.map(d=>dowMap[d]);
  const biggestDow = [...dowList].sort((a,b)=>b.total-a.total)[0];
  const smallestDow = [...dowList].filter(d=>d.total>0).sort((a,b)=>a.total-b.total)[0];
  const dateMap = {};
  filtered.forEach(e=>{
    const k=e.date?.split("T")[0]||"Unknown";
    if(!dateMap[k]) dateMap[k]={date:k,total:0,expenses:[]};
    dateMap[k].total+=Number(e.amount||0); dateMap[k].expenses.push(e);
  });
  const dateList = Object.values(dateMap).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const highestDay = [...dateList].sort((a,b)=>b.total-a.total)[0];
  const lowestDay = [...dateList].filter(d=>d.total>0).sort((a,b)=>a.total-b.total)[0];
  const top5 = [...filtered].sort((a,b)=>Number(b.amount||0)-Number(a.amount||0)).slice(0,5);
  const tips = [];
  if (catList[0]) tips.push(`Your biggest spend category is <strong>${catList[0].name}</strong> at ${pdfFmt(catList[0].total)} (${total>0?Math.round(catList[0].total/total*100):0}% of total). Setting a monthly cap of ${pdfFmt(Math.round(catList[0].total*0.8))} could save ${pdfFmt(Math.round(catList[0].total*0.2))}.`);
  if (biggestDow?.total>0) tips.push(`You spend the most on <strong>${biggestDow.name}s</strong>. Plan and limit impulse spending on this day — carry only the cash you need.`);
  if (Math.abs(vikasTotal-varshaTotal) > total*0.1) { const higher=vikasTotal>varshaTotal?"Vikas":"Varsha"; tips.push(`<strong>${higher}</strong> spends significantly more. A shared spending review each week can help balance household finances.`); }
  if (catMap["Food"]?.total > total*0.2) tips.push(`Food is ${total>0?Math.round(catMap["Food"].total/total*100):0}% of expenses. Cooking at home 3 extra days a week could save up to ${pdfFmt(Math.round(catMap["Food"].total*0.3))} monthly.`);
  if (catMap["Shopping"]?.total > total*0.12) tips.push(`Shopping at ${pdfFmt(catMap["Shopping"].total)} — try the 48-hour rule before non-essential purchases. This alone could cut shopping by 20-30%.`);
  if (catMap["Entertainment"]?.total) tips.push(`Entertainment at ${pdfFmt(catMap["Entertainment"].total)}. Look into bundled OTT subscriptions and free local events to reduce this by ${pdfFmt(Math.round((catMap["Entertainment"].total||0)*0.35))}.`);
  tips.push(`Your average spend per day is ${pdfFmt(Math.round(avgPerDay))}. Reducing just ₹50/day saves ${pdfFmt(50*30)} every month — that's ${pdfFmt(50*365)} a year!`);
  if (top5[0]) tips.push(`Your single biggest transaction was <strong>${top5[0].description}</strong> at ${pdfFmt(top5[0].amount)}. For large one-time spends, plan and budget ahead in the month before.`);
  const rangeLabel = dateFrom && dateTo ? `${fmtDate(dateFrom)} – ${fmtDate(dateTo)}` : dateFrom ? `From ${fmtDate(dateFrom)}` : "All Expenses";
  const donutSlices = catList.slice(0,8).map(c=>({value:c.total,color:CAT_COLORS[c.name]||"#888"}));
  const dowBars = dowList.map(d=>({label:d.name,value:d.total,color:"#c44d8a"}));
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Expense Report – VV Home</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Playfair+Display:ital,wght@0,700;1,400&display=swap');
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Nunito',sans-serif;background:#fdf8fa;color:#1a1a1a;font-size:13px;}
.page{max-width:720px;margin:0 auto;background:white;}
.header{background:linear-gradient(135deg,#1a0a2e,#3d1060,#c44d8a);padding:2.5rem 2rem 2rem;position:relative;overflow:hidden;}
.header::before{content:'';position:absolute;top:-50px;right:-50px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,0.05);}
.header::after{content:'';position:absolute;bottom:-70px;left:-30px;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,0.03);}
.header-row{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1.5rem;}
.brand-name{font-family:'Playfair Display',serif;font-size:1.2rem;color:white;margin-bottom:2px;}
.brand-sub{font-size:0.68rem;color:rgba(255,255,255,0.6);letter-spacing:0.1em;text-transform:uppercase;}
.badge{background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);color:white;border-radius:20px;padding:4px 14px;font-size:0.7rem;font-weight:700;letter-spacing:0.06em;}
.h-title{font-family:'Playfair Display',serif;font-size:2.2rem;color:white;font-weight:700;}
.h-sub{font-size:0.85rem;color:rgba(255,255,255,0.65);margin-top:6px;}
.h-div{width:50px;height:2px;background:rgba(255,255,255,0.3);border-radius:2px;margin:1rem 0;}
.hero{display:grid;grid-template-columns:1fr 1fr 1fr;background:#f8f2f8;border-bottom:2px solid #ede0f0;}
.hero-s{padding:1.2rem 0.75rem;text-align:center;border-right:1px solid #e8d8f0;}
.hero-s:last-child{border:none;}
.hero-n{font-family:'Playfair Display',serif;font-size:1.5rem;font-weight:700;line-height:1;margin-bottom:4px;}
.hero-l{font-size:0.6rem;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#999;}
.pink{color:#c44d8a;}.blue{color:#2563eb;}.purple{color:#7c3aed;}
.sec{padding:1.4rem 2rem;}
.sec-t{font-size:0.62rem;font-weight:800;text-transform:uppercase;letter-spacing:0.14em;color:#ccc;margin-bottom:1rem;display:flex;align-items:center;gap:6px;}
.sec-t::after{content:'';flex:1;height:1px;background:#f0e8f0;}
.split-g{display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;}
.sp-card{border-radius:14px;padding:1rem;}
.sp-card.v{background:linear-gradient(135deg,#fdf0f7,#fae0f0);}
.sp-card.va{background:linear-gradient(135deg,#f0f0fd,#e4e0f8);}
.sp-av{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:0.9rem;color:white;margin-bottom:7px;}
.sp-av.v{background:linear-gradient(135deg,#e85d94,#c44d8a);}
.sp-av.va{background:linear-gradient(135deg,#7c3aed,#5b21b6);}
.sp-nm{font-weight:800;font-size:0.85rem;margin-bottom:2px;}
.sp-amt{font-family:'Playfair Display',serif;font-size:1.3rem;font-weight:700;}
.sp-amt.v{color:#c44d8a;}.sp-amt.va{color:#7c3aed;}
.sp-pct{font-size:0.68rem;color:#aaa;margin-top:2px;}
.sp-bar{height:5px;background:#e8e0f0;border-radius:3px;margin-top:8px;}
.sp-fill{height:5px;border-radius:3px;}
.cat-g{display:flex;gap:1.25rem;align-items:flex-start;}
.c-row{display:flex;align-items:center;gap:6px;margin-bottom:7px;}
.c-dot{width:9px;height:9px;border-radius:3px;flex-shrink:0;}
.c-nm{font-weight:700;font-size:0.8rem;flex:1;}
.c-bg{height:5px;background:#f0e8f0;border-radius:3px;flex:1;}
.c-fill{height:5px;border-radius:3px;}
.c-pct{font-size:0.7rem;color:#bbb;width:28px;text-align:right;}
.c-amt{font-weight:800;font-size:0.8rem;width:68px;text-align:right;}
.dow-ins{font-size:0.78rem;color:#555;padding:0.7rem 0.9rem;background:#fdf8fa;border-radius:10px;border-left:3px solid #c44d8a;margin-top:0.6rem;line-height:1.5;}
table{width:100%;border-collapse:collapse;font-size:0.78rem;}
thead th{background:#f8f2f8;padding:7px 9px;text-align:left;font-size:0.6rem;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#bbb;}
thead th:nth-child(3),thead th:last-child{text-align:right;}
tbody tr{border-bottom:1px solid #faf4f8;}tbody tr:last-child{border:none;}
tbody td{padding:6px 9px;color:#333;font-weight:600;}
tbody td:nth-child(3),tbody td:last-child{text-align:right;}
.tot td{font-weight:900;color:#1a1a1a;padding-top:9px;border-top:2px solid #e8d8f0;}
.hbar{display:inline-block;height:5px;border-radius:3px;background:#c44d8a;opacity:0.6;margin-left:5px;vertical-align:middle;}
.top-r{display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid #faf4f8;}
.top-r:last-child{border:none;}
.rnk{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.62rem;font-weight:900;flex-shrink:0;}
.r1{background:#ffd700;color:#7a5f00;}.r2{background:#e8e8e8;color:#555;}.r3{background:#d4a574;color:#6b4226;}.rx{background:#f0e8f0;color:#888;}
.hi-g{display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;}
.hi-c{border-radius:11px;padding:0.8rem;}
.tip-c{background:#fdf8fa;border-radius:11px;padding:9px 12px;border-left:3px solid #c44d8a;font-size:0.78rem;color:#444;line-height:1.5;margin-bottom:7px;}
.tip-c strong{color:#c44d8a;}
.dg{margin-bottom:0.85rem;}
.dh{display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #f0e8f0;margin-bottom:3px;}
.dh-l{font-weight:800;font-size:0.78rem;color:#555;}
.dh-t{font-weight:900;color:#c44d8a;font-size:0.85rem;}
.er{display:flex;align-items:center;gap:7px;padding:4px 2px;}
.eav{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:0.72rem;flex-shrink:0;color:white;}
.ed{flex:1;font-weight:700;font-size:0.78rem;}
.em{font-size:0.62rem;color:#bbb;}
.ppill{display:inline-block;border-radius:8px;padding:1px 6px;font-size:0.6rem;font-weight:700;margin-right:2px;}
.cpill{display:inline-block;border-radius:8px;padding:1px 6px;font-size:0.6rem;font-weight:700;}
.pv{background:#fde8f2;color:#c44d8a;}.pva{background:#ede8fd;color:#7c3aed;}
.ea{font-weight:900;font-size:0.82rem;color:#c44d8a;}
.footer{padding:1.1rem 2rem;background:#f8f2f8;border-top:1px solid #ede0f0;text-align:center;}
.ft{font-size:0.68rem;color:#bbb;line-height:1.7;}
.fb{font-weight:800;color:#c44d8a;font-size:0.72rem;letter-spacing:0.05em;margin-top:4px;}
.np{display:flex;}
@media print{.np{display:none!important;}body{background:white;}.page{max-width:100%;}}
</style></head><body><div class="page">
<div class="np" style="background:#1a0a2e;padding:0.65rem 1.5rem;justify-content:space-between;align-items:center;">
  <span style="color:rgba(255,255,255,0.5);font-size:0.72rem;font-weight:700;">VV Home — Expense Report</span>
  <div style="display:flex;gap:0.5rem;">
    <button onclick="window.print()" style="background:#c44d8a;color:white;border:none;border-radius:9px;padding:6px 16px;font-weight:800;font-size:0.8rem;cursor:pointer;font-family:'Nunito',sans-serif;">🖨️ Print / Save PDF</button>
    <button onclick="window.close()" style="background:rgba(255,255,255,0.1);color:white;border:none;border-radius:9px;padding:6px 12px;font-weight:700;font-size:0.8rem;cursor:pointer;font-family:'Nunito',sans-serif;">✕</button>
  </div>
</div>
<div class="header">
  <div class="header-row">
    <div><div class="brand-name">VV Home</div><div class="brand-sub">Family Finance Report</div></div>
    <div class="badge">EXPENSE REPORT</div>
  </div>
  <div class="h-title">Expense Analysis</div>
  <div class="h-sub">${rangeLabel} &nbsp;·&nbsp; Vikas &amp; Varsha</div>
  <div class="h-div"></div>
  <div style="font-size:0.72rem;color:rgba(255,255,255,0.45);">${filtered.length} transactions &nbsp;·&nbsp; Generated ${fmtDate(new Date().toISOString().split("T")[0])}</div>
</div>
<div class="hero">
  <div class="hero-s"><div class="hero-n pink">${pdfFmt(total)}</div><div class="hero-l">Total Spent</div></div>
  <div class="hero-s"><div class="hero-n blue">${filtered.length}</div><div class="hero-l">Transactions</div></div>
  <div class="hero-s"><div class="hero-n purple">${pdfFmt(Math.round(avgPerDay))}</div><div class="hero-l">Avg / Day</div></div>
</div>
<div class="sec">
  <div class="sec-t">👤 Spending by Person</div>
  <div class="split-g">
    <div class="sp-card v"><div class="sp-av v">V</div><div class="sp-nm">Vikas</div><div class="sp-amt v">${pdfFmt(vikasTotal)}</div><div class="sp-pct">${total>0?Math.round(vikasTotal/total*100):0}% &nbsp;·&nbsp; ${filtered.filter(e=>e.person==="Vikas").length} txns</div><div class="sp-bar"><div class="sp-fill" style="width:${total>0?Math.round(vikasTotal/total*100):0}%;background:#c44d8a;"></div></div></div>
    <div class="sp-card va"><div class="sp-av va">V</div><div class="sp-nm">Varsha</div><div class="sp-amt va">${pdfFmt(varshaTotal)}</div><div class="sp-pct">${total>0?Math.round(varshaTotal/total*100):0}% &nbsp;·&nbsp; ${filtered.filter(e=>e.person==="Varsha").length} txns</div><div class="sp-bar"><div class="sp-fill" style="width:${total>0?Math.round(varshaTotal/total*100):0}%;background:#7c3aed;"></div></div></div>
  </div>
</div>
<div class="sec" style="padding-top:0;">
  <div class="sec-t">📊 Category Breakdown</div>
  <div class="cat-g">
    <div style="flex-shrink:0;">${donutChart(donutSlices,155)}<div style="text-align:center;font-size:0.58rem;color:#bbb;margin-top:3px;">by category</div></div>
    <div style="flex:1;">${catList.map(c=>`<div class="c-row"><div class="c-dot" style="background:${CAT_COLORS[c.name]||"#888"};"></div><span style="font-size:0.82rem;">${CAT_ICONS[c.name]||"💳"}</span><span class="c-nm">${c.name}</span><div style="flex:1;margin:0 5px;"><div class="c-bg"><div class="c-fill" style="width:${total>0?Math.round(c.total/total*100):0}%;background:${CAT_COLORS[c.name]||"#888"};opacity:0.7;"></div></div></div><span class="c-pct">${total>0?Math.round(c.total/total*100):0}%</span><span class="c-amt">${pdfFmt(c.total)}</span></div>`).join("")}</div>
  </div>
</div>
<div class="sec" style="padding-top:0;"><div class="sec-t">📅 Spending by Day of Week</div>${barChart(dowBars,560,110)}<div class="dow-ins">💡 <strong>${biggestDow?.name||""}</strong> is your busiest spending day (${pdfFmt(Math.round(biggestDow?.total||0))}).${smallestDow?.name?` <strong>${smallestDow.name}</strong> has the lowest spend — ideal for strict no-spend commitments.`:""}</div></div>
<div class="sec" style="padding-top:0;"><div class="sec-t">📆 Date-wise Summary</div><table><thead><tr><th>Date</th><th>Day</th><th>Amount</th><th>Items</th></tr></thead><tbody>${dateList.map(d=>{const pw=Math.round((d.total/Math.max(...dateList.map(x=>x.total),1))*60);return `<tr><td style="font-weight:700;">${fmtDate(d.date)}</td><td style="color:#aaa;font-size:0.7rem;font-weight:600;">${fmtDay(d.date)}</td><td style="color:#c44d8a;font-weight:800;">${pdfFmt(d.total)}<span class="hbar" style="width:${pw}px;"></span></td><td style="color:#888;">${d.expenses.length}</td></tr>`;}).join("")}<tr class="tot"><td colspan="2">Total</td><td>${pdfFmt(total)}</td><td>${filtered.length}</td></tr></tbody></table></div>
<div class="sec" style="padding-top:0;"><div class="sec-t">🏆 Top 5 Biggest Expenses</div>${top5.map((e,i)=>`<div class="top-r"><div class="rnk ${i===0?"r1":i===1?"r2":i===2?"r3":"rx"}">#${i+1}</div><div style="flex:1"><div style="font-weight:700;font-size:0.85rem;">${e.description}</div><div style="font-size:0.68rem;color:#bbb;">${fmtDate(e.date)} &nbsp;·&nbsp; ${e.person} &nbsp;·&nbsp; ${e.category}</div></div><div style="font-weight:900;color:#c44d8a;font-size:0.95rem;">${pdfFmt(e.amount)}</div></div>`).join("")}</div>
<div class="sec" style="padding-top:0;"><div class="sec-t">⚡ Key Highlights</div><div class="hi-g">${[["📈 Highest Day",highestDay?`${fmtDate(highestDay.date)} — ${pdfFmt(highestDay.total)}`:"—","#fdf0f7","#c44d8a"],["📉 Lowest Day",lowestDay?`${fmtDate(lowestDay.date)} — ${pdfFmt(lowestDay.total)}`:"—","#f0fdf4","#2d7a4f"],["🥇 Top Category",catList[0]?`${catList[0].name} — ${pdfFmt(catList[0].total)}`:"—","#fdf8f0","#d97706"],["💡 Avg per Txn",fmt(Math.round(total/Math.max(filtered.length,1))),"#f8f0fd","#7c3aed"]].map(([l,v,bg,c])=>`<div class="hi-c" style="background:${bg};"><div style="font-size:0.62rem;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#ccc;margin-bottom:3px;">${l.split(" ").slice(1).join(" ")}</div><div style="font-size:0.75rem;">${l.split(" ")[0]}</div><div style="font-weight:800;font-size:0.88rem;color:${c};margin-top:3px;">${v}</div></div>`).join("")}</div></div>
<div class="sec" style="padding-top:0;"><div class="sec-t">💰 Smart Saving Tips — Based on Your Data</div>${tips.map((t,i)=>`<div class="tip-c"><strong>${i+1}.</strong> ${t}</div>`).join("")}</div>
<div class="sec" style="padding-top:0;"><div class="sec-t">📋 Complete Transaction Log</div>${dateList.map(d=>`<div class="dg"><div class="dh"><span class="dh-l">${fmtDate(d.date)} &nbsp;<span style="color:#ccc;font-weight:600;">${fmtDay(d.date)}</span></span><span class="dh-t">${pdfFmt(d.total)}</span></div>${d.expenses.map(e=>`<div class="er"><div class="eav" style="background:${e.person==="Vikas"?"#c44d8a":"#7c3aed"};">${e.person?.[0]||"?"}</div><div style="flex:1"><div class="ed">${e.description}</div><div class="em"><span class="ppill ${e.person==="Vikas"?"pv":"pva"}">${e.person}</span><span class="cpill" style="background:${CAT_COLORS[e.category]||"#888"}18;color:${CAT_COLORS[e.category]||"#888"};">${CAT_ICONS[e.category]||"💳"} ${e.category}</span></div></div><div class="ea">${pdfFmt(e.amount)}</div></div>`).join("")}</div>`).join("")}</div>
<div class="footer"><div class="ft">Period: ${rangeLabel} &nbsp;·&nbsp; Total: ${pdfFmt(total)} &nbsp;·&nbsp; ${filtered.length} transactions<br/>Generated ${fmtDate(new Date().toISOString().split("T")[0])} &nbsp;·&nbsp; For personal use only</div><div class="fb">VV HOME — FAMILY DASHBOARD</div></div>
</div></body></html>`;
}
/* ══ END PDF GENERATOR ══ */

/* ── Inject animation keyframes once ── */
const STYLES = `
  @keyframes expStatIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes expGroupHeaderIn {
    from { opacity:0; transform:translateX(-14px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes expRowIn {
    from { opacity:0; transform:translateX(-10px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes expRowShake {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-8px) rotate(-0.5deg); }
    30%      { transform:translateX(8px)  rotate(0.5deg); }
    45%      { transform:translateX(-5px); }
    60%      { transform:translateX(5px); }
    75%      { transform:translateX(-3px); }
  }
  @keyframes expRowDissolve {
    from { opacity:1; transform:scale(1); max-height:80px; }
    to   { opacity:0; transform:scale(0.94) translateX(-8px); max-height:0; padding:0; margin:0; overflow:hidden; }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes filterSlideDown {
    from { opacity:0; transform:translateY(-8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes totalCountIn {
    from { opacity:0; transform:translateY(8px) scale(0.9); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes reportPulse {
    0%,100% { box-shadow:0 0 0 0 rgba(26,10,46,0.4); }
    50%      { box-shadow:0 0 0 8px rgba(26,10,46,0); }
  }
`;
function injectStyles() {
  if (!document.getElementById("expenses-anim-styles")) {
    const s = document.createElement("style");
    s.id = "expenses-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up number ── */
function CountUp({ target, prefix = "₹", duration = 800, triggerKey = 0 }) {
  const [display, setDisplay] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const to = Number(target) || 0;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setDisplay(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, triggerKey]);
  return <span>{prefix}{display.toLocaleString("en-IN")}</span>;
}

function today()          { return new Date().toISOString().split("T")[0]; }
function thisMonthStart() { const d=new Date(); d.setDate(1); return d.toISOString().split("T")[0]; }
function fmtFull(d) {
  if (!d) return "";
  try { const dt=new Date(d); return `${DAYS[dt.getDay()]}, ${dt.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}`; }
  catch { return d; }
}
function fmtShort(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short"}); } catch { return d; }
}
function groupByDate(expenses) {
  const g={};
  expenses.forEach(e => { const k=e.date?.split("T")[0]||"Unknown"; if(!g[k])g[k]=[]; g[k].push(e); });
  return Object.entries(g).sort((a,b)=>new Date(b[0])-new Date(a[0]));
}

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary]   = useState({today:0,thisWeek:0,thisMonth:0,thisYear:0});
  const [loading, setLoading]   = useState(true);
  const [person, setPerson]     = useState("all");
  const [category, setCategory] = useState("all");
  const [dateFrom, setDateFrom] = useState(thisMonthStart());
  const [dateTo, setDateTo]     = useState(today());
  const [showFilters, setShowFilters] = useState(false);
  const [modal, setModal]           = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);
  const [form, setForm]         = useState({person:"Vikas",category:"Food",description:"",amount:"",date:today()});
  const [incomeForm, setIncomeForm] = useState({person:"Vikas",source:"",amount:"",date:today()});
  const [toast, setToast]       = useState(null);
  const [generating, setGenerating] = useState(false);
  const [mounted, setMounted]   = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [triggerKey, setTriggerKey] = useState(0);
  const [search, setSearch]         = useState("");

  useEffect(() => { injectStyles(); setMounted(true); }, []);

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API_URL}/expenses`,{headers:HDR}),
      fetch(`${API_URL}/expenses/summary`,{headers:HDR}),
    ]).then(async ([eR,sR]) => {
      if (eR.ok) { const d=await eR.json(); if(Array.isArray(d)) setExpenses(d); }
      if (sR.ok) { const d=await sR.json(); if(d) setSummary(d); }
      setTriggerKey(k=>k+1);
    }).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (Array.isArray(expenses)?expenses:[]).filter(e => {
      const ed = e.date?.split("T")[0]||"";
      if (person!=="all" && e.person!==person) return false;
      if (category!=="all" && e.category!==category) return false;
      if (dateFrom && ed<dateFrom) return false;
      if (dateTo && ed>dateTo) return false;
      if (q && !e.description?.toLowerCase().includes(q) &&
               !e.category?.toLowerCase().includes(q) &&
               !e.notes?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [expenses,person,category,dateFrom,dateTo,search]);

  const grouped   = useMemo(()=>groupByDate(filtered),[filtered]);
  const totalAmt  = filtered.reduce((s,e)=>s+Number(e.amount||0),0);
  const vikasAmt  = filtered.filter(e=>e.person==="Vikas").reduce((s,e)=>s+Number(e.amount),0);
  const varshaAmt = filtered.filter(e=>e.person==="Varsha").reduce((s,e)=>s+Number(e.amount),0);

  const setPreset = (p) => {
    const d=new Date();
    if (p==="today")  { setDateFrom(today()); setDateTo(today()); }
    else if (p==="week")  { const s=new Date(d); s.setDate(d.getDate()-d.getDay()); setDateFrom(s.toISOString().split("T")[0]); setDateTo(today()); }
    else if (p==="month") { setDateFrom(thisMonthStart()); setDateTo(today()); }
    else if (p==="last30"){ const s=new Date(d); s.setDate(d.getDate()-30); setDateFrom(s.toISOString().split("T")[0]); setDateTo(today()); }
    else { setDateFrom(""); setDateTo(""); }
    setTriggerKey(k=>k+1);
  };

  const handleAdd = async () => {
    if (!form.description||!form.amount) return;
    const payload={...form,amount:parseFloat(form.amount)};
    try {
      const res=await fetch(`${API_URL}/expenses`,{method:"POST",headers:HDR,body:JSON.stringify(payload)});
      const saved=res.ok?await res.json():null;
      setExpenses(prev=>[saved||{...payload,id:Date.now()},...prev]);
      setSummary(prev=>({...prev,today:Number(prev.today)+payload.amount,thisWeek:Number(prev.thisWeek)+payload.amount,thisMonth:Number(prev.thisMonth)+payload.amount,thisYear:Number(prev.thisYear)+payload.amount}));
    } catch { setExpenses(prev=>[{...payload,id:Date.now()},...prev]); }
    setModal(false);
    setForm({person:"Vikas",category:"Food",description:"",amount:"",date:today()});
    showToast("Expense added! 💸");
    setTriggerKey(k=>k+1);
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setTimeout(async () => {
      try { await fetch(`${API_URL}/expenses/${id}`,{method:"DELETE",headers:HDR}); } catch {}
      setExpenses(prev=>prev.filter(e=>e.id!==id));
      setDeletingId(null);
      showToast("Removed");
      setTriggerKey(k=>k+1);
    }, 580);
  };

  const handleAddIncome = async () => {
    if (!incomeForm.source||!incomeForm.amount) return;
    try { await fetch(`${API_URL}/income`,{method:"POST",headers:HDR,body:JSON.stringify({...incomeForm,amount:parseFloat(incomeForm.amount)})}); } catch {}
    setIncomeModal(false);
    setIncomeForm({person:"Vikas",source:"",amount:"",date:today()});
    showToast("Income logged! 💰");
  };

  const downloadPDF = () => {
    setGenerating(true);
    try {
      const html = generateExpensePDF({ expenses: filtered, dateFrom, dateTo });
      if (!html) { showToast("No expenses to export","error"); setGenerating(false); return; }
      const blob = new Blob([html], { type: "text/html" });
      const url  = URL.createObjectURL(blob);
      const win  = window.open(url, "_blank");
      if (win) win.onload = () => URL.revokeObjectURL(url);
      showToast("Report opened! Use Print → Save as PDF 🖨️");
    } catch { showToast("Error generating report","error"); }
    setGenerating(false);
  };

  /* Track row-level animation index across groups */
  let globalRowIdx = 0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div style={{animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
          <h1 className="page-title">💸 <span style={{fontStyle:"italic",color:"var(--blush-500)"}}>Expenses</span></h1>
          <p className="page-subtitle">Track every rupee, together.</p>
        </div>
        <div className="flex gap-sm" style={{animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.2s both":"none"}}>
          <button className="btn btn-secondary btn-sm" onClick={()=>setIncomeModal(true)}>
            <Icon.IndianRupee size={14}/> Income
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={downloadPDF}
            disabled={generating}
            style={{
              background:"#1a0a2e", color:"white", border:"none",
              animation: generating ? "reportPulse 0.8s ease-in-out infinite" : "none",
              transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)",
            }}
          >
            📄 {generating ? "..." : "Report"}
          </button>
          <button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}>
            <Icon.Plus size={14}/> Add
          </button>
        </div>
      </div>

      {/* ── Stat Cards — stagger + count-up ── */}
      <div className="stats-grid">
        {[
          ["Today",      summary.today,      Icon.Clock,      "0.05s"],
          ["This Week",  summary.thisWeek,   Icon.Calendar,   "0.12s"],
          ["This Month", summary.thisMonth,  Icon.Receipt,    "0.19s"],
          ["This Year",  summary.thisYear,   Icon.TrendingUp, "0.26s"],
        ].map(([l, v, Ic, delay]) => (
          <div
            className="stat-card pink"
            key={l}
            style={{ animation: mounted ? `expStatIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both` : "none" }}
          >
            <div className="stat-card-icon"><Ic /></div>
            <div className="stat-label">{l}</div>
            <div className="stat-value" style={{fontSize:"1.3rem"}}>
              <CountUp target={v} prefix="₹" duration={800} triggerKey={triggerKey} />
            </div>
          </div>
        ))}
      </div>

      {/* ── Filter Bar ── */}
      <div
        className="card"
        style={{
          marginBottom:"1.25rem", padding:"1rem 1.25rem",
          animation: mounted ? "expStatIn 0.45s ease 0.3s both" : "none",
        }}
      >
        <div className="flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem",marginBottom:"0.75rem"}}>
          <div className="flex gap-sm">
            {["all","Vikas","Varsha"].map(p=>(
              <button key={p} className={`chip ${person===p?"selected":""}`} onClick={()=>setPerson(p)}>
                {p==="all"?"All":p}
              </button>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={()=>setShowFilters(f=>!f)}>
            <Icon.Settings size={14}/> Filters
          </button>
        </div>

        <div className="flex gap-sm" style={{flexWrap:"wrap"}}>
          {[["today","Today"],["week","This Week"],["month","This Month"],["last30","Last 30d"],["all","All"]].map(([k,l])=>(
            <button key={k} onClick={()=>setPreset(k)}
              style={{
                fontSize:"0.75rem", padding:"0.3rem 0.7rem",
                background:"var(--warm-50)", border:"1px solid var(--warm-200)",
                borderRadius:8, cursor:"pointer",
                fontFamily:"'Nunito',sans-serif", fontWeight:500, color:"var(--text-soft)",
                transition:"all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
              }}
              onMouseEnter={e=>{e.currentTarget.style.background="var(--blush-50)";e.currentTarget.style.color="var(--blush-500)";}}
              onMouseLeave={e=>{e.currentTarget.style.background="var(--warm-50)";e.currentTarget.style.color="var(--text-soft)";}}
            >{l}</button>
          ))}
        </div>

        {showFilters && (
          <div style={{
            borderTop:"1px solid var(--warm-100)",paddingTop:"0.75rem",marginTop:"0.75rem",
            display:"flex",flexDirection:"column",gap:"0.75rem",
            animation:"filterSlideDown 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
          }}>
            <div className="form-row" style={{margin:0}}>
              <div className="form-group" style={{margin:0}}>
                <label className="form-label">From</label>
                <input type="date" className="form-input" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/>
              </div>
              <div className="form-group" style={{margin:0}}>
                <label className="form-label">To</label>
                <input type="date" className="form-input" value={dateTo} onChange={e=>setDateTo(e.target.value)}/>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Search Bar ── */}
      <div
        className="card"
        style={{
          padding:"0.75rem 1rem", marginBottom:"0.75rem",
          display:"flex", alignItems:"center", gap:"0.75rem",
          animation: mounted ? "expStatIn 0.45s ease 0.33s both" : "none",
          transition:"box-shadow 0.25s ease",
        }}
      >
        <Icon.Search size={16} style={{ color:"var(--text-muted)", flexShrink:0 }}/>
        <input
          className="form-input"
          style={{ border:"none", padding:0, background:"transparent", fontSize:"16px", flex:1, outline:"none" }}
          placeholder="Search expenses..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            style={{ background:"var(--warm-100)", border:"none", cursor:"pointer",
              color:"var(--text-muted)", borderRadius:"50%",
              width:20, height:20, display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:"0.7rem", transition:"all 0.15s cubic-bezier(0.34,1.56,0.64,1)" }}
            onMouseEnter={e=>e.currentTarget.style.transform="scale(1.1) rotate(90deg)"}
            onMouseLeave={e=>e.currentTarget.style.transform="scale(1) rotate(0deg)"}
          >✕</button>
        )}
      </div>

      {/* ── Category Chips ── */}
      <div
        style={{
          display:"flex", gap:"0.4rem", flexWrap:"wrap",
          marginBottom:"1rem", paddingLeft:"0.1rem",
          animation: mounted ? "expStatIn 0.45s ease 0.36s both" : "none",
        }}
      >
        {["all", ...CATEGORIES].map((c, i) => (
          <button
            key={c}
            className={`chip ${category===c ? "selected" : ""}`}
            onClick={() => setCategory(c)}
            style={{
              fontSize:"0.78rem", padding:"0.3rem 0.75rem",
              animation: mounted ? `chipStaggerIn 0.35s cubic-bezier(0.34,1.56,0.64,1) ${i*0.03}s both` : "none",
            }}
          >
            {c === "all" ? "All" : c}
          </button>
        ))}
      </div>

      {/* ── Summary Totals ── */}
      <div
        style={{
          display:"grid", gridTemplateColumns:"1fr 1fr 1fr",
          gap:"0.75rem", marginBottom:"1rem",
          animation: mounted ? "expStatIn 0.45s ease 0.35s both" : "none",
        }}
      >
        {[
          ["Total",  totalAmt,  "var(--blush-500)"],
          ["Vikas",  vikasAmt,  "var(--blush-400)"],
          ["Varsha", varshaAmt, "var(--mauve-deep)"],
        ].map(([l,v,c]) => (
          <div key={l} style={{background:"var(--warm-50)",borderRadius:14,padding:"0.9rem",textAlign:"center"}}>
            <div className="text-sm text-soft" style={{marginBottom:"0.25rem"}}>{l}</div>
            <div style={{fontFamily:"'Bodoni Moda',serif",fontSize:"1.1rem",color:c}}>
              <CountUp target={v} prefix="₹" duration={700} triggerKey={triggerKey} />
            </div>
          </div>
        ))}
      </div>

      <div className="text-sm text-soft mb-sm" style={{marginBottom:"0.75rem"}}>
        {filtered.length} expense{filtered.length!==1?"s":""}
        {dateFrom&&` · ${fmtShort(dateFrom)}`}
        {dateFrom&&dateTo&&dateTo!==dateFrom&&` – ${fmtShort(dateTo)}`}
      </div>

      {/* ── Expense Groups ── */}
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}>
          <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
        </div>
      ) : grouped.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon anim-float">
              {search ? <Icon.Search/> : <Icon.Receipt/>}
            </div>
            <div className="empty-state-text">
              {search
                ? `No results for "${search}"`
                : category !== "all"
                  ? `No expenses in "${category}"`
                  : "No expenses found"}
            </div>
            <div className="empty-state-sub">
              {(search || category !== "all")
                ? "Try a different search or category"
                : "Add your first expense above"}
            </div>
          </div>
        </div>
      ) : grouped.map(([dateKey, dayExp], groupIdx) => {
        const dayTotal = dayExp.reduce((s,e)=>s+Number(e.amount||0),0);
        const groupDelay = Math.min(groupIdx * 0.06, 0.4);

        return (
          <div key={dateKey} style={{marginBottom:"1rem"}}>
            {/* Date header */}
            <div
              className="flex justify-between items-center"
              style={{
                padding:"0.4rem 0.25rem 0.5rem",
                animation: mounted ? `expGroupHeaderIn 0.4s cubic-bezier(0.0,0.0,0.2,1) ${groupDelay}s both` : "none",
              }}
            >
              <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.85rem",color:"var(--text-soft)"}}>
                {fmtFull(dateKey)}
              </span>
              <span style={{fontFamily:"'Bodoni Moda',serif",fontSize:"0.95rem",color:"var(--blush-500)"}}>
                {fmt(dayTotal)}
              </span>
            </div>

            {/* Expense rows card */}
            <div className="card" style={{padding:0,overflow:"hidden"}}>
              {dayExp.map((e, idx) => {
                const rowDelay = Math.min((globalRowIdx++) * 0.04, 0.5);
                const isDeleting = deletingId === e.id;

                return (
                  <div
                    key={e.id}
                    className="flex items-center gap-sm"
                    style={{
                      padding:"0.85rem 1rem",
                      borderBottom: idx < dayExp.length-1 ? "1px solid var(--warm-100)" : "none",
                      overflow:"hidden",
                      animation: isDeleting
                        ? "expRowShake 0.3s ease, expRowDissolve 0.32s ease 0.28s forwards"
                        : mounted
                          ? `expRowIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${rowDelay}s both`
                          : "none",
                      transition:"background 0.15s ease",
                    }}
                  >
                    {/* Avatar */}
                    <div style={{
                      width:36,height:36,borderRadius:"50%",flexShrink:0,
                      background:e.person==="Vikas"?"var(--blush-50)":"rgba(196,181,212,0.2)",
                      display:"flex",alignItems:"center",justifyContent:"center",
                      fontFamily:"'Bodoni Moda',serif",fontSize:"0.9rem",fontWeight:600,
                      color:e.person==="Vikas"?"var(--blush-500)":"var(--mauve-deep)",
                      transition:"transform 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                    }}>
                      {e.person?.[0]}
                    </div>

                    {/* Info */}
                    <div style={{flex:1,minWidth:0}}>
                      <div className="fw-600 text-sm">{e.description}</div>
                      <div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap",marginTop:"0.2rem"}}>
                        <span className={`badge ${e.person==="Vikas"?"badge-pink":"badge-mauve"}`} style={{fontSize:"0.68rem"}}>{e.person}</span>
                        <span className="badge badge-gray" style={{fontSize:"0.68rem"}}>{e.category}</span>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="fw-600" style={{color:"var(--blush-500)",fontFamily:"'Bodoni Moda',serif",fontSize:"1rem",marginRight:"0.5rem",flexShrink:0}}>
                      {fmt(e.amount)}
                    </div>

                    {/* Delete */}
                    <button
                      className="btn btn-icon btn-danger btn-sm"
                      onClick={()=>handleDelete(e.id)}
                      disabled={isDeleting}
                      style={{flexShrink:0}}
                    >
                      <Icon.Trash size={14}/>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* ── Add Expense Modal ── */}
      {modal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Expense</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-row" key="personcat">
                  <div className="form-group">
                    <label className="form-label">Person</label>
                    <select className="form-select" value={form.person} onChange={e=>setForm(p=>({...p,person:e.target.value}))}>
                      <option>Vikas</option><option>Varsha</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>
                      {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>,
                <div className="form-group" key="desc">
                  <label className="form-label">Description</label>
                  <input className="form-input" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="What was this for?" autoFocus/>
                </div>,
                <div className="form-row" key="amtdate">
                  <div className="form-group">
                    <label className="form-label">Amount (₹)</label>
                    <input type="number" className="form-input" value={form.amount} onChange={e=>setForm(p=>({...p,amount:e.target.value}))} placeholder="0"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input type="date" className="form-input" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/>
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"0.5rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAdd}>Add Expense</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Income Modal ── */}
      {incomeModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setIncomeModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Log Income</div>
              <button className="modal-close" onClick={()=>setIncomeModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-row" key="personsrc">
                  <div className="form-group">
                    <label className="form-label">Person</label>
                    <select className="form-select" value={incomeForm.person} onChange={e=>setIncomeForm(p=>({...p,person:e.target.value}))}>
                      <option>Vikas</option><option>Varsha</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Source</label>
                    <input className="form-input" value={incomeForm.source} onChange={e=>setIncomeForm(p=>({...p,source:e.target.value}))} placeholder="Salary, freelance..."/>
                  </div>
                </div>,
                <div className="form-row" key="amtdate">
                  <div className="form-group">
                    <label className="form-label">Amount (₹)</label>
                    <input type="number" className="form-input" value={incomeForm.amount} onChange={e=>setIncomeForm(p=>({...p,amount:e.target.value}))}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input type="date" className="form-input" value={incomeForm.date} onChange={e=>setIncomeForm(p=>({...p,date:e.target.value}))}/>
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"0.5rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setIncomeModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAddIncome}>Log Income</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.07}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type==="success"?<Icon.CheckCircle size={16}/>:<Icon.AlertCircle size={16}/>} {toast.msg}
          </div>
        </div>
      )}
    </div>
  );
}