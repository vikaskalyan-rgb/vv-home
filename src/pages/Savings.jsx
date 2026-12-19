import { useState, useEffect, useRef } from "react";
import { confirmDialog } from "../lib/ui";
import { Icon } from "../components/Icons";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const fmt = (n) => `₹${Number(n||0).toLocaleString("en-IN")}`;
const ICONS = ["🏖️","🏠","🚗","💍","📱","👶","✈️","🎓","💻","🏥","🎁","💰"];

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes savingsCardIn {
    from { opacity:0; transform:translateY(20px) scale(0.92); }
    60%  { transform:translateY(-3px) scale(1.02); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes savingsCardDelete {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-9px) rotate(-0.6deg); }
    30%      { transform:translateX(9px)  rotate(0.6deg); }
    50%      { transform:translateX(-6px); }
    70%      { transform:translateX(6px); }
  }
  @keyframes savingsCardDissolve {
    from { opacity:1; transform:scale(1); max-height:300px; }
    to   { opacity:0; transform:scale(0.88); max-height:0; margin:0; padding:0; overflow:hidden; }
  }
  @keyframes statIn {
    from { opacity:0; transform:translateY(16px) scale(0.93); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes progressFillIn {
    from { width:0%; }
  }
  @keyframes progressBounce {
    0%   { width:var(--from-w); }
    70%  { width:calc(var(--to-w) + 3%); }
    85%  { width:calc(var(--to-w) - 1%); }
    100% { width:var(--to-w); }
  }
  @keyframes celebrationBurst {
    0%   { transform:scale(1); }
    20%  { transform:scale(1.15); box-shadow:0 0 0 0 rgba(106,154,132,0.6); }
    50%  { transform:scale(1.05); box-shadow:0 0 0 12px rgba(106,154,132,0.15); }
    80%  { transform:scale(1.02); box-shadow:0 0 0 18px rgba(106,154,132,0.05); }
    100% { transform:scale(1); box-shadow:0 0 0 24px rgba(106,154,132,0); }
  }
  @keyframes moneyAdd {
    0%   { transform:scale(1); }
    25%  { transform:scale(1.06); }
    50%  { transform:scale(0.97); }
    75%  { transform:scale(1.02); }
    100% { transform:scale(1); }
  }
  @keyframes iconPickPop {
    0%   { transform:scale(1); }
    40%  { transform:scale(1.4) rotate(8deg); }
    70%  { transform:scale(0.9) rotate(-3deg); }
    100% { transform:scale(1.1); }
  }
  @keyframes addCardPulse {
    0%,100% { border-color:var(--warm-200); }
    50%      { border-color:var(--blush-300); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes confettiFloat {
    0%   { opacity:1; transform:translateY(0) rotate(0deg) scale(1); }
    100% { opacity:0; transform:translateY(-40px) rotate(360deg) scale(0.5); }
  }
`;

function injectStyles() {
  if (!document.getElementById("savings-anim-styles")) {
    const s = document.createElement("style");
    s.id = "savings-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Count-up ── */
function CountUp({ target, prefix="₹", duration=900, triggerKey=0 }) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(()=>{
    cancelAnimationFrame(raf.current);
    const to=Number(target)||0;
    const start=performance.now();
    const tick=(now)=>{
      const p=Math.min((now-start)/duration,1);
      setVal(Math.round(to*(1-Math.pow(1-p,3))));
      if(p<1) raf.current=requestAnimationFrame(tick);
    };
    raf.current=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf.current);
  },[target,triggerKey]);
  if(prefix==="₹") return <span>{`₹${val.toLocaleString("en-IN")}`}</span>;
  return <span>{val}</span>;
}

/* ── Animated progress bar ── */
function SavingsBar({ pct, color, mounted, animate=false }) {
  const [width, setWidth] = useState(0);
  const prevPct = useRef(0);
  const barRef = useRef(null);

  useEffect(()=>{
    if(!mounted) return;
    if(animate && barRef.current){
      // Bounce animation for new contribution
      barRef.current.style.setProperty("--from-w", `${prevPct.current}%`);
      barRef.current.style.setProperty("--to-w", `${pct}%`);
      barRef.current.style.animation="progressBounce 0.7s cubic-bezier(0.34,1.56,0.64,1) forwards";
      setTimeout(()=>{ if(barRef.current) barRef.current.style.animation=""; },750);
    } else {
      const t=setTimeout(()=>setWidth(pct),80);
      return ()=>clearTimeout(t);
    }
    prevPct.current=pct;
  },[pct,mounted,animate]);

  return (
    <div className="progress-bar">
      <div
        ref={barRef}
        className={`progress-fill ${color}`}
        style={{
          width:`${width}%`,
          transition:animate?"none":"width 1.2s cubic-bezier(0.77,0,0.175,1)",
          position:"relative",overflow:"hidden",
        }}
      >
        <div style={{position:"absolute",top:0,left:"-60%",bottom:0,width:"50%",background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)",animation:"shimmerSlide 2.5s ease infinite"}}/>
      </div>
    </div>
  );
}

/* ── Confetti burst (on 100% reached) ── */
function ConfettiBurst() {
  const emojis = ["🎉","⭐","💕","✨","🌸","💰"];
  return (
    <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",pointerEvents:"none",zIndex:10}}>
      {emojis.map((e,i)=>(
        <span key={i} style={{
          position:"absolute",
          fontSize:"1.1rem",
          animation:`confettiFloat 0.9s ease ${i*0.08}s forwards`,
          left:`${(i-2.5)*22}px`,
          top:0,
        }}>{e}</span>
      ))}
    </div>
  );
}

/* ── Goal Card ── */
function GoalCard({ goal, onDelete, onAddMoney, animDelay, mounted }) {
  const [deleting, setDeleting]       = useState(false);
  const [celebration, setCelebration] = useState(false);
  const [barAnimate, setBarAnimate]   = useState(false);
  const [prevPct, setPrevPct]         = useState(0);
  const [currentDisplay, setCurrentDisplay] = useState(Number(goal.current));

  const pct = Number(goal.target)>0 ? Math.min(100,Math.round((Number(goal.current)/Number(goal.target))*100)) : 0;
  const remaining = Number(goal.target)-Number(goal.current);
  const fillColor = pct>=100?"sage":"pink";

  const handleDelete=()=>{ setDeleting(true); setTimeout(()=>onDelete(goal.id),580); };

  const handleMoneyAdded=(newCurrent)=>{
    const newPct=Number(goal.target)>0?Math.min(100,Math.round((newCurrent/Number(goal.target))*100)):0;
    setBarAnimate(true);
    setCurrentDisplay(newCurrent);
    setTimeout(()=>setBarAnimate(false),800);
    if(newPct>=100&&prevPct<100){ setCelebration(true); setTimeout(()=>setCelebration(false),1000); }
    setPrevPct(newPct);
  };

  return (
    <div
      className="card"
      style={{
        position:"relative",overflow:"visible",
        animation: deleting
          ? "savingsCardDelete 0.3s ease, savingsCardDissolve 0.35s ease 0.28s forwards"
          : `savingsCardIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${animDelay} both`,
        ...(celebration?{animation:"celebrationBurst 0.9s ease"}:{}),
      }}
    >
      {celebration && <ConfettiBurst/>}

      <div className="flex justify-between items-center" style={{marginBottom:"1rem"}}>
        <div className="flex items-center gap-sm">
          <span style={{
            fontSize:"1.8rem",
            display:"inline-block",
            transition:"transform 0.3s cubic-bezier(0.34,1.56,0.64,1)",
          }}
          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.2) rotate(-5deg)"}
          onMouseLeave={e=>e.currentTarget.style.transform="scale(1) rotate(0deg)"}>
            {goal.icon}
          </span>
          <div>
            <div className="fw-600" style={{fontSize:"1rem"}}>{goal.name}</div>
            <div className="text-sm text-soft">
              {pct>=100?"🎉 Goal reached!":remaining<=0?"Complete!":fmt(remaining)+" to go"}
            </div>
          </div>
        </div>
        <button
          className="btn btn-icon btn-danger btn-sm"
          onClick={handleDelete}
          disabled={deleting}
          style={{transition:"transform 0.15s cubic-bezier(0.34,1.56,0.64,1)"}}
          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.15) rotate(5deg)"}
          onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
        >
          <Icon.Trash size={14}/>
        </button>
      </div>

      <div style={{marginBottom:"0.75rem"}}>
        <div className="flex justify-between mb-sm">
          <span className="text-sm text-soft">Saved</span>
          <span className="text-sm fw-600">{fmt(goal.current)} / {fmt(goal.target)}</span>
        </div>
        <SavingsBar pct={pct} color={fillColor} mounted={mounted} animate={barAnimate}/>
        <div className="text-sm text-soft mt-sm" style={{
          color:pct>=100?"var(--sage-deep)":"var(--text-soft)",
          fontWeight:pct>=100?700:400,
          transition:"color 0.3s ease, font-weight 0.3s ease",
        }}>
          {pct}% complete {pct>=100&&"🌟"}
        </div>
      </div>

      <button
        className="btn btn-secondary full-width btn-sm"
        onClick={()=>onAddMoney(goal,handleMoneyAdded)}
        style={{transition:"all 0.2s cubic-bezier(0.34,1.56,0.64,1)"}}
        onMouseEnter={e=>e.currentTarget.style.transform="translateY(-1px)"}
        onMouseLeave={e=>e.currentTarget.style.transform="translateY(0)"}
        onMouseDown={e=>e.currentTarget.style.transform="scale(0.96)"}
        onMouseUp={e=>e.currentTarget.style.transform="translateY(-1px)"}
      >
        <Icon.Plus size={13}/> Add Money
      </button>
    </div>
  );
}

export default function Savings() {
  const [goals, setGoals]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [addModal, setAddModal] = useState(null); // { goal, callback }
  const [form, setForm]         = useState({name:"",icon:"💰",target:"",current:"0"});
  const [addAmount, setAddAmount] = useState("");
  const [toast, setToast]       = useState(null);
  const [mounted, setMounted]   = useState(false);
  const [triggerKey, setTriggerKey] = useState(0);
  const [iconAnim, setIconAnim] = useState(null);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  useEffect(()=>{
    const anyOpen=!!modal||!!addModal;
    document.body.style.overflow=anyOpen?"hidden":"";
    return ()=>{ document.body.style.overflow=""; };
  },[modal,addModal]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),3000); };

  useEffect(()=>{
    fetch(`${API_URL}/savings`,{headers:{"Content-Type":"application/json"}})
      .then(r=>r.ok?r.json():[])
      .then(data=>{ if(Array.isArray(data)) setGoals(data); setTriggerKey(k=>k+1); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  },[]);

  const safeGoals=Array.isArray(goals)?goals:[];

  const handleAdd=async()=>{
    if(!form.name||!form.target) return;
    const payload={name:form.name,icon:form.icon,target:parseFloat(form.target),current:parseFloat(form.current||0),color:"rose"};
    try{
      const res=await fetch(`${API_URL}/savings`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const saved=res.ok?await res.json():null;
      setGoals(prev=>[...prev,saved||{...payload,id:Date.now()}]);
    }catch{ setGoals(prev=>[...prev,{...payload,id:Date.now()}]); }
    setModal(false);
    setForm({name:"",icon:"💰",target:"",current:"0"});
    setTriggerKey(k=>k+1);
    showToast("Goal created! 🎯");
  };

  const handleContribute=async()=>{
    const amt=parseFloat(addAmount);
    if(!amt||amt<=0||!addModal) return;
    const {goal,callback}=addModal;
    const newCurrent=Math.min(Number(goal.target),Number(goal.current)+amt);
    const updated={...goal,current:newCurrent};
    try{
      await fetch(`${API_URL}/savings/${goal.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(updated)});
    }catch{}
    setGoals(prev=>prev.map(g=>g.id===goal.id?updated:g));
    setTriggerKey(k=>k+1);
    if(callback) callback(newCurrent);
    setAddModal(null);
    setAddAmount("");
    showToast(`Added ${fmt(amt)} to ${goal.name}! 🌱`);
  };

  const handleDelete=async(id)=>{
    if (!(await confirmDialog({ title:"Delete this savings goal?", message:"Its progress history will be lost.", confirmLabel:"Delete", danger:true }))) return;
    try{ await fetch(`${API_URL}/savings/${id}`,{method:"DELETE",headers:{"Content-Type":"application/json"}}); }catch{}
    setTimeout(()=>setGoals(prev=>prev.filter(g=>g.id!==id)),600);
    setTriggerKey(k=>k+1);
    showToast("Goal removed");
  };

  const openAddMoney=(goal,callback)=>{ setAddModal({goal,callback}); setAddAmount(""); };

  const selectIcon=(ic)=>{
    setIconAnim(ic);
    setTimeout(()=>setIconAnim(null),400);
    setForm(p=>({...p,icon:ic}));
  };

  const totalTarget=safeGoals.reduce((s,g)=>s+Number(g.target||0),0);
  const totalSaved =safeGoals.reduce((s,g)=>s+Number(g.current||0),0);
  const overallPct =totalTarget>0?Math.round((totalSaved/totalTarget)*100):0;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div style={{animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
          <h1 className="page-title">
            <Icon.PiggyBank size={28} style={{verticalAlign:"middle",marginRight:8,color:"var(--blush-400)"}}/>
            <em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Savings Goals</em>
          </h1>
          <p className="page-subtitle">Dream together, save together 💕</p>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={()=>setModal(true)}
          style={{animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.2s both":"none"}}
        >
          <Icon.Plus size={14}/> New Goal
        </button>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stats-grid">
        {[
          {cls:"sage",    icon:<Icon.IndianRupee/>, label:"Total Saved",      val:totalSaved,  prefix:"₹", delay:"0.08s"},
          {cls:"lavender",icon:<Icon.Target/>,       label:"Total Target",     val:totalTarget, prefix:"₹", delay:"0.15s"},
          {cls:"pink",    icon:<Icon.TrendingUp/>,   label:"Overall Progress", val:overallPct,  prefix:"",  suffix:"%", delay:"0.22s"},
        ].map(({cls,icon,label,val,prefix,suffix,delay})=>(
          <div key={label} className={`stat-card ${cls}`}
            style={{animation:mounted?`statIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${delay} both`:"none"}}>
            <div className="stat-card-icon">{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value">
              <CountUp target={val} prefix={prefix||""} duration={900} triggerKey={triggerKey}/>
              {suffix}
            </div>
          </div>
        ))}
      </div>

      {/* ── Goals Grid ── */}
      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}>
          <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
          <div className="text-sm mt-md text-soft">Loading goals...</div>
        </div>
      ) : (
        <div className="cards-grid">
          {safeGoals.map((goal,idx)=>(
            <GoalCard
              key={goal.id}
              goal={goal}
              onDelete={handleDelete}
              onAddMoney={openAddMoney}
              animDelay={`${0.08+idx*0.08}s`}
              mounted={mounted}
            />
          ))}

          {/* Add new goal card */}
          <button
            className="card"
            onClick={()=>setModal(true)}
            style={{
              border:"2px dashed var(--warm-200)",
              background:"rgba(255,255,255,0.5)",
              cursor:"pointer",
              display:"flex", alignItems:"center", justifyContent:"center",
              flexDirection:"column", gap:"0.5rem",
              minHeight:180, color:"var(--text-soft)",
              transition:"all 0.25s cubic-bezier(0.34,1.56,0.64,1)",
              animation:mounted?`savingsCardIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${0.08+safeGoals.length*0.08}s both`:"none",
            }}
            onMouseEnter={e=>{ e.currentTarget.style.borderColor="var(--blush-300)"; e.currentTarget.style.background="var(--blush-50)"; e.currentTarget.style.color="var(--blush-500)"; e.currentTarget.style.transform="translateY(-2px)"; }}
            onMouseLeave={e=>{ e.currentTarget.style.borderColor="var(--warm-200)"; e.currentTarget.style.background="rgba(255,255,255,0.5)"; e.currentTarget.style.color="var(--text-soft)"; e.currentTarget.style.transform="translateY(0)"; }}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.97)"}
            onMouseUp={e=>e.currentTarget.style.transform="translateY(-2px)"}
          >
            <Icon.Plus size={28}/>
            <span className="text-sm">New Savings Goal</span>
          </button>
        </div>
      )}

      {/* ── New Goal Modal ── */}
      {modal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">New Savings Goal</div>
              <button className="modal-close" onClick={()=>setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="name">
                  <label className="form-label">Goal Name</label>
                  <input className="form-input" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="e.g. Goa Trip, Emergency Fund" autoFocus/>
                </div>,
                <div className="form-group" key="icon">
                  <label className="form-label">Pick an Icon</label>
                  <div className="chip-group">
                    {ICONS.map(ic=>(
                      <button key={ic}
                        className={`chip ${form.icon===ic?"selected":""}`}
                        style={{
                          fontSize:"1.2rem",
                          transform:form.icon===ic?"scale(1.15)":"scale(1)",
                          animation:iconAnim===ic?"iconPickPop 0.4s cubic-bezier(0.34,1.56,0.64,1)":"none",
                          transition:"transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",
                        }}
                        onClick={()=>selectIcon(ic)}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>,
                <div className="form-row" key="amounts">
                  <div className="form-group">
                    <label className="form-label">Target Amount (₹)</label>
                    <input type="number" className="form-input" value={form.target} onChange={e=>setForm(p=>({...p,target:e.target.value}))} placeholder="50000"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Already Saved (₹)</label>
                    <input type="number" className="form-input" value={form.current} onChange={e=>setForm(p=>({...p,current:e.target.value}))} placeholder="0"/>
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end"}}>
                  <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAdd}>Create Goal</button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.08}s both`}}>{field}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Add Money Modal ── */}
      {addModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setAddModal(null)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <span style={{fontSize:"1.2rem",marginRight:6}}>{addModal.goal.icon}</span>
                Add to {addModal.goal.name}
              </div>
              <button className="modal-close" onClick={()=>setAddModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="text-sm text-soft mb-md" key="info" style={{
                  padding:"0.75rem",background:"var(--warm-50)",borderRadius:10,
                  display:"flex",justifyContent:"space-between",
                }}>
                  <span>Saved: <strong>{fmt(addModal.goal.current)}</strong></span>
                  <span>Target: <strong>{fmt(addModal.goal.target)}</strong></span>
                  <span>Left: <strong style={{color:"var(--blush-500)"}}>{fmt(Number(addModal.goal.target)-Number(addModal.goal.current))}</strong></span>
                </div>,
                <div className="form-group" key="amount">
                  <label className="form-label">Amount to Add (₹)</label>
                  <input type="number" className="form-input" value={addAmount} onChange={e=>setAddAmount(e.target.value)} placeholder="1000" autoFocus onKeyDown={e=>e.key==="Enter"&&handleContribute()}/>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end"}}>
                  <button className="btn btn-ghost" onClick={()=>setAddModal(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleContribute}>
                    <Icon.IndianRupee size={14}/> Add Money
                  </button>
                </div>,
              ].map((field,i)=>(
                <div key={i} style={{animation:`formFieldIn 0.35s ease ${0.07+i*0.08}s both`}}>{field}</div>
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