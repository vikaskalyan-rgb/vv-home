import { useState, useEffect } from "react";
import { Icon } from "../components/Icons";

const API_URL     = import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const HDR         = { "Content-Type": "application/json" };
const NOTE_COLORS = ["#fdf8fa","#fff8f0","#f0f8ff","#f0fff4","#fdf0ff","#fffdf0"];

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

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/notes`, { headers:HDR }).then(r=>r.ok?r.json():[]),
      fetch(`${API_URL}/notes/todos`, { headers:HDR }).then(r=>r.ok?r.json():[]),
    ]).then(([n,t]) => { if(Array.isArray(n)) setNotes(n); if(Array.isArray(t)) setTodos(t); })
    .catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  // Notes CRUD
  const openAddNote = () => { setNoteForm({title:"",body:"",color:NOTE_COLORS[0]}); setEditNote(null); setNoteModal(true); };
  const openEditNote = (note) => { setNoteForm({title:note.title||"",body:note.body||"",color:note.color||NOTE_COLORS[0]}); setEditNote(note.id); setNoteModal(true); };

  const saveNote = async () => {
    if (!noteForm.body?.trim() && !noteForm.title?.trim()) return;
    try {
      if (editNote) {
        const res = await fetch(`${API_URL}/notes/${editNote}`, { method:"PUT", headers:HDR, body:JSON.stringify(noteForm) });
        const saved = await res.json();
        setNotes(prev => prev.map(n => n.id===editNote ? saved : n));
      } else {
        const res = await fetch(`${API_URL}/notes`, { method:"POST", headers:HDR, body:JSON.stringify(noteForm) });
        const saved = await res.json();
        setNotes(prev => [saved, ...prev]);
      }
    } catch {}
    setNoteModal(false);
    showToast(editNote ? "Updated!" : "Note saved!");
  };

  const deleteNote = async (id) => {
    try { await fetch(`${API_URL}/notes/${id}`, { method:"DELETE", headers:HDR }); } catch {}
    setNotes(prev => prev.filter(n => n.id!==id));
    showToast("Deleted");
  };

  // Todos CRUD
  const addTodo = async () => {
    if (!newTodo.trim()) return;
    try {
      const res = await fetch(`${API_URL}/notes/todos`, { method:"POST", headers:HDR, body:JSON.stringify({ text:newTodo.trim() }) });
      const saved = await res.json();
      setTodos(prev => [...prev, saved]);
    } catch { setTodos(prev => [...prev, { id:Date.now(), text:newTodo.trim(), done:false }]); }
    setNewTodo("");
  };

  const toggleTodo = async (id) => {
    try { await fetch(`${API_URL}/notes/todos/${id}/toggle`, { method:"PATCH", headers:HDR }); } catch {}
    setTodos(prev => prev.map(t => t.id===id ? {...t,done:!t.done} : t));
  };

  const deleteTodo = async (id) => {
    try { await fetch(`${API_URL}/notes/todos/${id}`, { method:"DELETE", headers:HDR }); } catch {}
    setTodos(prev => prev.filter(t => t.id!==id));
  };

  const clearDone = async () => {
    try { await fetch(`${API_URL}/notes/todos/clear-done`, { method:"DELETE", headers:HDR }); } catch {}
    setTodos(prev => prev.filter(t => !t.done));
    showToast("Cleared done items");
  };

  const pending = todos.filter(t => !t.done);
  const done    = todos.filter(t => t.done);

  const fmtDate = (ts) => {
    if (!ts) return "";
    try { return new Date(ts).toLocaleDateString("en-IN", { day:"numeric", month:"short" }); } catch { return ""; }
  };

  return (
    <div>
      <div className="page-header flex justify-between items-center" style={{ flexWrap:"wrap", gap:"0.75rem" }}>
        <div>
          <h1 className="page-title">
            <Icon.FileText size={26} style={{ verticalAlign:"middle", marginRight:8, color:"var(--blush-400)" }} />
            <em style={{ fontStyle:"italic", color:"var(--blush-500)" }}>Notes & Tasks</em>
          </h1>
          <p className="page-subtitle">Ideas, reminders, to-dos</p>
        </div>
        {tab==="notes" && <button className="btn btn-primary btn-sm" onClick={openAddNote}><Icon.Plus size={14}/> Note</button>}
      </div>

      <div className="flex gap-sm" style={{ marginBottom:"1.25rem" }}>
        <button className={`chip ${tab==="notes"?"selected":""}`} onClick={()=>setTab("notes")} style={{ fontSize:"0.9rem", padding:"0.5rem 1.25rem" }}>
          Notes {notes.length>0&&`(${notes.length})`}
        </button>
        <button className={`chip ${tab==="todos"?"selected":""}`} onClick={()=>setTab("todos")} style={{ fontSize:"0.9rem", padding:"0.5rem 1.25rem" }}>
          To-Do {pending.length>0&&`(${pending.length})`}
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign:"center", padding:"3rem" }}><div className="login-spinner" style={{ margin:"0 auto", borderTopColor:"var(--blush-400)" }}/></div>
      ) : tab==="notes" ? (
        notes.length===0 ? (
          <div className="card"><div className="empty-state"><div className="empty-state-icon"><Icon.FileText/></div><div className="empty-state-text">No notes yet</div><div className="empty-state-sub">Tap + to write your first note</div></div></div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.75rem" }}>
            {notes.map(note => (
              <div key={note.id} style={{
                background:note.color||NOTE_COLORS[0], borderRadius:16, padding:"1rem",
                border:"1px solid rgba(0,0,0,0.06)", boxShadow:"0 2px 12px rgba(0,0,0,0.06)",
                cursor:"pointer", position:"relative", minHeight:100
              }} onClick={() => openEditNote(note)}>
                {note.title && <div style={{ fontFamily:"'Bodoni Moda',serif", fontSize:"0.95rem", fontWeight:600, marginBottom:"0.4rem" }}>{note.title}</div>}
                <div style={{ fontSize:"0.82rem", color:"var(--text-soft)", lineHeight:1.5, whiteSpace:"pre-wrap", wordBreak:"break-word" }}>
                  {(note.body||"").length>120 ? note.body.slice(0,120)+"…" : note.body}
                </div>
                <div className="flex justify-between items-center" style={{ marginTop:"0.75rem" }}>
                  <span style={{ fontSize:"0.68rem", color:"var(--text-muted)" }}>{fmtDate(note.updatedAt||note.createdAt)}</span>
                  <button className="btn btn-icon btn-ghost btn-sm" onClick={e=>{e.stopPropagation();deleteNote(note.id);}} style={{ opacity:0.5 }}>
                    <Icon.Trash size={13}/>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          <div className="card" style={{ padding:"0.75rem 1rem", marginBottom:"1.25rem", display:"flex", alignItems:"center", gap:"0.75rem" }}>
            <input className="form-input" style={{ border:"none", padding:0, background:"transparent", fontSize:"16px", flex:1, outline:"none" }}
              placeholder="Add a task..." value={newTodo}
              onChange={e=>setNewTodo(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&addTodo()} />
            <button className="btn btn-primary btn-sm" onClick={addTodo} style={{ flexShrink:0 }}><Icon.Plus size={14}/></button>
          </div>

          {todos.length===0 ? (
            <div className="card"><div className="empty-state"><div className="empty-state-icon"><Icon.CheckCircle/></div><div className="empty-state-text">No tasks yet</div><div className="empty-state-sub">Type above and hit Enter</div></div></div>
          ) : (
            <>
              {pending.length>0 && (
                <div className="card" style={{ marginBottom:"1rem" }}>
                  <div className="card-title"><Icon.Clock/> Pending ({pending.length})</div>
                  {pending.map(todo=>(
                    <div key={todo.id} className="flex items-center gap-sm" style={{ padding:"0.6rem 0.25rem" }}>
                      <button onClick={()=>toggleTodo(todo.id)} style={{ width:22,height:22,borderRadius:"50%",flexShrink:0,border:"2px solid var(--blush-300)",background:"white",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }} />
                      <span style={{ flex:1, fontSize:"0.92rem" }}>{todo.text}</span>
                      <button className="btn btn-icon btn-ghost btn-sm" onClick={()=>deleteTodo(todo.id)} style={{ opacity:0.4 }}><Icon.Trash size={13}/></button>
                    </div>
                  ))}
                </div>
              )}
              {done.length>0 && (
                <div className="card">
                  <div className="flex justify-between items-center" style={{ marginBottom:"0.75rem" }}>
                    <div className="card-title" style={{ color:"var(--text-soft)", margin:0 }}><Icon.CheckCircle/> Done ({done.length})</div>
                    <button className="btn btn-ghost btn-sm" onClick={clearDone} style={{ fontSize:"0.75rem" }}>Clear all</button>
                  </div>
                  <div style={{ opacity:0.6 }}>
                    {done.map(todo=>(
                      <div key={todo.id} className="flex items-center gap-sm" style={{ padding:"0.6rem 0.25rem" }}>
                        <button onClick={()=>toggleTodo(todo.id)} style={{ width:22,height:22,borderRadius:"50%",flexShrink:0,border:"none",background:"var(--sage)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"white" }}>
                          <Icon.Check size={12}/>
                        </button>
                        <span style={{ flex:1, fontSize:"0.92rem", color:"var(--text-soft)", textDecoration:"line-through" }}>{todo.text}</span>
                        <button className="btn btn-icon btn-ghost btn-sm" onClick={()=>deleteTodo(todo.id)} style={{ opacity:0.4 }}><Icon.Trash size={13}/></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {noteModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{editNote ? "Edit Note" : "New Note"}</div>
              <button className="modal-close" onClick={() => setNoteModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title (optional)</label>
                <input className="form-input" value={noteForm.title} onChange={e=>setNoteForm(p=>({...p,title:e.target.value}))} placeholder="Note title..." autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Note</label>
                <textarea className="form-input" value={noteForm.body} onChange={e=>setNoteForm(p=>({...p,body:e.target.value}))} placeholder="Write something..." rows={5} style={{ resize:"vertical", minHeight:120 }} />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div className="flex gap-sm">
                  {NOTE_COLORS.map(c=>(
                    <button key={c} onClick={()=>setNoteForm(p=>({...p,color:c}))} style={{
                      width:28,height:28,borderRadius:"50%",background:c,cursor:"pointer",transition:"all 0.15s",
                      border:noteForm.color===c?"2.5px solid var(--blush-500)":"2px solid var(--warm-200)"
                    }}/>
                  ))}
                </div>
              </div>
              <div className="flex gap-sm" style={{ justifyContent:"flex-end", marginTop:"0.5rem" }}>
                <button className="btn btn-ghost" onClick={() => setNoteModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={saveNote}>{editNote ? "Update" : "Save"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast-container"><div className="toast success"><Icon.CheckCircle size={16}/> {toast}</div></div>}
    </div>
  );
}