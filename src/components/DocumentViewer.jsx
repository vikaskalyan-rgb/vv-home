import { useEffect, useRef, useState, useCallback } from "react";
import { on, toast } from "../lib/ui";
import { htmlToPdfBlob, canShareFiles, downloadBlob, shareBlob, withViewerCss, PRINT_WIDTH } from "../lib/pdf";

/**
 * Full-screen, in-app statement viewer. Replaces `window.open(blobUrl)`, which is
 * blocked or broken inside installed PWAs (especially iOS) — the reason the Milk
 * "Statement" button did nothing.
 */
export default function DocumentViewer() {
  const [doc, setDoc] = useState(null);
  const [busy, setBusy] = useState(null); // "share" | "download" | null
  const [scale, setScale] = useState(1);
  const [frameH, setFrameH] = useState(800);
  const wrapRef = useRef(null);
  const frameRef = useRef(null);
  const pdfCache = useRef(null);

  useEffect(() => on("document", (d) => { pdfCache.current = null; setDoc(d); }), []);

  const close = useCallback(() => { setDoc(null); setBusy(null); }, []);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const fit = () => {
      const w = wrapRef.current?.clientWidth || PRINT_WIDTH;
      setScale(Math.min(1, (w - 24) / PRINT_WIDTH));
    };
    fit();
    window.addEventListener("resize", fit);
    // Pre-render the PDF in the background so tapping Share is instant.
    const t = setTimeout(() => { getPdf().catch(() => {}); }, 400);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", fit); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  const getPdf = async () => {
    if (!pdfCache.current) pdfCache.current = htmlToPdfBlob(doc.html);
    try { return await pdfCache.current; } catch (e) { pdfCache.current = null; throw e; }
  };

  const onFrameLoad = () => {
    const d = frameRef.current?.contentDocument;
    if (d) setFrameH(d.documentElement.scrollHeight);
  };

  const doDownload = async () => {
    setBusy("download");
    try { downloadBlob(await getPdf(), doc.filename); toast("PDF saved to your downloads"); }
    catch { toast.error("Couldn't create the PDF — try again"); }
    setBusy(null);
  };

  const doShare = async () => {
    setBusy("share");
    try { await shareBlob(await getPdf(), doc.filename, doc.title); }
    catch (e) { if (e?.name !== "AbortError") toast.error("Sharing didn't work — use Download instead"); }
    setBusy(null);
  };

  const doPrint = () => {
    const w = frameRef.current?.contentWindow;
    try { w?.focus(); w?.print(); } catch { toast.error("Printing isn't available here"); }
  };

  if (!doc) return null;
  const share = canShareFiles();

  return (
    <div className="modal-overlay vv-docviewer" role="dialog" aria-modal="true" aria-label={doc.title}>
      <button className="modal-close vv-sr-only" onClick={close} tabIndex={-1} aria-hidden="true" />
      <header className="vv-docviewer-bar">
        <button className="vv-icon-btn" onClick={close} aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
        <div className="vv-docviewer-title">
          <div className="vv-docviewer-name">{doc.title}</div>
          <div className="vv-docviewer-sub">{doc.filename}</div>
        </div>
        <button className="vv-icon-btn hide-mobile" onClick={doPrint} aria-label="Print">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>
        </button>
      </header>

      <div className="vv-docviewer-stage" ref={wrapRef}>
        <div className="vv-docviewer-paper" style={{ width: PRINT_WIDTH * scale, height: frameH * scale }}>
          <iframe
            ref={frameRef}
            title={doc.title}
            srcDoc={withViewerCss(doc.html)}
            onLoad={onFrameLoad}
            style={{ width: PRINT_WIDTH, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block" }}
          />
        </div>
      </div>

      <footer className="vv-docviewer-actions">
        {share && (
          <button className="btn btn-primary vv-grow" onClick={doShare} disabled={!!busy}>
            {busy === "share" ? <span className="vv-spinner light" /> : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
            )}
            Share PDF
          </button>
        )}
        <button className={`btn ${share ? "btn-secondary" : "btn-primary"} vv-grow`} onClick={doDownload} disabled={!!busy}>
          {busy === "download" ? <span className={`vv-spinner ${share ? "" : "light"}`} /> : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>
          )}
          Download PDF
        </button>
      </footer>
    </div>
  );
}
