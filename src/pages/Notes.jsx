import { useState, useEffect, useRef, useCallback } from "react";
import { confirmDialog } from "../lib/ui";
import { Icon } from "../components/Icons";

const API_URL     = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR         = { "Content-Type": "application/json" };
const NOTE_COLORS = ["#fdf8fa","#fff8f0","#f0f8ff","#f0fff4","#fdf0ff","#fffdf0"];

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes noteCardIn {
    from { opacity:0; transform:translateY(20px) scale(0.92); }
    60%  { transform:translateY(-3px) scale(1.02); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes noteCardDelete {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-9px) rotate(-0.7deg); }
    30%      { transform:translateX(9px)  rotate(0.7deg); }
    50%      { transform:translateX(-6px); }
    70%      { transform:translateX(6px); }
  }
  @keyframes noteCardDissolve {
    from { opacity:1; transform:scale(1);    max-height:300px; }
    to   { opacity:0; transform:scale(0.88); max-height:0; margin:0; padding:0; overflow:hidden; }
  }
  @keyframes todoItemIn {
    from { opacity:0; transform:translateX(-14px) scale(0.97); }
    to   { opacity:1; transform:translateX(0) scale(1); }
  }
  @keyframes todoCheckBounce {
    0%   { transform:scale(1); }
    25%  { transform:scale(0.72); }
    55%  { transform:scale(1.3); box-shadow:0 0 0 6px rgba(106,154,132,0.2); }
    80%  { transform:scale(0.92); }
    100% { transform:scale(1); }
  }
  @keyframes todoUncheckBounce {
    0%   { transform:scale(1); }
    35%  { transform:scale(1.25); }
    65%  { transform:scale(0.88); }
    100% { transform:scale(1); }
  }
  @keyframes todoShake {
    0%,100% { transform:translateX(0); }
    15%      { transform:translateX(-7px); }
    35%      { transform:translateX(7px); }
    55%      { transform:translateX(-4px); }
    75%      { transform:translateX(4px); }
  }
  @keyframes todoDissolve {
    from { opacity:1; max-height:55px; }
    to   { opacity:0; max-height:0; padding:0; margin:0; overflow:hidden; transform:translateX(8px); }
  }
  @keyframes newTodoSpringIn {
    from { opacity:0; transform:translateY(12px) scale(0.94); }
    60%  { transform:translateY(-2px) scale(1.02); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes tabContentIn {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes colorDotSelect {
    0%   { transform:scale(1); }
    40%  { transform:scale(1.4); }
    70%  { transform:scale(0.88); }
    100% { transform:scale(1.1); }
  }
  @keyframes modalSheetUp {
    from { opacity:0; transform:translateY(52px) scale(0.97); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes formFieldIn {
    from { opacity:0; transform:translateY(12px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes noteShimmer {
    from { left:-80%; }
    to   { left:160%; }
  }
`;

function injectStyles() {
  if (!document.getElementById("notes-anim-styles")) {
    const s = document.createElement("style");
    s.id = "notes-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── 3D tilt note card ── */
function NoteCard({ note, onEdit, onDelete, animDelay, isDeleting }) {
  const ref    = useRef(null);
  const animRef = useRef(null);
  const tilt   = useRef({ x:0, y:0 });
  const [hovered, setHovered]   = useState(false);
  const [delAnim, setDelAnim]   = useState(false);

  const handleMouseMove = useCallback((e) => {
    const el  = ref.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width  - 0.5;
    const y = (e.clientY - rect.top)  / rect.height - 0.5;
    const tx = -y * 10, ty = x * 12;
    cancelAnimationFrame(animRef.current);
    const go = () => {
      tilt.current.x += (tx - tilt.current.x) * 0.14;
      tilt.current.y += (ty - tilt.current.y) * 0.14;
      if (el) el.style.transform = `perspective(800px) rotateX(${tilt.current.x}deg) rotateY(${tilt.current.y}deg) translateZ(4px) scale(1.02)`;
      if (Math.abs(tx-tilt.current.x)>0.05 || Math.abs(ty-tilt.current.y)>0.05) animRef.current=requestAnimationFrame(go);
    };
    animRef.current = requestAnimationFrame(go);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHovered(false);
    cancelAnimationFrame(animRef.current);
    const el = ref.current; if (!el) return;
    const spring = () => {
      tilt.current.x *= 0.8; tilt.current.y *= 0.8;
      if (el) el.style.transform = `perspective(800px) rotateX(${tilt.current.x}deg) rotateY(${tilt.current.y}deg) scale(1)`;
      if (Math.abs(tilt.current.x)>0.05 || Math.abs(tilt.current.y)>0.05) animRef.current=requestAnimationFrame(spring);
    };
    animRef.current = requestAnimationFrame(spring);
  }, []);

  useEffect(()=>()=>cancelAnimationFrame(animRef.current),[]);

  const handleDelete = (e) => {
    e.stopPropagation();
    setDelAnim(true);
    setTimeout(()=>onDelete(note.id), 570);
  };

  const fmtDate=(ts)=>{ if(!ts)return""; try{return new Date(ts).toLocaleDateString("en-IN",{day:"numeric",month:"short"});}catch{return"";} };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={()=>setHovered(true)}
      onMouseLeave={handleMouseLeave}
      onClick={()=>onEdit(note)}
      style={{
        background: note.color||NOTE_COLORS[0],
        borderRadius:16, padding:"1rem",
        border:`1px solid rgba(0,0,0,${hovered?0.1:0.06})`,
        boxShadow: hovered
          ? "0 12px 36px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.08)"
          : "0 2px 12px rgba(0,0,0,0.06)",
        cursor:"pointer", position:"relative", minHeight:100,
        transformStyle:"preserve-3d", willChange:"transform",
        animation: delAnim
          ? "noteCardDelete 0.3s ease, noteCardDissolve 0.35s ease 0.28s forwards"
          : `noteCardIn 0.55s cubic-bezier(0.34,1.56,0.64,1) ${animDelay} both`,
        overflow:"hidden",
        transition:"box-shadow 0.25s ease, border-color 0.2s ease",
      }}
    >
      {/* Shimmer on hover */}
      {hovered && (
        <div style={{
          position:"absolute", top:0, bottom:0, width:"50%",
          background:"linear-gradient(105deg,transparent 35%,rgba(255,255,255,0.55) 50%,transparent 65%)",
          pointerEvents:"none", zIndex:1,
          animation:"noteShimmer 0.7s ease forwards",
        }}/>
      )}

      {note.title && (
        <div style={{ fontFamily:"'Fraunces Variable',serif", fontSize:"0.95rem", fontWeight:600, marginBottom:"0.4rem", position:"relative", zIndex:2 }}>
          {note.title}
        </div>
      )}
      <div style={{ fontSize:"0.82rem", color:"var(--text-soft)", lineHeight:1.5, whiteSpace:"pre-wrap", wordBreak:"break-word", position:"relative", zIndex:2 }}>
        {(note.body||"").length>120 ? note.body.slice(0,120)+"…" : note.body}
      </div>
      <div className="flex justify-between items-center" style={{ marginTop:"0.75rem", position:"relative", zIndex:2 }}>
        <span style={{ fontSize:"0.68rem", color:"var(--text-muted)" }}>{fmtDate(note.updatedAt||note.createdAt)}</span>
        <button
          className="btn btn-icon btn-ghost btn-sm"
          onClick={handleDelete}
          style={{
            opacity: hovered ? 0.7 : 0.35,
            transition:"opacity 0.2s ease, transform 0.15s cubic-bezier(0.34,1.56,0.64,1)",
          }}
          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.15) rotate(-5deg)"}
          onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}
        >
          <Icon.Trash size={13}/>
        </button>
      </div>
    </div>
  );
}

/* ── Todo item ── */
function TodoItem({ todo, onToggle, onDelete, animDelay, isNew }) {
  const [checking, setChecking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleToggle = () => {
    setChecking(true);
    setTimeout(()=>setChecking(false), 450);
    onToggle(todo.id);
  };

  const handleDelete = () => {
    setDeleting(true);
    setTimeout(()=>onDelete(todo.id), 560);
  };

  return (
    <div
      className="flex items-center gap-sm"
      style={{
        padding:"0.65rem 0.25rem",
        overflow:"hidden",
        animation: deleting
          ? "todoShake 0.3s ease, todoDissolve 0.32s ease 0.28s forwards"
          : isNew
            ? "newTodoSpringIn 0.45s cubic-bezier(0.34,1.56,0.64,1) both"
            : `todoItemIn 0.38s cubic-bezier(0.0,0.0,0.2,1) ${animDelay} both`,
      }}
    >
      <button
        onClick={handleToggle}
        style={{
          width:22, height:22, borderRadius:"50%", flexShrink:0,
          border: todo.done ? "none" : "2px solid var(--blush-300)",
          background: todo.done ? "var(--sage)" : "white",
          cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center",
          color:"white",
          transition:"background 0.2s ease, border-color 0.2s ease",
          animation: checking
            ? todo.done
              ? "todoUncheckBounce 0.4s cubic-bezier(0.34,1.56,0.64,1)"
              : "todoCheckBounce 0.42s cubic-bezier(0.34,1.56,0.64,1)"
            : "none",
        }}
      >
        {todo.done && <Icon.Check size={12}/>}
      </button>

      <span style={{
        flex:1, fontSize:"0.92rem",
        color: todo.done ? "var(--text-soft)" : "var(--text-dark)",
        textDecoration: todo.done ? "line-through" : "none",
        transition:"color 0.25s ease",
      }}>
        {todo.text}
      </span>

      <button
        className="btn btn-icon btn-ghost btn-sm"
        onClick={handleDelete}
        disabled={deleting}
        style={{
          opacity:0.35,
          transition:"opacity 0.15s ease, transform 0.15s cubic-bezier(0.34,1.56,0.64,1)",
        }}
        onMouseEnter={e=>{e.currentTarget.style.opacity="0.7";e.currentTarget.style.transform="scale(1.15)";}}
        onMouseLeave={e=>{e.currentTarget.style.opacity="0.35";e.currentTarget.style.transform="scale(1)";}}
      >
        <Icon.Trash size={13}/>
      </button>
    </div>
  );
}

export default function Notes() {
  const [tab, setTab]         = useState("notes");
  const [notes, setNotes]     = useState([]);
  const [todos, setTodos]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [noteModal, setNoteModal] = useState(false);
  const [editNote, setEditNote]   = useState(null);
  const [noteForm, setNoteForm]   = useState({ title:"", body:"", color:NOTE_COLORS[0] });
  const [newTodo, setNewTodo] = useState("");
  const [toast, setToast]     = useState(null);
  const [mounted, setMounted] = useState(false);
  const [newItemId, setNewItemId]   = useState(null);
  const [selectedColorAnim, setSelectedColorAnim] = useState(null);

  useEffect(()=>{ injectStyles(); setMounted(true); },[]);

  const showToast=(msg)=>{ setToast(msg); setTimeout(()=>setToast(null),2500); };

  useEffect(()=>{
    Promise.all([
      fetch(`${API_URL}/notes`,{headers:HDR}).then(r=>r.ok?r.json():[]),
      fetch(`${API_URL}/notes/todos`,{headers:HDR}).then(r=>r.ok?r.json():[]),
    ]).then(([n,t])=>{ if(Array.isArray(n)) setNotes(n); if(Array.isArray(t)) setTodos(t); })
    .catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  // Notes CRUD
  const openAddNote=()=>{ setNoteForm({title:"",body:"",color:NOTE_COLORS[0]}); setEditNote(null); setNoteModal(true); };
  const openEditNote=(note)=>{ setNoteForm({title:note.title||"",body:note.body||"",color:note.color||NOTE_COLORS[0]}); setEditNote(note.id); setNoteModal(true); };

  const saveNote=async()=>{
    if(!noteForm.body?.trim()&&!noteForm.title?.trim()) return;
    try {
      if(editNote){
        const res=await fetch(`${API_URL}/notes/${editNote}`,{method:"PUT",headers:HDR,body:JSON.stringify(noteForm)});
        const saved=await res.json();
        setNotes(prev=>prev.map(n=>n.id===editNote?saved:n));
      } else {
        const res=await fetch(`${API_URL}/notes`,{method:"POST",headers:HDR,body:JSON.stringify(noteForm)});
        const saved=await res.json();
        setNotes(prev=>[saved,...prev]);
      }
    } catch {}
    setNoteModal(false);
    showToast(editNote?"Updated!":"Note saved! 📝");
  };

  const deleteNote=async(id)=>{
    if (!(await confirmDialog({ title:"Delete this note?", message:"This can't be undone.", confirmLabel:"Delete", danger:true }))) return;
    try{ await fetch(`${API_URL}/notes/${id}`,{method:"DELETE",headers:HDR}); }catch{}
    setTimeout(()=>setNotes(prev=>prev.filter(n=>n.id!==id)),600);
    showToast("Deleted");
  };

  // Todos CRUD
  const addTodo=async()=>{
    if(!newTodo.trim()) return;
    let saved=null;
    try{
      const res=await fetch(`${API_URL}/notes/todos`,{method:"POST",headers:HDR,body:JSON.stringify({text:newTodo.trim()})});
      saved=await res.json();
    }catch{ saved={id:Date.now(),text:newTodo.trim(),done:false}; }
    setTodos(prev=>[...prev,saved]);
    setNewItemId(saved.id);
    setTimeout(()=>setNewItemId(null),700);
    setNewTodo("");
  };

  const toggleTodo=async(id)=>{
    try{ await fetch(`${API_URL}/notes/todos/${id}/toggle`,{method:"PATCH",headers:HDR}); }catch{}
    setTodos(prev=>prev.map(t=>t.id===id?{...t,done:!t.done}:t));
  };

  const deleteTodo=async(id)=>{
    try{ await fetch(`${API_URL}/notes/todos/${id}`,{method:"DELETE",headers:HDR}); }catch{}
    setTimeout(()=>setTodos(prev=>prev.filter(t=>t.id!==id)),570);
  };

  const clearDone=async()=>{
    if (!(await confirmDialog({ title:"Clear all completed tasks?", confirmLabel:"Delete", danger:true }))) return;
    try{ await fetch(`${API_URL}/notes/todos/done`,{method:"DELETE",headers:HDR}); }catch{}
    setTodos(prev=>prev.filter(t=>!t.done));
    showToast("Cleared done items ✨");
  };

  const selectColor=(c)=>{
    setSelectedColorAnim(c);
    setTimeout(()=>setSelectedColorAnim(null),400);
    setNoteForm(p=>({...p,color:c}));
  };

  const pending = todos.filter(t=>!t.done);
  const done    = todos.filter(t=>t.done);

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header flex justify-between items-center" style={{flexWrap:"wrap",gap:"0.75rem"}}>
        <div style={{animation:"headerReveal 0.5s cubic-bezier(0.0,0.0,0.2,1) both"}}>
          <h1 className="page-title">
            <Icon.FileText size={26} style={{verticalAlign:"middle",marginRight:8,color:"var(--blush-400)"}}/>
            <em style={{fontStyle:"italic",color:"var(--blush-500)"}}>Notes & Tasks</em>
          </h1>
          <p className="page-subtitle">Ideas, reminders, to-dos</p>
        </div>
        {tab==="notes" && (
          <button
            className="btn btn-primary btn-sm"
            onClick={openAddNote}
            style={{animation:mounted?"dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.2s both":"none"}}
          >
            <Icon.Plus size={14}/> Note
          </button>
        )}
      </div>

      {/* ── Tab chips ── */}
      <div className="flex gap-sm" style={{marginBottom:"1.25rem"}}>
        {[
          {key:"notes", label:`Notes${notes.length>0?` (${notes.length})`:""}`},
          {key:"todos", label:`To-Do${pending.length>0?` (${pending.length})`:""}`},
        ].map(({key,label},i)=>(
          <button
            key={key}
            className={`chip ${tab===key?"selected":""}`}
            onClick={()=>setTab(key)}
            style={{
              fontSize:"0.9rem", padding:"0.5rem 1.25rem",
              animation:mounted?`chipStaggerIn 0.35s cubic-bezier(0.34,1.56,0.64,1) ${i*0.06}s both`:"none",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card" style={{textAlign:"center",padding:"3rem"}}>
          <div className="login-spinner" style={{margin:"0 auto",borderTopColor:"var(--blush-400)"}}/>
        </div>
      ) : tab==="notes" ? (
        /* ── NOTES TAB ── */
        <div key="notes" style={{animation:"tabContentIn 0.35s ease both"}}>
          {notes.length===0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon anim-float"><Icon.FileText/></div>
                <div className="empty-state-text">No notes yet</div>
                <div className="empty-state-sub">Tap + to write your first note</div>
              </div>
            </div>
          ) : (
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.75rem"}}>
              {notes.map((note,idx)=>(
                <NoteCard
                  key={note.id}
                  note={note}
                  onEdit={openEditNote}
                  onDelete={deleteNote}
                  animDelay={`${0.05+idx*0.07}s`}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── TODOS TAB ── */
        <div key="todos" style={{animation:"tabContentIn 0.35s ease both"}}>
          {/* Add input */}
          <div
            className="card"
            style={{
              padding:"0.75rem 1rem", marginBottom:"1.25rem",
              display:"flex", alignItems:"center", gap:"0.75rem",
              animation:mounted?"noteCardIn 0.45s cubic-bezier(0.34,1.56,0.64,1) 0.08s both":"none",
            }}
          >
            <input
              className="form-input"
              style={{border:"none",padding:0,background:"transparent",fontSize:"16px",flex:1,outline:"none"}}
              placeholder="Add a task..."
              value={newTodo}
              onChange={e=>setNewTodo(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&addTodo()}
            />
            <button className="btn btn-primary btn-sm" onClick={addTodo} style={{flexShrink:0}}>
              <Icon.Plus size={14}/>
            </button>
          </div>

          {todos.length===0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-icon anim-float"><Icon.CheckCircle/></div>
                <div className="empty-state-text">No tasks yet</div>
                <div className="empty-state-sub">Type above and hit Enter</div>
              </div>
            </div>
          ) : (
            <>
              {pending.length>0 && (
                <div
                  className="card"
                  style={{
                    marginBottom:"1rem",
                    animation:mounted?"noteCardIn 0.45s ease 0.15s both":"none",
                  }}
                >
                  <div className="card-title"><Icon.Clock/> Pending ({pending.length})</div>
                  {pending.map((todo,idx)=>(
                    <TodoItem
                      key={todo.id}
                      todo={todo}
                      onToggle={toggleTodo}
                      onDelete={deleteTodo}
                      animDelay={`${idx*0.05}s`}
                      isNew={todo.id===newItemId}
                    />
                  ))}
                </div>
              )}

              {done.length>0 && (
                <div
                  className="card"
                  style={{animation:mounted?"noteCardIn 0.45s ease 0.22s both":"none"}}
                >
                  <div className="flex justify-between items-center" style={{marginBottom:"0.75rem"}}>
                    <div className="card-title" style={{color:"var(--text-soft)",margin:0}}><Icon.CheckCircle/> Done ({done.length})</div>
                    <button className="btn btn-ghost btn-sm" onClick={clearDone} style={{fontSize:"0.75rem"}}>Clear all</button>
                  </div>
                  <div style={{opacity:0.65}}>
                    {done.map((todo,idx)=>(
                      <TodoItem
                        key={todo.id}
                        todo={todo}
                        onToggle={toggleTodo}
                        onDelete={deleteTodo}
                        animDelay={`${idx*0.04}s`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Note Modal ── */}
      {noteModal && (
        <div className="modal-overlay" style={{animation:"overlayIn 0.2s ease both"}} onClick={()=>setNoteModal(false)}>
          <div className="modal" style={{animation:"modalSheetUp 0.42s cubic-bezier(0.34,1.56,0.64,1) both"}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editNote?"Edit Note":"New Note"}</div>
              <button className="modal-close" onClick={()=>setNoteModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                <div className="form-group" key="title">
                  <label className="form-label">Title (optional)</label>
                  <input className="form-input" value={noteForm.title} onChange={e=>setNoteForm(p=>({...p,title:e.target.value}))} placeholder="Note title..." autoFocus/>
                </div>,
                <div className="form-group" key="body">
                  <label className="form-label">Note</label>
                  <textarea className="form-input" value={noteForm.body} onChange={e=>setNoteForm(p=>({...p,body:e.target.value}))} placeholder="Write something..." rows={5} style={{resize:"vertical",minHeight:120}}/>
                </div>,
                <div className="form-group" key="color">
                  <label className="form-label">Color</label>
                  <div className="flex gap-sm">
                    {NOTE_COLORS.map(c=>(
                      <button key={c} onClick={()=>selectColor(c)} style={{
                        width:28, height:28, borderRadius:"50%",
                        background:c, cursor:"pointer",
                        border:noteForm.color===c?"2.5px solid var(--blush-500)":"2px solid var(--warm-200)",
                        transition:"all 0.18s cubic-bezier(0.34,1.56,0.64,1)",
                        transform:noteForm.color===c?"scale(1.2)":"scale(1)",
                        animation:selectedColorAnim===c?"colorDotSelect 0.4s cubic-bezier(0.34,1.56,0.64,1)":"none",
                      }}/>
                    ))}
                  </div>
                </div>,
                <div className="flex gap-sm" key="btns" style={{justifyContent:"flex-end",marginTop:"0.5rem"}}>
                  <button className="btn btn-ghost" onClick={()=>setNoteModal(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveNote}>{editNote?"Update":"Save"}</button>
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
          <div className="toast success"><Icon.CheckCircle size={16}/> {toast}</div>
        </div>
      )}
    </div>
  );
}