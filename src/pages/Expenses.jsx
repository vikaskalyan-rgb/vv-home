import { useState, useEffect, useMemo } from "react";
import { generateExpensePDF } from "../utils/expensePDF";
import { Icon } from "../components/Icons";

const API_URL    = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt        = (n) => `₹${Number(n||0).toLocaleString("en-IN")}`;
const CATEGORIES = ["Food","Grocery","Transport","Shopping","Medical","Entertainment","Utilities","Education","Other"];
const DAYS       = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const HDR        = { "Content-Type": "application/json" };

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
  const [modal, setModal]       = useState(false);
  const [incomeModal, setIncomeModal] = useState(false);
  const [form, setForm]         = useState({person:"Vikas",category:"Food",description:"",amount:"",date:today()});
  const [incomeForm, setIncomeForm] = useState({person:"Vikas",source:"",amount:"",date:today()});
  const [toast, setToast]       = useState(null);
  const [generating, setGenerating] = useState(false);

  const showToast = (msg,type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API_URL}/expenses`,{headers:HDR}),
      fetch(`${API_URL}/expenses/summary`,{headers:HDR}),
    ]).then(async ([eR,sR]) => {
      if (eR.ok) { const d=await eR.json(); if(Array.isArray(d)) setExpenses(d); }
      if (sR.ok) { const d=await sR.json(); if(d) setSummary(d); }
    }).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return (Array.isArray(expenses)?expenses:[]).filter(e => {
      const ed = e.date?.split("T")[0]||"";
      if (person!=="all" && e.person!==person) return false;
      if (category!=="all" && e.category!==category) return false;
      if (dateFrom && ed<dateFrom) return false;
      if (dateTo && ed>dateTo) return false;
      return true;
    });
  }, [expenses,person,category,dateFrom,dateTo]);

  const grouped     = useMemo(()=>groupByDate(filtered),[filtered]);
  const totalAmt    = filtered.reduce((s,e)=>s+Number(e.amount||0),0);
  const vikasAmt    = filtered.filter(e=>e.person==="Vikas").reduce((s,e)=>s+Number(e.amount),0);
  const varshaAmt   = filtered.filter(e=>e.person==="Varsha").reduce((s,e)=>s+Number(e.amount),0);

  const setPreset = (p) => {
    const d=new Date();
    if (p==="today") { setDateFrom(today()); setDateTo(today()); }
    else if (p==="week") { const s=new Date(d); s.setDate(d.getDate()-d.getDay()); setDateFrom(s.toISOString().split("T")[0]); setDateTo(today()); }
    else if (p==="month") { setDateFrom(thisMonthStart()); setDateTo(today()); }
    else if (p==="last30") { const s=new Date(d); s.setDate(d.getDate()-30); setDateFrom(s.toISOString().split("T")[0]); setDateTo(today()); }
    else { setDateFrom(""); setDateTo(""); }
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
  };

  const handleDelete = async (id) => {
    try { await fetch(`${API_URL}/expenses/${id}`,{method:"DELETE",headers:HDR}); } catch {}
    setExpenses(prev=>prev.filter(e=>e.id!==id));
    showToast("Removed");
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

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div>
          <h1 className="page-title">💸 <span style={{fontStyle:"italic",color:"var(--blush-500)"}}>Expenses</span></h1>
          <p className="page-subtitle">Track every rupee, together.</p>
        </div>
        <div className="flex gap-sm">
          <button className="btn btn-secondary btn-sm" onClick={()=>setIncomeModal(true)}><Icon.IndianRupee size={14}/> Income</button>
          <button className="btn btn-ghost btn-sm" onClick={downloadPDF} disabled={generating} style={{background:"#1a0a2e",color:"white",border:"none"}}>📄 {generating?"...":"Report"}</button>
          <button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><Icon.Plus size={14}/> Add</button>
        </div>
      </div>

      <div className="stats-grid">
        {[["Today",summary.today,Icon.Clock],["This Week",summary.thisWeek,Icon.Calendar],["This Month",summary.thisMonth,Icon.Receipt],["This Year",summary.thisYear,Icon.TrendingUp]].map(([l,v,Ic])=>(
          <div className="stat-card pink" key={l}>
            <div className="stat-card-icon"><Ic/></div>
            <div className="stat-label">{l}</div>
            <div className="stat-value" style={{fontSize:"1.3rem"}}>{fmt(v)}</div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="card" style={{marginBottom:"1.25rem",padding:"1rem 1.25rem"}}>
        <div className="flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem",marginBottom:"0.75rem"}}>
          <div className="flex gap-sm">
            {["all","Vikas","Varsha"].map(p=>(
              <button key={p} className={`chip ${person===p?"selected":""}`} onClick={()=>setPerson(p)}>{p==="all"?"All":p}</button>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={()=>setShowFilters(f=>!f)}>
            <Icon.Settings size={14}/> Filters
          </button>
        </div>
        <div className="flex gap-sm" style={{flexWrap:"wrap"}}>
          {[["today","Today"],["week","This Week"],["month","This Month"],["last30","Last 30d"],["all","All"]].map(([k,l])=>(
            <button key={k} className="chip" style={{fontSize:"0.75rem",padding:"0.3rem 0.7rem",background:(k==="month"&&dateFrom===thisMonthStart()&&dateTo===today())||(k==="today"&&dateFrom===today()&&dateTo===today())||(k==="all"&&!dateFrom&&!dateTo)?"var(--blush-100)":"var(--warm-50)",border:"1px solid var(--warm-200)",borderRadius:8,cursor:"pointer",fontFamily:"'Nunito',sans-serif",fontWeight:500,color:"var(--text-soft)"}} onClick={()=>setPreset(k)}>{l}</button>
          ))}
        </div>
        {showFilters && (
          <div style={{borderTop:"1px solid var(--warm-100)",paddingTop:"0.75rem",marginTop:"0.75rem",display:"flex",flexDirection:"column",gap:"0.75rem"}}>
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
            <div>
              <label className="form-label">Category</label>
              <div className="chip-group">
                <button className={`chip ${category==="all"?"selected":""}`} onClick={()=>setCategory("all")}>All</button>
                {CATEGORIES.map(c=>(<button key={c} className={`chip ${category===c?"selected":""}`} onClick={()=>setCategory(c)}>{c}</button>))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Totals */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.75rem",marginBottom:"1rem"}}>
        {[["Total",totalAmt,"var(--blush-500)"],["Vikas",vikasAmt,"var(--blush-400)"],["Varsha",varshaAmt,"var(--mauve-deep)"]].map(([l,v,c])=>(
          <div key={l} style={{background:"var(--warm-50)",borderRadius:14,padding:"0.9rem",textAlign:"center"}}>
            <div className="text-sm text-soft" style={{marginBottom:"0.25rem"}}>{l}</div>
            <div style={{fontFamily:"'Bodoni Moda',serif",fontSize:"1.1rem",color:c}}>{fmt(v)}</div>
          </div>
        ))}
      </div>

      <div className="text-sm text-soft mb-sm" style={{marginBottom:"0.75rem"}}>{filtered.length} expense{filtered.length!==1?"s":""}{dateFrom&&` · ${fmtShort(dateFrom)}`}{dateFrom&&dateTo&&dateTo!==dateFrom&&` – ${fmtShort(dateTo)}`}</div>

      {/* Grouped list */}
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}>
          <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
        </div>
      ) : grouped.length===0 ? (
        <div className="card"><div className="empty-state"><div className="empty-state-icon"><Icon.Receipt/></div><div className="empty-state-text">No expenses found</div></div></div>
      ) : grouped.map(([dateKey,dayExp])=>{
        const dayTotal=dayExp.reduce((s,e)=>s+Number(e.amount||0),0);
        return (
          <div key={dateKey} style={{marginBottom:"1rem"}}>
            <div className="flex justify-between items-center" style={{padding:"0.4rem 0.25rem 0.5rem"}}>
              <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:"0.85rem",color:"var(--text-soft)"}}>{fmtFull(dateKey)}</span>
              <span style={{fontFamily:"'Bodoni Moda',serif",fontSize:"0.95rem",color:"var(--blush-500)"}}>{fmt(dayTotal)}</span>
            </div>
            <div className="card" style={{padding:0,overflow:"hidden"}}>
              {dayExp.map((e,idx)=>(
                <div key={e.id} className="flex items-center gap-sm" style={{padding:"0.85rem 1rem",borderBottom:idx<dayExp.length-1?"1px solid var(--warm-100)":"none"}}>
                  <div style={{width:36,height:36,borderRadius:"50%",flexShrink:0,background:e.person==="Vikas"?"var(--blush-50)":"rgba(196,181,212,0.2)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Bodoni Moda',serif",fontSize:"0.9rem",fontWeight:600,color:e.person==="Vikas"?"var(--blush-500)":"var(--mauve-deep)"}}>
                    {e.person?.[0]}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div className="fw-600 text-sm">{e.description}</div>
                    <div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap"}}>
                      <span className={`badge ${e.person==="Vikas"?"badge-pink":"badge-mauve"}`} style={{fontSize:"0.68rem"}}>{e.person}</span>
                      <span className="badge badge-gray" style={{fontSize:"0.68rem"}}>{e.category}</span>
                    </div>
                  </div>
                  <div className="fw-600" style={{color:"var(--blush-500)",fontFamily:"'Bodoni Moda',serif",fontSize:"1rem",marginRight:"0.5rem"}}>{fmt(e.amount)}</div>
                  <button className="btn btn-icon btn-danger btn-sm" onClick={()=>handleDelete(e.id)}><Icon.Trash size={14}/></button>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Add Expense Modal */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Add Expense</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="form-row">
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
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="What was this for?" autoFocus/>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={form.amount} onChange={e=>setForm(p=>({...p,amount:e.target.value}))} placeholder="0"/>
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/>
              </div>
            </div>
            <div className="flex gap-sm" style={{justifyContent:"flex-end",marginTop:"0.5rem"}}>
              <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add Expense</button>
            </div>
          </div>
        </div>
      )}

      {/* Income Modal */}
      {incomeModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Log Income</div>
              <button className="modal-close" onClick={()=>setIncomeModal(false)}>✕</button>
            </div>
            <div className="form-row">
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
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={incomeForm.amount} onChange={e=>setIncomeForm(p=>({...p,amount:e.target.value}))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input type="date" className="form-input" value={incomeForm.date} onChange={e=>setIncomeForm(p=>({...p,date:e.target.value}))}/>
              </div>
            </div>
            <div className="flex gap-sm" style={{justifyContent:"flex-end",marginTop:"0.5rem"}}>
              <button className="btn btn-ghost" onClick={()=>setIncomeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddIncome}>Log Income</button>
            </div>
          </div>
        </div>
      )}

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