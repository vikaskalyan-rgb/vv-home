import { useEffect, useRef, useState, useCallback } from "react";

/* ─────────────────────────────────────────────────────────────
   Tiny event bus so any file (React or not) can raise UI.
   ───────────────────────────────────────────────────────────── */
const bus = new EventTarget();
const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const on = (type, fn) => {
  const h = (e) => fn(e.detail);
  bus.addEventListener(type, h);
  return () => bus.removeEventListener(type, h);
};

let toastSeq = 0;
/**
 * toast("Saved") · toast.error("Couldn't save") · toast("Deleted", { action: { label: "Undo", onClick } })
 */
export function toast(message, opts = {}) {
  const id = ++toastSeq;
  emit("toast", { id, message, type: opts.type || "success", action: opts.action, duration: opts.duration ?? (opts.action ? 5000 : 2800) });
  return id;
}
toast.error = (m, o = {}) => toast(m, { ...o, type: "error" });
toast.info = (m, o = {}) => toast(m, { ...o, type: "info" });

/** await confirmDialog({ title, message, confirmLabel, danger }) → true/false */
export function confirmDialog(opts) {
  return new Promise((resolve) => emit("confirm", { ...opts, resolve }));
}

/** openDocument({ html, filename, title }) — shows the in-app statement viewer */
export function openDocument(doc) { emit("document", doc); }

/* ───────────────────────── Toaster ───────────────────────── */
export function Toaster() {
  const [items, setItems] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 220);
    clearTimeout(timers.current[id]);
  }, []);

  useEffect(() => on("toast", (t) => {
    setItems((xs) => {
      // collapse identical error spam
      if (t.type === "error" && xs.some((x) => x.message === t.message && !x.leaving)) return xs;
      return [...xs.slice(-2), t];
    });
    timers.current[t.id] = setTimeout(() => dismiss(t.id), t.duration);
  }), [dismiss]);

  // Bridge: pages still render their own `.toast-container .toast` — mirror those into
  // this toaster (the legacy container is hidden in CSS) so every page looks the same.
  useEffect(() => {
    const seen = new WeakMap();
    const scan = () => {
      document.querySelectorAll(".toast-container .toast").forEach((el) => {
        const msg = el.textContent.trim();
        if (!msg || seen.get(el) === msg) return;
        seen.set(el, msg);
        toast(msg, { type: el.classList.contains("error") ? "error" : "success" });
      });
    };
    const obs = new MutationObserver(scan);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => obs.disconnect();
  }, []);

  return (
    <div className="vv-toaster" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`vv-toast ${t.type} ${t.leaving ? "leaving" : ""}`}>
          <span className="vv-toast-dot" aria-hidden="true" />
          <span className="vv-toast-msg">{t.message}</span>
          {t.action && (
            <button
              className="vv-toast-action"
              onClick={() => { t.action.onClick?.(); dismiss(t.id); }}
            >{t.action.label}</button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Confirm ───────────────────────── */
export function ConfirmHost() {
  const [req, setReq] = useState(null);
  const btnRef = useRef(null);
  useEffect(() => on("confirm", setReq), []);
  useEffect(() => { if (req) setTimeout(() => btnRef.current?.focus(), 30); }, [req]);
  if (!req) return null;
  const close = (v) => { req.resolve(v); setReq(null); };
  return (
    <div className="vv-confirm-backdrop" onClick={() => close(false)}
      onKeyDown={(e) => e.key === "Escape" && close(false)}>
      <div className="vv-confirm" role="alertdialog" aria-modal="true" aria-labelledby="vv-confirm-title"
        onClick={(e) => e.stopPropagation()}>
        <div className={`vv-confirm-icon ${req.danger ? "danger" : ""}`} aria-hidden="true">{req.icon || (req.danger ? "🗑️" : "💭")}</div>
        <h2 id="vv-confirm-title" className="vv-confirm-title">{req.title || "Are you sure?"}</h2>
        {req.message && <p className="vv-confirm-msg">{req.message}</p>}
        <div className="vv-confirm-actions">
          <button className="btn btn-ghost" onClick={() => close(false)}>{req.cancelLabel || "Cancel"}</button>
          <button ref={btnRef} className={`btn ${req.danger ? "btn-danger-solid" : "btn-primary"}`} onClick={() => close(true)}>
            {req.confirmLabel || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────── API activity ─────────────────────── */
export function ApiStatus() {
  const [state, setState] = useState({ inflight: 0, slow: false });
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);

  useEffect(() => on("api:activity", setState), []);
  useEffect(() => {
    const up = () => { setOnline(true); toast("Back online"); };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);

  return (
    <>
      <div className={`vv-progress ${state.inflight > 0 ? "on" : ""}`} aria-hidden="true" />
      {!online && <div className="vv-pill warn">You're offline — changes won't save</div>}
      {online && state.slow && state.inflight > 0 && (
        <div className="vv-pill">
          <span className="vv-spinner" aria-hidden="true" /> Waking up the server… this first load can take up to a minute
        </div>
      )}
    </>
  );
}

export { emit };
