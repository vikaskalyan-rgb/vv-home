import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { API_URL } from "../lib/apiMonitor";
import { toast, confirmDialog } from "../lib/ui";
import { categorize, markDuplicates, guessTransfer } from "../lib/statement/parse";
import { Icon } from "./Icons";

const HDR = { "Content-Type": "application/json" };
const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const fmtDay = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtDayYear = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const monthLabel = (ym) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
const countLabel = (sel, mode) => {
  const n = sel.length;
  const noun = mode === "card" ? "transaction" : sel.some((r) => r.type === "credit") ? (sel.every((r) => r.type === "credit") ? "income entr" : "entr") : "expense";
  if (noun.endsWith("entr")) return `${n} ${noun}${n > 1 ? "ies" : "y"}`;
  return `${n} ${noun}${n > 1 ? "s" : ""}`;
};
const ACCEPT = ".pdf,.csv,.txt,.xls,.xlsx,application/pdf,text/csv,text/plain";

/**
 * Upload a bank / card statement → review → approve → saved through the existing APIs.
 * The file is read in the browser only; nothing about it is stored.
 *
 * mode "expenses": debits → POST /expenses, (optional) credits → POST /income
 * mode "card":     debits → POST /card-transactions, (optional) refunds → negative amount
 */
export default function StatementImport({ open, onClose, mode = "expenses", categories, existing = [], cards = [], defaultCardId, defaultPerson = "Vikas", onImported }) {
  const [step, setStep] = useState("pick");     // pick | password | reading | review | saving | done
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState("");
  const [pwError, setPwError] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("debit");
  const [month, setMonth] = useState("all");
  const [person, setPerson] = useState(defaultPerson);
  const [cardId, setCardId] = useState(defaultCardId || cards[0]?.id || "");
  const [cardExisting, setCardExisting] = useState([]);
  const [progress, setProgress] = useState({ done: 0, total: 0, failed: 0 });
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);
  const fallbackCat = categories[categories.length - 1];

  useEffect(() => {
    if (!open) return;
    setStep("pick"); setFile(null); setPassword(""); setPwError(false); setError(""); setRows([]); setTab("debit"); setMonth("all");
    setProgress({ done: 0, total: 0, failed: 0 });
    setCardId(defaultCardId || cards[0]?.id || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Card mode: load that card's history for duplicate checks
  useEffect(() => {
    if (!open || mode !== "card" || !cardId) return;
    fetch(`${API_URL}/card-transactions?cardId=${cardId}`, { headers: HDR, __silent: true })
      .then((r) => (r.ok ? r.json() : [])).then((d) => setCardExisting(Array.isArray(d) ? d : [])).catch(() => setCardExisting([]));
  }, [open, mode, cardId]);

  const kind = mode === "card" ? "card" : "bank";
  const dupSource = mode === "card" ? cardExisting : existing;

  // Re-flag duplicates when the comparison set changes (e.g. switching cards)
  useEffect(() => {
    if (!rows.length) return;
    setRows((rs) => {
      const flagged = markDuplicates(rs.map(({ duplicateOf, ...r }) => r), dupSource);
      return flagged.map((r, i) => ({ ...r, selected: rs[i].touched ? rs[i].selected : defaultSelected(r) }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dupSource]);

  const cardByLast4 = (l4) => cards.find((c) => String(c.cardNumberMasked || "").replace(/\D/g, "").endsWith(l4));
  const defaultSelected = (r) => r.type === "debit" && !r.duplicateOf && !r.transfer;

  async function handleFile(f, pw) {
    if (!f) return;
    setFile(f); setError(""); setStep("reading");
    try {
      const { readStatement, NeedsPassword } = await import("../lib/statement/read");
      try {
        const res = await readStatement(f, { password: pw, kind });
        const tx = res.transactions;
        if (!tx.length) {
          setError("We couldn't find any transactions in this file. If it's a scanned copy, download the e-statement (PDF/CSV/Excel) from net banking instead.");
          setStep("pick");
          return;
        }
        const flagged = markDuplicates(tx, dupSource).map((t, i) => ({
          ...t,
          id: i,
          category: categorize(`${t.description} ${t.raw}`, categories, fallbackCat),
          // flag money that isn't spending: card-bill payments (any mode), transfers between you (bank mode)
          transfer: (() => { const g = guessTransfer(`${t.description} ${t.raw}`); return mode === "card" && g !== "card-bill" ? null : g; })(),
          selected: false,
        }));
        setRows(flagged.map((r) => ({ ...r, selected: defaultSelected(r) })));
        setTab(flagged.some((r) => r.type === "debit") ? "debit" : "credit");
        const months = [...new Set(flagged.map((r) => r.date.slice(0, 7)))].sort();
        setMonth(months.length > 2 ? months[months.length - 1] : "all");
        setStep("review");
      } catch (e) {
        if (e instanceof NeedsPassword) { setPwError(e.incorrect); setStep("password"); return; }
        throw e;
      }
    } catch (e) {
      const { UnreadableStatement } = await import("../lib/statement/read");
      setError(e instanceof UnreadableStatement ? e.message : "Something went wrong while reading this file. Try the CSV or Excel version of the statement.");
      if (!(e instanceof UnreadableStatement)) console.error(e);
      setStep("pick");
    }
  }

  const months = useMemo(() => [...new Set(rows.map((r) => r.date.slice(0, 7)))].sort(), [rows]);
  const inMonth = (r) => month === "all" || r.date.startsWith(month);
  const scoped = rows.filter(inMonth);
  const debits = scoped.filter((r) => r.type === "debit");
  const credits = scoped.filter((r) => r.type === "credit");
  const visible = tab === "debit" ? debits : credits;
  const selected = scoped.filter((r) => r.selected);
  const selectedTotal = selected.reduce((s, r) => s + (r.type === "debit" ? r.amount : -r.amount), 0);
  const dupCount = rows.filter((r) => r.duplicateOf).length;
  const billCount = rows.filter((r) => r.transfer === "card-bill").length;
  const billShare = rows.length ? billCount / rows.length : 0;
  const range = useMemo(() => {
    if (!rows.length) return "";
    const ds = rows.map((r) => r.date).sort();
    const sameYear = ds[0].slice(0, 4) === ds[ds.length - 1].slice(0, 4);
    return sameYear ? `${fmtDay(ds[0])} – ${fmtDayYear(ds[ds.length - 1])}` : `${fmtDayYear(ds[0])} – ${fmtDayYear(ds[ds.length - 1])}`;
  }, [rows]);

  const update = (id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch, touched: true } : r)));
  const setAll = (val) => setRows((rs) => rs.map((r) => (r.type === tab && inMonth(r) ? { ...r, selected: val && !r.duplicateOf ? true : val && r.duplicateOf ? r.selected : false, touched: true } : r)));

  const creditLabel = mode === "card" ? "Refunds" : "Money in";
  const creditHint = mode === "card"
    ? "Pick refunds to subtract them from the bill. Leave bill payments unticked."
    : "Ticked credits are logged as Income.";

  async function save() {
    if (!selected.length) return;
    if (mode === "card" && !cardId) { toast.error("Pick the card these belong to"); return; }
    const dupsPicked = selected.filter((r) => r.duplicateOf).length;
    if (dupsPicked) {
      const ok = await confirmDialog({
        title: `Include ${dupsPicked} possible duplicate${dupsPicked > 1 ? "s" : ""}?`,
        message: "These look like entries you've already added (same amount, same or next day).",
        confirmLabel: "Add anyway",
      });
      if (!ok) return;
    }
    setStep("saving");
    const card = cards.find((c) => String(c.id) === String(cardId));
    const queue = selected.map((r) => ({ row: r, request: buildRequest(r, card) }));
    let done = 0, failed = 0;
    const failedIds = new Set();
    setProgress({ done: 0, total: queue.length, failed: 0 });

    const worker = async () => {
      while (queue.length) {
        const { row, request } = queue.shift();
        try {
          const res = await fetch(request.url, { method: "POST", headers: HDR, body: JSON.stringify(request.body), __silent: true });
          if (!res.ok) throw new Error(String(res.status));
        } catch { failed++; failedIds.add(row.id); }
        done++;
        setProgress({ done, total: selected.length, failed });
      }
    };
    await Promise.all([worker(), worker(), worker()]);

    const saved = selected.length - failed;
    const okDates = selected.filter((r) => !failedIds.has(r.id)).map((r) => r.date).sort();
    if (saved) onImported?.(saved, { latestDate: okDates[okDates.length - 1], cardId });
    if (failed) {
      // keep only failed rows selected so a retry sends just those
      setRows((rs) => rs.filter((r) => !r.selected || failedIds.has(r.id)).map((r) => ({ ...r, selected: failedIds.has(r.id) })));
      setStep("review");
      toast.error(`${failed} didn't save — tap Add again to retry them`);
      if (saved) toast(`${saved} saved`);
    } else {
      setStep("done");
    }
  }

  function buildRequest(r, card) {
    const description = r.description.trim() || "Transaction";
    if (mode === "card") {
      return {
        url: `${API_URL}/card-transactions`,
        body: { cardId: Number(cardId), owner: card?.owner || person, description: r.type === "credit" ? `Refund · ${description}` : description, amount: r.type === "credit" ? -r.amount : r.amount, category: r.category, date: r.date },
      };
    }
    if (r.type === "credit") {
      return { url: `${API_URL}/income`, body: { person, source: description, amount: r.amount, date: r.date } };
    }
    return { url: `${API_URL}/expenses`, body: { person, category: r.category, description, amount: r.amount, date: r.date } };
  }

  const requestClose = async () => {
    if (step === "saving") return;
    if (step === "review" && selected.length) {
      const ok = await confirmDialog({ title: "Discard this import?", message: "Nothing has been saved yet.", confirmLabel: "Discard", danger: true, icon: "📄" });
      if (!ok) return;
    }
    onClose();
  };

  if (!open) return null;

  const body = (
    <div className="modal-overlay vv-import" role="dialog" aria-modal="true" aria-label="Import statement">
      <button className="modal-close vv-sr-only" onClick={requestClose} tabIndex={-1} aria-hidden="true" />
      <header className="vv-import-bar">
        <button className="vv-icon-btn" onClick={requestClose} aria-label="Close" disabled={step === "saving"}>
          <Icon.X size={18} />
        </button>
        <div className="vv-import-title">
          <div className="vv-import-name">{mode === "card" ? "Import card statement" : "Import bank statement"}</div>
          <div className="vv-import-sub">{file ? file.name : "PDF, CSV or Excel · stays on this device"}</div>
        </div>
      </header>

      {/* ── Pick ── */}
      {(step === "pick" || step === "reading") && (
        <div className="vv-import-body">
          <label
            className={`vv-drop ${dragOver ? "over" : ""} ${step === "reading" ? "busy" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
          >
            <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} disabled={step === "reading"} />
            {step === "reading" ? (
              <>
                <div className="vv-drop-icon"><span className="vv-spinner big" /></div>
                <div className="vv-drop-title">Reading your statement…</div>
                <div className="vv-drop-sub">Finding transactions, cleaning up names, guessing categories</div>
              </>
            ) : (
              <>
                <div className="vv-drop-icon"><Icon.Upload size={26} /></div>
                <div className="vv-drop-title">Choose a statement</div>
                <div className="vv-drop-sub">Tap to pick a file{typeof window !== "undefined" && window.matchMedia?.("(hover:hover)").matches ? " or drop it here" : ""}</div>
                <span className="btn btn-primary" style={{ marginTop: "0.9rem", pointerEvents: "none" }}>Select file</span>
              </>
            )}
          </label>

          {error && (
            <div className="vv-alert" role="alert">
              <Icon.AlertTriangle size={18} />
              <span>{error}</span>
            </div>
          )}

          <ul className="vv-import-tips">
            <li><b>Works with</b> e-statements from HDFC, ICICI, SBI, Axis, Kotak and most other banks and cards: PDF, Excel, CSV or HDFC's TXT download.</li>
            <li><b>Password-protected PDF?</b> We'll ask for the password. It's only used to open the file on this device.</li>
            <li><b>CRED statement?</b> It lists bill payments and CRED UPI payments, not card purchases. We untick bill payments and flag UPI payments already imported from your bank.</li>
            <li><b>Nothing is saved</b> until you review the list and tap Add.</li>
          </ul>
        </div>
      )}

      {/* ── Password ── */}
      {step === "password" && (
        <form className="vv-import-body" onSubmit={(e) => { e.preventDefault(); handleFile(file, password); }}>
          <div className="vv-pw-card">
            <div className="vv-drop-icon"><Icon.Lock size={24} /></div>
            <div className="vv-drop-title">This statement is password-protected</div>
            <div className="vv-drop-sub">Banks usually use a mix of your name, date of birth or customer ID. The password stays on this device.</div>
            <input
              className={`form-input ${pwError ? "invalid" : ""}`}
              type="password" autoComplete="off" autoFocus
              placeholder="Statement password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPwError(false); }}
              aria-invalid={pwError}
              aria-describedby={pwError ? "pw-err" : undefined}
            />
            {pwError && <div id="pw-err" className="vv-field-error">That password didn't work. Try again.</div>}
            <button className="btn btn-primary" type="submit" disabled={!password} style={{ width: "100%", marginTop: "0.75rem", minHeight: 46 }}>Unlock & read</button>
            <button className="btn btn-ghost" type="button" onClick={() => setStep("pick")} style={{ width: "100%", marginTop: "0.4rem" }}>Choose a different file</button>
          </div>
        </form>
      )}

      {/* ── Review ── */}
      {(step === "review" || step === "saving") && (
        <>
          <div className="vv-import-body review">
            <div className="vv-review-summary">
              <div>
                <div className="vv-review-big">{rows.length} transactions found</div>
                <div className="vv-review-sub">{range}{dupCount ? ` · ${dupCount} already in the app?` : ""}</div>
              </div>
            </div>

            {billShare >= 0.4 && (
              <div className="vv-alert info" role="note">
                <Icon.AlertTriangle size={18} />
                <span>
                  <b>{billCount} of these are credit-card bill payments</b>, not purchases. They're unticked so nothing is counted twice.
                  {mode === "card"
                    ? " To see what you actually bought on a card, import that card's own statement (from the bank's app or email)."
                    : " The individual card spends live on each card's own statement. Import those from My Cards → Transactions."}
                </span>
              </div>
            )}

            {mode === "expenses" ? (
              <div className="vv-field-row">
                <span className="vv-field-label">Whose account?</span>
                <div className="vv-seg" role="radiogroup" aria-label="Person">
                  {["Vikas", "Varsha"].map((p) => (
                    <button key={p} role="radio" aria-checked={person === p} className={person === p ? "on" : ""} onClick={() => setPerson(p)}>{p}</button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="vv-field-row">
                <label className="vv-field-label" htmlFor="imp-card">Card</label>
                <select id="imp-card" className="form-select vv-compact-select" value={cardId} onChange={(e) => setCardId(e.target.value)}>
                  {cards.map((c) => <option key={c.id} value={c.id}>{c.owner} · {c.name}</option>)}
                </select>
              </div>
            )}

            {months.length > 1 && (
              <div className="vv-chip-scroll vv-month-chips" role="group" aria-label="Month">
                <button className={`chip ${month === "all" ? "selected" : ""}`} aria-pressed={month === "all"} onClick={() => setMonth("all")}>All {months.length} months</button>
                {[...months].reverse().map((m) => (
                  <button key={m} className={`chip ${month === m ? "selected" : ""}`} aria-pressed={month === m} onClick={() => setMonth(m)}>{monthLabel(m)}</button>
                ))}
              </div>
            )}

            <div className="vv-tabs" role="tablist">
              <button role="tab" aria-selected={tab === "debit"} className={tab === "debit" ? "on" : ""} onClick={() => setTab("debit")}>
                Spends <span>{debits.length}</span>
              </button>
              <button role="tab" aria-selected={tab === "credit"} className={tab === "credit" ? "on" : ""} onClick={() => setTab("credit")}>
                {creditLabel} <span>{credits.length}</span>
              </button>
            </div>

            <div className="vv-list-tools">
              <span>{tab === "credit" ? creditHint : rows.some((r) => r.transfer && r.type === "debit") ? "Card bills & transfers between you are unticked so nothing is counted twice." : "Untick anything you don't want to add."}</span>
              {visible.length > 0 && (
                <button className="vv-link" onClick={() => setAll(!visible.every((r) => r.selected || r.duplicateOf))}>
                  {visible.every((r) => r.selected || r.duplicateOf) ? "Select none" : "Select all"}
                </button>
              )}
            </div>

            {visible.length === 0 ? (
              <div className="vv-empty-mini">Nothing here.</div>
            ) : (
              <ul className="vv-txn-list">
                {visible.map((r) => (
                  <li key={r.id} className={`vv-txn ${r.selected ? "on" : ""} ${r.duplicateOf ? "dup" : ""}`}>
                    <label className="vv-check">
                      <input type="checkbox" checked={r.selected} onChange={(e) => update(r.id, { selected: e.target.checked })} aria-label={`Include ${r.description}`} disabled={step === "saving"} />
                      <span aria-hidden="true"><Icon.Check size={14} /></span>
                    </label>
                    <div className="vv-txn-main">
                      <input
                        className="vv-txn-desc"
                        value={r.description}
                        onChange={(e) => update(r.id, { description: e.target.value })}
                        aria-label="Description"
                        title={r.raw}
                        disabled={step === "saving"}
                      />
                      <div className="vv-txn-meta">
                        <span className="vv-num">{fmtDay(r.date)}</span>
                        {(r.type === "debit" || mode === "card") && r.transfer !== "card-bill" && (
                          <select className="vv-cat" value={r.category} onChange={(e) => update(r.id, { category: e.target.value })} aria-label="Category" disabled={step === "saving"}>
                            {categories.map((c) => <option key={c}>{c}</option>)}
                          </select>
                        )}
                        {r.type === "credit" && mode === "expenses" && <span className="vv-tag ok">Income</span>}
                        {r.transfer === "card-bill" && <span className="vv-tag warn" title="Credit card bill payment — the spends are already tracked on the card">{r.cardLast4 && cardByLast4(r.cardLast4) ? `Bill · ${cardByLast4(r.cardLast4).name}` : "Card bill"}</span>}
                        {r.transfer === "between-you" && <span className="vv-tag warn" title="Transfer between Vikas and Varsha">Between you two</span>}
                        {r.duplicateOf && <span className="vv-tag warn" title={`Matches “${r.duplicateOf}”`}>Already added?</span>}
                        {r.uncertain && <button className="vv-tag info" onClick={() => update(r.id, { type: r.type === "debit" ? "credit" : "debit" })} title="We weren't sure if this was money in or out — tap to flip">Check: {r.type === "debit" ? "spend" : "money in"} ⇄</button>}
                      </div>
                    </div>
                    <div className={`vv-txn-amt vv-num ${r.type}`}>{r.type === "credit" ? "+" : ""}{fmt(r.amount)}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="vv-import-footer">
            {step === "saving" ? (
              <div className="vv-save-progress" aria-live="polite">
                <div className="vv-save-bar"><span style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} /></div>
                <div>Saving {progress.done} of {progress.total}…</div>
              </div>
            ) : (
              <button className="btn btn-primary vv-grow" disabled={!selected.length} onClick={save}>
                {selected.length ? `Add ${countLabel(selected, mode)} · ${fmt(Math.abs(selectedTotal))}` : "Select transactions to add"}
              </button>
            )}
          </footer>
        </>
      )}

      {/* ── Done ── */}
      {step === "done" && (
        <div className="vv-import-body vv-done">
          <div className="vv-done-badge"><Icon.Check size={34} /></div>
          <div className="vv-drop-title">All set!</div>
          <div className="vv-drop-sub">{progress.total} {progress.total === 1 ? "entry was" : "entries were"} added{mode === "card" ? " to the card" : ""}.</div>
          <div className="vv-done-actions">
            <button className="btn btn-primary vv-grow" onClick={onClose}>Done</button>
            <button className="btn btn-secondary vv-grow" onClick={() => { setStep("pick"); setRows([]); setFile(null); setPassword(""); }}>Import another</button>
          </div>
        </div>
      )}
    </div>
  );

  return createPortal(body, document.body);
}
