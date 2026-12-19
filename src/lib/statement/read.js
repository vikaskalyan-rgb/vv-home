/**
 * File → parser input. Heavy libraries are loaded only when a statement is imported.
 */
import { parsePdfPages, parseRows, looksFixedWidth, parseFixedWidthText } from "./parse";

export class NeedsPassword extends Error {
  constructor(incorrect) { super(incorrect ? "Wrong password" : "Password required"); this.incorrect = incorrect; }
}
export class UnreadableStatement extends Error {}

export async function pdfToPages(data, password) {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  let doc;
  const task = pdfjs.getDocument({ data, password: password || undefined, isEvalSupported: false });
  try {
    doc = await task.promise;
  } catch (e) {
    if (e?.name === "PasswordException") throw new NeedsPassword(e.code === 2);
    throw new UnreadableStatement("This PDF couldn't be opened. It may be damaged.");
  }
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    pages.push({
      items: tc.items.filter((i) => "str" in i).map((i) => ({
        str: i.str,
        x: i.transform[4],
        y: vp.height - i.transform[5],
        w: i.width,
        h: i.height || Math.abs(i.transform[3]) || 8,
      })),
    });
  }
  try { await task.destroy(); } catch { /* ignore */ }
  return pages;
}

export async function readStatement(file, { password, kind } = {}) {
  const name = (file.name || "").toLowerCase();
  const buf = await file.arrayBuffer();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const pages = await pdfToPages(new Uint8Array(buf), password);
    const textCount = pages.reduce((n, p) => n + p.items.length, 0);
    if (textCount < 10) {
      throw new UnreadableStatement("This PDF is a scanned image, so there's no text to read. Download the e-statement (PDF, CSV or Excel) from net banking instead.");
    }
    return parsePdfPages(pages, { kind });
  }

  if (/\.(txt|csv|prn|asc)$/.test(name) || file.type === "text/plain") {
    const text = new TextDecoder("utf-8").decode(buf);
    if (looksFixedWidth(text)) {
      const res = parseFixedWidthText(text, { kind });
      if (res.transactions.length) return res;
    }
  }

  if (/\.(csv|txt|xls|xlsx|xlsm|ods)$/.test(name) || /sheet|excel|csv/.test(file.type)) {
    const XLSX = await import("xlsx");
    let wb;
    try {
      // CSV: keep cells as text (SheetJS would read 01-11-2026 as US Jan 11).
      // Excel: keep dates as serial numbers and convert them ourselves (avoids timezone off-by-one).
      const isText = /\.(csv|txt)$/.test(name) || /csv|text/.test(file.type);
      wb = XLSX.read(buf, { type: "array", raw: isText, cellDates: false, password: password || undefined });
    } catch (e) {
      if (/password/i.test(String(e?.message))) throw new NeedsPassword(!!password);
      throw new UnreadableStatement("This spreadsheet couldn't be read.");
    }
    // Use the sheet that yields the most transactions.
    let best = { transactions: [] };
    for (const sn of wb.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: "", blankrows: false });
      const res = parseRows(rows, { kind });
      if (res.transactions.length > best.transactions.length) best = res;
    }
    return best;
  }

  throw new UnreadableStatement("Upload a PDF, CSV or Excel statement.");
}
