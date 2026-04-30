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

function fmt(n) { return `₹${Number(n||0).toLocaleString("en-IN")}`; }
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

export function generateExpensePDF({ expenses, dateFrom, dateTo }) {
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

  // Category
  const catMap = {};
  filtered.forEach(e=>{
    const c=e.category||"Other";
    if(!catMap[c]) catMap[c]={name:c,total:0,count:0,vikas:0,varsha:0};
    catMap[c].total+=Number(e.amount||0); catMap[c].count++;
    if(e.person==="Vikas") catMap[c].vikas+=Number(e.amount||0);
    else catMap[c].varsha+=Number(e.amount||0);
  });
  const catList = Object.values(catMap).sort((a,b)=>b.total-a.total);

  // Day of week
  const dowMap = {};
  DAYS_FULL.forEach(d=>dowMap[d]={name:d,total:0,count:0});
  filtered.forEach(e=>{ try { const d=DAYS_FULL[new Date(e.date).getDay()]; if(dowMap[d]){dowMap[d].total+=Number(e.amount||0);dowMap[d].count++;} } catch{} });
  const dowList = DAYS_FULL.map(d=>dowMap[d]);
  const biggestDow = [...dowList].sort((a,b)=>b.total-a.total)[0];
  const smallestDow = [...dowList].filter(d=>d.total>0).sort((a,b)=>a.total-b.total)[0];

  // Date groups
  const dateMap = {};
  filtered.forEach(e=>{
    const k=e.date?.split("T")[0]||"Unknown";
    if(!dateMap[k]) dateMap[k]={date:k,total:0,expenses:[]};
    dateMap[k].total+=Number(e.amount||0); dateMap[k].expenses.push(e);
  });
  const dateList = Object.values(dateMap).sort((a,b)=>new Date(b.date)-new Date(a.date));
  const highestDay = [...dateList].sort((a,b)=>b.total-a.total)[0];
  const lowestDay = [...dateList].filter(d=>d.total>0).sort((a,b)=>a.total-b.total)[0];

  // Top 5
  const top5 = [...filtered].sort((a,b)=>Number(b.amount||0)-Number(a.amount||0)).slice(0,5);

  // Tips
  const tips = [];
  if (catList[0]) tips.push(`Your biggest spend category is <strong>${catList[0].name}</strong> at ${fmt(catList[0].total)} (${total>0?Math.round(catList[0].total/total*100):0}% of total). Setting a monthly cap of ${fmt(Math.round(catList[0].total*0.8))} could save ${fmt(Math.round(catList[0].total*0.2))}.`);
  if (biggestDow?.total>0) tips.push(`You spend the most on <strong>${biggestDow.name}s</strong>. Plan and limit impulse spending on this day — carry only the cash you need.`);
  if (Math.abs(vikasTotal-varshaTotal) > total*0.1) { const higher=vikasTotal>varshaTotal?"Vikas":"Varsha"; tips.push(`<strong>${higher}</strong> spends significantly more. A shared spending review each week can help balance household finances.`); }
  if (catMap["Food"]?.total > total*0.2) tips.push(`Food is ${total>0?Math.round(catMap["Food"].total/total*100):0}% of expenses. Cooking at home 3 extra days a week could save up to ${fmt(Math.round(catMap["Food"].total*0.3))} monthly.`);
  if (catMap["Shopping"]?.total > total*0.12) tips.push(`Shopping at ${fmt(catMap["Shopping"].total)} — try the 48-hour rule before non-essential purchases. This alone could cut shopping by 20-30%.`);
  if (catMap["Entertainment"]?.total) tips.push(`Entertainment at ${fmt(catMap["Entertainment"].total)}. Look into bundled OTT subscriptions and free local events to reduce this by ${fmt(Math.round((catMap["Entertainment"].total||0)*0.35))}.`);
  tips.push(`Your average spend per day is ${fmt(Math.round(avgPerDay))}. Reducing just ₹50/day saves ${fmt(50*30)} every month — that's ${fmt(50*365)} a year!`);
  if (top5[0]) tips.push(`Your single biggest transaction was <strong>${top5[0].description}</strong> at ${fmt(top5[0].amount)}. For large one-time spends, plan and budget ahead in the month before.`);

  const rangeLabel = dateFrom && dateTo
    ? `${fmtDate(dateFrom)} – ${fmtDate(dateTo)}`
    : dateFrom ? `From ${fmtDate(dateFrom)}` : "All Expenses";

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
  <div class="hero-s"><div class="hero-n pink">${fmt(total)}</div><div class="hero-l">Total Spent</div></div>
  <div class="hero-s"><div class="hero-n blue">${filtered.length}</div><div class="hero-l">Transactions</div></div>
  <div class="hero-s"><div class="hero-n purple">${fmt(Math.round(avgPerDay))}</div><div class="hero-l">Avg / Day</div></div>
</div>

<div class="sec">
  <div class="sec-t">👤 Spending by Person</div>
  <div class="split-g">
    <div class="sp-card v">
      <div class="sp-av v">V</div>
      <div class="sp-nm">Vikas</div>
      <div class="sp-amt v">${fmt(vikasTotal)}</div>
      <div class="sp-pct">${total>0?Math.round(vikasTotal/total*100):0}% &nbsp;·&nbsp; ${filtered.filter(e=>e.person==="Vikas").length} txns</div>
      <div class="sp-bar"><div class="sp-fill" style="width:${total>0?Math.round(vikasTotal/total*100):0}%;background:#c44d8a;"></div></div>
    </div>
    <div class="sp-card va">
      <div class="sp-av va">V</div>
      <div class="sp-nm">Varsha</div>
      <div class="sp-amt va">${fmt(varshaTotal)}</div>
      <div class="sp-pct">${total>0?Math.round(varshaTotal/total*100):0}% &nbsp;·&nbsp; ${filtered.filter(e=>e.person==="Varsha").length} txns</div>
      <div class="sp-bar"><div class="sp-fill" style="width:${total>0?Math.round(varshaTotal/total*100):0}%;background:#7c3aed;"></div></div>
    </div>
  </div>
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">📊 Category Breakdown</div>
  <div class="cat-g">
    <div style="flex-shrink:0;">${donutChart(donutSlices,155)}<div style="text-align:center;font-size:0.58rem;color:#bbb;margin-top:3px;">by category</div></div>
    <div style="flex:1;">
      ${catList.map(c=>`
      <div class="c-row">
        <div class="c-dot" style="background:${CAT_COLORS[c.name]||"#888"};"></div>
        <span style="font-size:0.82rem;">${CAT_ICONS[c.name]||"💳"}</span>
        <span class="c-nm">${c.name}</span>
        <div style="flex:1;margin:0 5px;"><div class="c-bg"><div class="c-fill" style="width:${total>0?Math.round(c.total/total*100):0}%;background:${CAT_COLORS[c.name]||"#888"};opacity:0.7;"></div></div></div>
        <span class="c-pct">${total>0?Math.round(c.total/total*100):0}%</span>
        <span class="c-amt">${fmt(c.total)}</span>
      </div>`).join("")}
    </div>
  </div>
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">📅 Spending by Day of Week</div>
  ${barChart(dowBars,560,110)}
  <div class="dow-ins">💡 <strong>${biggestDow?.name||""}</strong> is your busiest spending day (${fmt(Math.round(biggestDow?.total||0))}).${smallestDow?.name?` <strong>${smallestDow.name}</strong> has the lowest spend — ideal for strict no-spend commitments.`:""}</div>
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">📆 Date-wise Summary</div>
  <table>
    <thead><tr><th>Date</th><th>Day</th><th>Amount</th><th>Items</th></tr></thead>
    <tbody>
      ${dateList.map(d=>{
        const pw=Math.round((d.total/Math.max(...dateList.map(x=>x.total),1))*60);
        return `<tr>
          <td style="font-weight:700;">${fmtDate(d.date)}</td>
          <td style="color:#aaa;font-size:0.7rem;font-weight:600;">${fmtDay(d.date)}</td>
          <td style="color:#c44d8a;font-weight:800;">${fmt(d.total)}<span class="hbar" style="width:${pw}px;"></span></td>
          <td style="color:#888;">${d.expenses.length}</td>
        </tr>`;
      }).join("")}
      <tr class="tot"><td colspan="2">Total</td><td>${fmt(total)}</td><td>${filtered.length}</td></tr>
    </tbody>
  </table>
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">🏆 Top 5 Biggest Expenses</div>
  ${top5.map((e,i)=>`
  <div class="top-r">
    <div class="rnk ${i===0?"r1":i===1?"r2":i===2?"r3":"rx"}">#${i+1}</div>
    <div style="flex:1"><div style="font-weight:700;font-size:0.85rem;">${e.description}</div>
    <div style="font-size:0.68rem;color:#bbb;">${fmtDate(e.date)} &nbsp;·&nbsp; ${e.person} &nbsp;·&nbsp; ${e.category}</div></div>
    <div style="font-weight:900;color:#c44d8a;font-size:0.95rem;">${fmt(e.amount)}</div>
  </div>`).join("")}
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">⚡ Key Highlights</div>
  <div class="hi-g">
    ${[
      ["📈 Highest Day",highestDay?`${fmtDate(highestDay.date)} — ${fmt(highestDay.total)}`:"—","#fdf0f7","#c44d8a"],
      ["📉 Lowest Day",lowestDay?`${fmtDate(lowestDay.date)} — ${fmt(lowestDay.total)}`:"—","#f0fdf4","#2d7a4f"],
      ["🥇 Top Category",catList[0]?`${catList[0].name} — ${fmt(catList[0].total)}`:"—","#fdf8f0","#d97706"],
      ["💡 Avg per Txn",fmt(Math.round(total/Math.max(filtered.length,1))),"#f8f0fd","#7c3aed"],
    ].map(([l,v,bg,c])=>`
    <div class="hi-c" style="background:${bg};">
      <div style="font-size:0.62rem;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#ccc;margin-bottom:3px;">${l.split(" ").slice(1).join(" ")}</div>
      <div style="font-size:0.75rem;">${l.split(" ")[0]}</div>
      <div style="font-weight:800;font-size:0.88rem;color:${c};margin-top:3px;">${v}</div>
    </div>`).join("")}
  </div>
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">💰 Smart Saving Tips — Based on Your Data</div>
  ${tips.map((t,i)=>`<div class="tip-c"><strong>${i+1}.</strong> ${t}</div>`).join("")}
</div>

<div class="sec" style="padding-top:0;">
  <div class="sec-t">📋 Complete Transaction Log</div>
  ${dateList.map(d=>`
  <div class="dg">
    <div class="dh">
      <span class="dh-l">${fmtDate(d.date)} &nbsp;<span style="color:#ccc;font-weight:600;">${fmtDay(d.date)}</span></span>
      <span class="dh-t">${fmt(d.total)}</span>
    </div>
    ${d.expenses.map(e=>`
    <div class="er">
      <div class="eav" style="background:${e.person==="Vikas"?"#c44d8a":"#7c3aed"};">${e.person?.[0]||"?"}</div>
      <div style="flex:1">
        <div class="ed">${e.description}</div>
        <div class="em">
          <span class="ppill ${e.person==="Vikas"?"pv":"pva"}">${e.person}</span>
          <span class="cpill" style="background:${CAT_COLORS[e.category]||"#888"}18;color:${CAT_COLORS[e.category]||"#888"};">${CAT_ICONS[e.category]||"💳"} ${e.category}</span>
        </div>
      </div>
      <div class="ea">${fmt(e.amount)}</div>
    </div>`).join("")}
  </div>`).join("")}
</div>

<div class="footer">
  <div class="ft">Period: ${rangeLabel} &nbsp;·&nbsp; Total: ${fmt(total)} &nbsp;·&nbsp; ${filtered.length} transactions<br/>Generated ${fmtDate(new Date().toISOString().split("T")[0])} &nbsp;·&nbsp; For personal use only</div>
  <div class="fb">VV HOME — FAMILY DASHBOARD</div>
</div>
</div></body></html>`;
}
