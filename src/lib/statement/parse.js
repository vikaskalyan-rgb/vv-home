/**
 * Bank / credit-card statement → transactions.
 * Pure functions (no DOM) so they can be unit-tested in Node.
 *
 * Input shapes:
 *   rows   : string[][]                         (CSV / Excel)
 *   pages  : { items: {x, y, w, h, str}[] }[]   (PDF text runs, y grows downward)
 *
 * Output: { date: "YYYY-MM-DD", description, raw, amount: number>0, type: "debit"|"credit", balance? }
 */

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => {
  if (y < 100) y += 2000;
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100)) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null; // 31/02 etc.
  return `${y}-${pad(m)}-${pad(d)}`;
};

/** Matches a date at the START of a string → [iso, matchedLength] or null. Day-first for numeric dates. */
function matchDate(str) {
  const s = String(str);
  let m;
  if ((m = s.match(/^\s*(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return [iso(+m[1], +m[2], +m[3]), m[0].length];
  if ((m = s.match(/^\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?!\d)/))) return [iso(+m[3], +m[2], +m[1]), m[0].length];
  if ((m = s.match(/^\s*(\d{1,2})[\s\-/.]*([A-Za-z]{3,9})[\s\-/.,']*(\d{2,4})(?!\d)/))) {
    const mo = MONTHS[m[2].toLowerCase().slice(0, 4)] || MONTHS[m[2].toLowerCase().slice(0, 3)];
    if (mo) return [iso(+m[3], mo, +m[1]), m[0].length];
  }
  if ((m = s.match(/^\s*([A-Za-z]{3,9})[\s\-.]+(\d{1,2}),?[\s\-]+(\d{2,4})(?!\d)/))) {
    const mo = MONTHS[m[1].toLowerCase().slice(0, 3)];
    if (mo) return [iso(+m[3], mo, +m[2]), m[0].length];
  }
  return null;
}

/** Parses the date at the START of a string. Day-first (Indian) for numeric dates. */
export function parseDate(input) {
  if (input == null) return null;
  if (typeof input === "number" && input > 30000 && input < 80000) { // Excel serial
    const dt = new Date(Math.round((input - 25569) * 86400000));
    return iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  if (input instanceof Date && !isNaN(input)) return iso(input.getFullYear(), input.getMonth() + 1, input.getDate());
  const r = matchDate(String(input).trim());
  return r ? r[0] : null;
}

const AMOUNT_RE = /^[-+(]?\s*(?:₹|rs\.?|inr)?\s*[-+]?\(?\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?\)?\s*(?:cr|dr|c|d)?\.?$|^[-+(]?\s*(?:₹|rs\.?|inr)?\s*[-+]?\d+(?:\.\d{1,2})?\)?\s*(?:cr|dr|c|d)?\.?$/i;

/** "1,23,456.78 Cr" → { value: 123456.78, hint: "credit" } · returns null if not an amount. */
export function parseAmount(input) {
  if (input == null || input === "") return null;
  if (typeof input === "number") return isFinite(input) ? { value: Math.abs(input), negative: input < 0, hint: null } : null;
  const s = String(input).replace(/\u00a0/g, " ").trim();
  if (!s || !AMOUNT_RE.test(s)) return null;
  const lower = s.toLowerCase();
  const hint = /(cr|c)\.?$/.test(lower) ? "credit" : /(dr|d)\.?$/.test(lower) ? "debit" : null;
  const negative = /^\s*-|^\s*\(|\(\s*$|-\s*(?:₹|rs)/.test(s) || /^[(].*[)]/.test(s);
  const num = parseFloat(s.replace(/[^\d.]/g, ""));
  if (!isFinite(num)) return null;
  return { value: Math.round(num * 100) / 100, negative, hint };
}

const SKIP_DESC = /^(opening|closing)\s+bal|^balance\s+(b\/?f|c\/?f|brought|carried)|^(b\/f|c\/f)\b|brought\s+forward|carried\s+forward|^total\b|^sub\s*total|^grand\s+total|statement\s+summary|^page\s+\d+/i;

/* ───────────────────────── Header detection ───────────────────────── */

const COLUMN_RULES = [
  ["skip",    /value\s*dt|value\s*date|chq|cheque|ref\.?\s*no|reference|ser\.?\s*no|serial|reward|points|intl|foreign|mcc|^sl\.?$|^s\.?\s*no/],
  ["date",    /^(txn|tran|trans|transaction|posting|post)?\.?\s*date$|^date$|^date\s*\/?\s*time|^txn\s*dt$|^tran\s*dt$/],
  ["debit",   /withdraw|debit|^dr\.?$|paid\s*out|money\s*out|^debits?\s*\(|amount\s*dr/],
  ["credit",  /deposit|credit|^cr\.?$|paid\s*in|money\s*in|^credits?\s*\(|amount\s*cr/],
  ["balance", /balance|bal\.?$/],
  ["type",    /^(dr\s*\/\s*cr|cr\s*\/\s*dr|type|txn\s*type|d\/c|c\/d)$/],
  ["amount",  /amount|amt\.?$|^value$/],
  ["desc",    /narration|particular|description|details|remarks|transaction|merchant|info|payee/],
];

export function classifyHeader(text) {
  const t = String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!t) return null;
  for (const [kind, re] of COLUMN_RULES) if (re.test(t)) return kind;
  return null;
}

/** Given header cells → column map, or null if this doesn't look like a txn header. */
export function mapHeader(cells) {
  const map = {};
  cells.forEach((c, i) => {
    const kind = classifyHeader(c);
    if (!kind || kind === "skip") return;
    if (kind === "amount") map.amount = i;           // rightmost wins (e.g. "Intl amount" vs "Amount (in Rs)")
    else if (map[kind] === undefined) map[kind] = i;
  });
  const hasMoney = map.debit !== undefined || map.credit !== undefined || map.amount !== undefined;
  if (map.date === undefined || !hasMoney) return null;
  return map;
}

/* ───────────────────────── Rows → transactions ───────────────────────── */

const cellStr = (v) => (v == null ? "" : typeof v === "string" ? v.replace(/\s+/g, " ").trim() : String(v));

/**
 * Core: tabular rows with a known column map. Handles multi-line narrations
 * (rows with no date are appended to the previous transaction).
 */
export function rowsToTransactions(rows, map, { kind = "bank", continuation = () => true, joiner = () => " " } = {}) {
  const out = [];
  let last = null;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const get = (k) => (map[k] === undefined ? "" : row[map[k]]);
    const date = parseDate(get("date"));
    const desc = cellStr(get("desc"));

    if (!date) {
      // "failed" / "declined" printed under a transaction (CRED, wallets) → drop it
      if (last && row.some((c) => /^\s*(failed|declined|unsuccessful|cancelled|canceled|reversed|pending)\s*$/i.test(cellStr(c)))) {
        last.failed = true;
        continue;
      }
      // continuation of the previous narration?
      const moneyish = ["debit", "credit", "amount", "balance"].some((k) => parseAmount(get(k)));
      if (last && desc && !moneyish && !SKIP_DESC.test(desc) && continuation(r)) {
        const glue = joiner(r);
        const a = last.raw.slice(-1), b = desc[0];
        last.raw = (last.raw + (glue === "" && /[a-z0-9]/i.test(a) && /[a-z0-9]/i.test(b) ? "" : /[\/\-@.]$/.test(last.raw) || /^[\/\-@.]/.test(desc) ? "" : " ") + desc).trim();
      }
      continue;
    }
    if (SKIP_DESC.test(desc)) { last = null; continue; }

    const d = parseAmount(get("debit"));
    const c = parseAmount(get("credit"));
    const a = parseAmount(get("amount"));
    const bal = parseAmount(get("balance"));
    const typeCell = cellStr(get("type")).toLowerCase();

    let amount = null, type = null;
    if (d && d.value > 0) { amount = d.value; type = "debit"; }
    else if (c && c.value > 0) { amount = c.value; type = "credit"; }
    else if (a && a.value > 0) {
      amount = a.value;
      if (/^c/.test(typeCell)) type = "credit";
      else if (/^d/.test(typeCell)) type = "debit";
      else if (a.hint) type = a.hint;
      else if (a.negative) type = kind === "card" ? "credit" : "debit";
      else type = kind === "card" ? "debit" : null; // decide from balance below
    }
    if (!amount) { last = null; continue; }

    const t = { date, raw: desc, amount, type, balance: bal ? (bal.negative ? -bal.value : bal.value) : undefined };
    out.push(t);
    last = t;
  }
  inferTypesFromBalance(out);
  return finalize(out);
}

/** For single-amount-column bank files: balance going down ⇒ debit. */
function inferTypesFromBalance(txns) {
  // No balance column at all (CRED, wallet & payment-app exports): a plain list of payments.
  if (!txns.some((t) => t.balance !== undefined)) {
    txns.forEach((t) => { if (!t.type) t.type = "debit"; });
    return;
  }
  for (let i = 0; i < txns.length; i++) {
    const t = txns[i];
    if (t.type) continue;
    const prev = txns[i - 1], next = txns[i + 1];
    if (prev?.balance !== undefined && t.balance !== undefined) {
      const delta = Math.round((t.balance - prev.balance) * 100) / 100;
      if (Math.abs(Math.abs(delta) - t.amount) < 0.01) { t.type = delta < 0 ? "debit" : "credit"; continue; }
    }
    if (next?.balance !== undefined && t.balance !== undefined) {
      // statement may be newest-first
      const delta = Math.round((t.balance - next.balance) * 100) / 100;
      if (Math.abs(Math.abs(delta) - t.amount) < 0.01) { t.type = delta < 0 ? "debit" : "credit"; continue; }
    }
    t.type = "debit";
    t.uncertain = true;
  }
}

// "AXIS FLIPKART 6750" — a card bill paid through CRED / bank bill-pay (issuer + card name + last 4)
const ISSUERS = "axis|sbi|hdfc|icici|yes|idfc|indusind|kotak|au|rbl|amex|american express|hsbc|standard chartered|sc|citi|bob|bank of baroda|federal|onecard|one card|hsbc|dbs|idbi|pnb|canara|union";
const CARD_BILL_ROW = new RegExp(`^(?:${ISSUERS})\\b[a-z &.'-]*?\\s(\\d{4})$`, "i");

function finalize(txns) {
  return txns.filter((t) => !t.failed).map((t) => {
    const raw = String(t.raw || "").replace(/\s*transaction\s+id\s*:.*$/i, "").trim();
    const bill = raw.match(CARD_BILL_ROW);
    const name = bill ? raw.slice(0, -4).trim() : "";
    return {
      date: t.date,
      raw,
      description: bill ? `${titleCase(name)} card bill ••${bill[1]}` : (cleanDescription(raw) || "Transaction"),
      amount: t.amount,
      type: t.type || "debit",
      uncertain: !!t.uncertain,
      ...(bill ? { cardLast4: bill[1] } : {}),
    };
  });
}

/** Spreadsheet / CSV rows (first matching header row wins). */
export function parseRows(rows, opts = {}) {
  const clean = rows.map((r) => (Array.isArray(r) ? r : []));
  for (let i = 0; i < Math.min(clean.length, 60); i++) {
    const map = mapHeader(clean[i].map(cellStr));
    if (map) {
      const txns = rowsToTransactions(clean.slice(i + 1), map, opts);
      if (txns.length) return { transactions: txns, method: "table" };
    }
  }
  return { transactions: parseLines(clean.map((r) => r.map(cellStr).filter(Boolean).join("  ")), opts), method: "lines" };
}

/* ───────────────────────── PDF ───────────────────────── */

/** Group text runs into visual lines. */
export function groupLines(items) {
  const sorted = items.filter((i) => i.str && i.str.trim()).slice().sort((a, b) => a.y - b.y || a.x - b.x);
  const lines = [];
  for (const it of sorted) {
    const tol = Math.max(2, (it.h || 8) * 0.45);
    const line = lines.length && Math.abs(lines[lines.length - 1].y - it.y) <= tol ? lines[lines.length - 1] : null;
    if (line) line.items.push(it);
    else lines.push({ y: it.y, h: it.h || 8, items: [it] });
  }
  lines.forEach((l) => l.items.sort((a, b) => a.x - b.x));
  return lines;
}

/** Merge runs that are visually one phrase ("Withdrawal" + "Amt.") into header cells. */
function headerCells(line) {
  const cells = [];
  for (const it of line.items) {
    const prev = cells[cells.length - 1];
    const gap = prev ? it.x - (prev.x1) : Infinity;
    const space = Math.max(3, (it.h || 8) * 0.6);
    if (prev && gap < space) { prev.text += (gap > 0.5 ? " " : "") + it.str; prev.x1 = it.x + it.w; }
    else cells.push({ text: it.str, x0: it.x, x1: it.x + it.w });
  }
  return cells.map((c) => ({ ...c, text: c.text.trim() })).filter((c) => c.text);
}

function findPdfHeader(lines) {
  for (let i = 0; i < lines.length; i++) {
    const cells = headerCells(lines[i]);
    if (cells.length < 3) continue;
    const map = mapHeader(cells.map((c) => c.text));
    if (!map) continue;
    // Header may wrap onto a second line ("Withdrawal" / "Amt.") — that's fine, we only need anchors.
    const cols = [];
    for (const [kind, idx] of Object.entries(map)) cols.push({ kind, x0: cells[idx].x0, x1: cells[idx].x1 });
    if (map.desc === undefined) {
      // assume the widest unmapped gap after the date column is the narration
      const dateCell = cells[map.date];
      const after = cells.find((c, j) => j > map.date && !Object.values(map).includes(j));
      if (after) cols.push({ kind: "desc", x0: after.x0, x1: after.x1 });
      else cols.push({ kind: "desc", x0: dateCell.x1 + 4, x1: dateCell.x1 + 60 });
    }
    // other header cells we don't use still define boundaries
    cells.forEach((c, j) => { if (!Object.values(map).includes(j) && !cols.some((k) => k.x0 === c.x0)) cols.push({ kind: "ignore", x0: c.x0, x1: c.x1 }); });
    cols.sort((a, b) => a.x0 - b.x0);
    return { index: i, cols };
  }
  return null;
}

const MONEY_TOKEN = /^[-(]?(?:₹|rs\.?)?\s*\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?\)?(?:\s*(?:cr|dr))?$|^[-(]?(?:₹|rs\.?)?\s*\d+\.\d{2}\)?(?:\s*(?:cr|dr))?$/i;

/** Split a text run that crosses into another column (pdf.js sometimes merges runs) into words with estimated x. */
function explode(it, cols) {
  const end = it.x + (it.w || 0);
  if (!it.w || !it.str.includes(" ")) return [it];
  const charW = it.w / it.str.length;
  if (!cols.some((c) => c.x0 > it.x + charW * 2 && c.x0 < end - charW)) return [it];
  const out = [];
  let i = 0;
  for (const word of it.str.split(/(\s+)/)) {
    if (word.trim()) out.push({ ...it, str: word, x: it.x + i * charW, w: word.length * charW });
    i += word.length;
  }
  return out;
}

/**
 * Text is left-aligned → belongs to the right-most column starting at or before it.
 * Money is right-aligned (can overhang a narrow header) → nearest column centre.
 */
function columnFor(it, cols) {
  if (MONEY_TOKEN.test(it.str.trim())) {
    const cx = it.x + (it.w || 0) / 2;
    const money = cols.filter((c) => ["debit", "credit", "amount", "balance"].includes(c.kind));
    const pool = money.length ? money : cols;
    let best = pool[0], bd = Infinity;
    for (const c of pool) {
      // distance to the column span (0 if inside), right edge weighted for right-aligned numbers
      const d = Math.min(Math.abs(cx - (c.x0 + c.x1) / 2), Math.abs(it.x + (it.w || 0) - c.x1));
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  let pick = cols[0];
  for (const c of cols) if (it.x + 2 >= c.x0) pick = c;
  return pick;
}

function assignToColumns(line, cols) {
  const cells = Object.fromEntries(cols.map((c) => [c.kind, []]));
  for (const it of line.items.flatMap((x) => explode(x, cols))) {
    cells[columnFor(it, cols).kind].push(it.str);
  }
  return cells;
}

export function parsePdfPages(pages, opts = {}) {
  const KINDS = ["date", "desc", "debit", "credit", "amount", "balance", "type", "ignore"];
  const map = Object.fromEntries(KINDS.map((k, i) => [k, i]));
  let cols = null;
  const rows = [];
  const meta = []; // { page, y, h, onlyDesc, descX1 }
  let headerFound = false;

  pages.forEach((page, p) => {
    const lines = groupLines(page.items);
    const hdr = findPdfHeader(lines);
    let start = 0;
    if (hdr) { cols = hdr.cols; start = hdr.index + 1; headerFound = true; }
    if (!cols) return;
    for (let i = start; i < lines.length; i++) {
      const cells = assignToColumns(lines[i], cols);
      const row = KINDS.map((k) => (cells[k] || []).join(" ").trim());
      const onlyDesc = !row[map.date] && KINDS.every((k, j) => k === "desc" || k === "ignore" || !row[j]);
      rows.push(row);
      meta.push({ page: p, y: lines[i].y, h: lines[i].h, onlyDesc, descLen: row[map.desc].length });
    }
  });

  if (headerFound) {
    // widest narration line per page ≈ the column's wrap width
    const maxLen = {};
    // only first lines of transactions (they carry a date) define the wrap width
    meta.forEach((m, r) => { if (parseDate(rows[r][map.date])) maxLen[m.page] = Math.max(maxLen[m.page] || 0, m.descLen || 0); });
    const continuation = (r) => {
      const m = meta[r], prev = meta[r - 1];
      if (!m.onlyDesc || !prev || prev.page !== m.page) return false;
      return m.y - prev.y < Math.max(m.h, prev.h) * 2.2;
    };
    // Narrations hard-wrapped at a fixed width split words ("TECHNOLOG" + "IES"): glue those back.
    const joiner = (r) => {
      const prev = meta[r - 1];
      return prev && maxLen[prev.page] >= 20 && prev.descLen >= maxLen[prev.page] - 1 ? "" : " ";
    };
    const txns = rowsToTransactions(rows, map, { ...opts, continuation, joiner });
    if (txns.length) return { transactions: txns, method: "pdf-table" };
  }

  // Fallback: plain text lines
  const textLines = pages.flatMap((pg) => groupLines(pg.items).map((l) => l.items.map((i) => i.str).join(" ")));
  return { transactions: parseLines(textLines, opts), method: "pdf-lines" };
}

/** Last-resort: "12/11/2026  SWIGGY BANGALORE   540.00  12,340.55" per line. */
export function parseLines(lines, { kind = "bank" } = {}) {
  const out = [];
  let last = null;
  for (const lineRaw of lines) {
    const line = String(lineRaw).replace(/\s+/g, " ").trim();
    const date = parseDate(line);
    if (!date) {
      if (last && line && !/\d{1,3}(,\d{2,3})*\.\d{2}/.test(line) && line.length < 80 && !SKIP_DESC.test(line)) last.raw += " " + line;
      continue;
    }
    // strip leading date, optional time, and an optional second "value date"
    let rest = line.slice(matchDate(line)[1]).replace(/^\s*\d{1,2}:\d{2}(:\d{2})?/, "").trim();
    const second = matchDate(rest);
    if (second && second[0]) rest = rest.slice(second[1]).trim();
    const tokens = rest.split(" ");
    const amts = [];
    while (tokens.length) {
      let tok = tokens[tokens.length - 1];
      if (/^(cr|dr)\.?$/i.test(tok) && tokens.length > 1) { tok = tokens[tokens.length - 2] + tok; tokens.splice(-2, 2, tok); }
      const a = parseAmount(tok);
      if (!a || !/[.,]/.test(tok) && a.value > 0 && amts.length === 0 && tokens.length < 2) break;
      if (!a) break;
      amts.unshift(a); tokens.pop();
      if (amts.length >= 3) break;
    }
    const desc = tokens.join(" ").trim();
    if (!amts.length || !desc || SKIP_DESC.test(desc)) { last = null; continue; }
    let amtObj = amts[0], balance;
    if (amts.length >= 2) { balance = amts[amts.length - 1]; amtObj = amts[amts.length - 2]; }
    let type = amtObj.hint || (amtObj.negative ? (kind === "card" ? "credit" : "debit") : (kind === "card" ? "debit" : null));
    const t = { date, raw: desc, amount: amtObj.value, type, balance: balance ? balance.value : undefined };
    if (t.amount > 0) { out.push(t); last = t; }
  }
  inferTypesFromBalance(out);
  return finalize(out);
}

/* ───────────────────────── Description cleanup ───────────────────────── */

// Payment-rail tokens: removed wherever they appear.
const RAIL = new Set(["autopay", "mandate", "execute", "si", "upi", "dr", "cr", "p2a", "p2m", "p2p", "neft", "imps", "rtgs", "ach", "nach", "pos", "ecom", "pur", "purchase", "txn", "ref", "ref#", "inb", "mob", "mb", "ib", "bil", "billpay", "ft", "trf", "transfer", "vpa", "na", "null", "tp", "mmt", "wdl", "cash", "atm",
  "yesb", "ybl", "okaxis", "oksbi", "okhdfcbank", "okicici", "axl", "ibl", "apl", "paytm", "icic", "hdfc", "sbin", "utib", "kkbk", "barb", "punb", "idib", "axis", "upiintent"]);
// Connector words: a segment made only of these is skipped, but they're kept inside names.
const FILLER = new Set(["to", "by", "from", "for", "payment", "pay", "paid", "d", "c", "in", "of", "the", "and"]);
const CITY = /\s+(bangalore|bengaluru|mumbai|gurgaon|gurugram|new delhi|delhi|chennai|hyderabad|pune|kolkata|noida|ahmedabad|kochi|coimbatore|mysore|mysuru|jaipur)(\s+(in|ind|india))?$/i;

const isRail = (tok) => {
  const t = tok.toLowerCase().replace(/[.,:;#]+$/, "");
  if (!t || RAIL.has(t)) return true;
  if (/^\d+$/.test(t)) return true;                     // refs
  if (/^[a-z]{4}0[a-z0-9]{6}$/i.test(t)) return true;  // IFSC
  if (t.includes("@")) return true;                     // VPA
  if (/x{3,}/i.test(t) && /\d/.test(t)) return true;    // masked card / account
  if (/^[a-z0-9]{10,}$/i.test(t) && /\d{4,}/.test(t)) return true; // txn ids
  return false;
};
const meaningful = (seg) => seg.split(/\s+/).some((w) => !isRail(w) && !FILLER.has(w.toLowerCase()) && /[a-z]{3,}/i.test(w));
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(&/-])([a-z])/g, (m, a, b) => a + b.toUpperCase())
  .replace(/\b(Upi|Emi|Atm|Irctc|Lic|Hdfc|Icici|Sbi|Gst|Igst|Bbps|Pvr|Kfc|Hp|Dmart|Ac)\b/g, (m) => m.toUpperCase().replace("DMART", "DMart"));

const SPECIAL = [
  [/\batm\b.*\b(wdl|withdrawal|cash)\b|\bcash\s+withdrawal\b/i, "ATM cash withdrawal"],
  [/^(int\.?|interest)\s*(paid|pd|credit|cr)\b|savings?\s+interest/i, "Interest credited"],
  [/\bsalary\b|\bsal\s+cr\b/i, null], // keep employer name, handled below
  [/^(payment\s+received|bbps\s+payment\s+received|netbanking\s+transfer|payment\s+-?\s*thank\s+you)/i, "Card payment received"],
];

export function cleanDescription(raw) {
  if (!raw) return "";
  let s = String(raw).replace(/\s+/g, " ").trim();
  for (const [re, label] of SPECIAL) if (label && re.test(s)) return label;
  s = s.replace(/\((ref|txn)[^)]*\)/gi, "").trim();
  const segments = s.split(/\s*[\/|]\s*|(?<=\S)-(?=\S)|\s+-\s*|\s*-\s+/).map((p) => p.trim()).filter(Boolean);
  if (segments.length > 1) {
    const good = segments.find(meaningful);
    if (good) s = good;
  }
  const words = s.split(" ");
  const kept = words.filter((w) => !isRail(w));
  s = (kept.length ? kept : words).join(" ");
  s = s.replace(/^(to|by|from)\s+/i, "");
  s = s.replace(/\s+(in|ind)$/i, "").replace(CITY, "");
  s = s.replace(/[\s,.-]*\b(pvt|private)?\.?\s*(ltd|limited|llp)\.?$/i, "").replace(/\s+(pvt|private|priv|pr|pri|pv)\.?$/i, "");
  s = s.replace(/\s+(india|ind)$/i, (m) => (s.split(" ").length > 2 ? "" : m));
  s = s.replace(/\s{2,}/g, " ").trim();
  if (s.length > 44) s = s.slice(0, 44).replace(/\s\S*$/, "");
  if (s === s.toUpperCase() && /[A-Z]{2}/.test(s)) s = titleCase(s);
  return s || String(raw).slice(0, 44);
}

/* ───────────────────────── Categorisation ───────────────────────── */

const RULES = [
  ["food",          /\bhotel\b|\bfoods?\b|hungerbox|bilal|kitchen|bhavan|\bmess\b|canteen|juice|sweets|biryani|tiffin|idli|dosa|chaat|shawarma|cafe|bakes|swiggy(?!.*instamart)|zomato|domino|pizza|mcdonald|kfc|burger|starbucks|cafe|coffee|restaura|biryani|bakery|eatery|dhaba|hotel saravana|chai|tea\b|dunzo daily|eat ?fit|faasos|box8|haldiram/i],
  ["grocery",       /\bstores?\b(?!.*fancy)|provision|traders|super ?market|\bmart\b|vegetables?|fruits?|bigbasket|blinkit|grofers|zepto|instamart|dmart|d-mart|reliance fresh|more retail|nature.?s basket|spencer|jiomart|kirana|supermarket|grocery|milk|aavin|nandini|country delight|fresh to home|licious/i],
  ["fuel",          /petrol|fuel|indian ?oil|iocl|bharat ?petroleum|bpcl|hpcl|hindustan petroleum|shell|nayara|filling station/i],
  ["transport",     /uber|ola(cabs)?\b|rapido|metro|fastag|toll|parking|namma yatri|redbus|blusmart|auto\b|cab\b/i],
  ["travel",        /irctc|makemytrip|goibibo|cleartrip|yatra|indigo|air ?india|vistara|akasa|spicejet|airbnb|oyo|booking\.com|agoda|ixigo|hotel/i],
  ["shopping",      /fancy|textiles?|silks|tailor|footwear|amazon(?! ?prime)|flipkart|myntra|ajio|nykaa|meesho|tata ?cliq|croma|reliance digital|decathlon|ikea|lifestyle|pantaloons|westside|zara|h&m|uniqlo|lenskart|firstcry|shoppers stop/i],
  ["medical",       /apollo|pharm|medplus|netmeds|1mg|tata 1mg|pharmeasy|hospital|clinic|diagnostic|lab\b|dental|health|practo|cult\.?fit|doctor/i],
  ["subscriptions", /apple media|apple services|netflix|prime video|amazon ?prime|hotstar|disney|spotify|youtube premium|google one|icloud|apple\.com|sony ?liv|zee5|jiocinema|audible|chatgpt|openai|notion|microsoft|adobe/i],
  ["entertainment", /bookmyshow|pvr|inox|cinepolis|district|paytm insider|steam|playstation|gaming|concert|wonderla/i],
  ["utilities",     /owners ?association|association|apartment|\bmaint|electric|bescom|tneb|tangedco|msedcl|adani elec|tata power|bses|water|gas\b|indane|hp gas|bharat gas|broadband|airtel|jio|vodafone|\bvi\b|bsnl|act fibernet|hathway|recharge|dth|tata play|maintenance|society|rent\b/i],
  ["education",     /school|college|universit|udemy|coursera|byju|unacademy|tuition|exam|books?\b|kindle/i],
];

/**
 * Money that isn't spending: credit-card bill payments (already tracked per card)
 * and transfers between the two of you. Returned so the importer can untick them.
 */
export function guessTransfer(text, names = ["Vikas", "Varsha"]) {
  const t = String(text || "");
  const merchant = cleanDescription(t);
  const raw = t.replace(/paid\s+via\s+cred/gi, ""); // "PAID VIA CRED" = paid with the CRED app, still a real spend
  if (/^cred\b|card bill ••\d{4}/i.test(merchant) || /card bill ••\d{4}/i.test(t) || CARD_BILL_ROW.test(t.trim()) || /\bcred\s*club\b|credit\s*card\s*(bill|payment|pay)|\bcc\s*(bill|payment)\b|card\s*bill/i.test(raw)) return "card-bill";
  if (names.some((n) => new RegExp(`\\b${n}\\b`, "i").test(t))) return "between-you";
  return null;
}

export function guessTag(text) {
  for (const [tag, re] of RULES) if (re.test(text)) return tag;
  return null;
}

/** Map our tag to the category list of the target page. */
export function categorize(text, categories, fallback) {
  const tag = guessTag(text || "");
  const pick = (...names) => names.find((n) => categories.includes(n));
  const table = {
    food:          () => pick("Food", "Food & Dining"),
    grocery:       () => pick("Grocery", "Groceries"),
    fuel:          () => pick("Fuel", "Transport"),
    transport:     () => pick("Transport", "Travel"),
    travel:        () => pick("Travel", "Transport"),
    shopping:      () => pick("Shopping"),
    medical:       () => pick("Medical", "Healthcare"),
    subscriptions: () => pick("Subscriptions", "Entertainment"),
    entertainment: () => pick("Entertainment"),
    utilities:     () => pick("Utilities"),
    education:     () => pick("Education"),
  };
  return (tag && table[tag]?.()) || fallback || categories[categories.length - 1];
}

/* ───────────────────────── Duplicates ───────────────────────── */

const dayNum = (isoDate) => Math.floor(Date.UTC(+isoDate.slice(0, 4), +isoDate.slice(5, 7) - 1, +isoDate.slice(8, 10)) / 86400000);

/** Marks rows that match an existing record (same amount, date within ±1 day). */
export function markDuplicates(txns, existing) {
  const index = new Map();
  for (const e of existing || []) {
    const d = String(e.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const key = Math.round(Number(e.amount) * 100);
    if (!index.has(key)) index.set(key, []);
    index.get(key).push({ day: dayNum(d), description: e.description || e.source || "" });
  }
  return txns.map((t) => {
    const hits = index.get(Math.round(t.amount * 100)) || [];
    const day = dayNum(t.date);
    const match = hits.find((h) => Math.abs(h.day - day) <= 1);
    return match ? { ...t, duplicateOf: match.description || "an existing entry" } : t;
  });
}

/* ───────────────────────── Fixed-width text (e.g. HDFC "TXT" download) ───────────────────────── */

const expandTabs = (line, size = 8) => {
  let out = "";
  for (const ch of line) {
    if (ch === "\t") out += " ".repeat(size - (out.length % size));
    else out += ch;
  }
  return out;
};
const DASH_ROW = /^\s*-{3,}(\s+-{3,}){2,}\s*$/;

/** True if the text looks like a fixed-width statement (has a "----  -----  ----" ruler row). */
export function looksFixedWidth(text) {
  return String(text).split(/\r?\n/).slice(0, 400).some((l) => DASH_ROW.test(l));
}

/**
 * Columns are defined by the dash ruler under/over the header. Text segments
 * (split on 2+ spaces) are assigned by overlap; money by its right edge.
 * Page headers, "**Continue**" and the summary block are ignored because
 * continuation lines must directly follow a transaction line.
 */
export function parseFixedWidthText(text, opts = {}) {
  const lines = String(text).split(/\r?\n/).map((l) => expandTabs(l.replace(/\s+$/, "")));
  const KINDS = ["date", "desc", "debit", "credit", "amount", "balance", "type", "ignore"];
  const KI = Object.fromEntries(KINDS.map((k, i) => [k, i]));
  const rows = [], meta = [];
  let cols = null, widthDesc = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (DASH_ROW.test(line)) {
      // header is the next non-empty, non-dash line (HDFC: ruler, header, ruler)
      const header = lines.slice(i + 1, i + 3).find((l) => l.trim() && !DASH_ROW.test(l));
      if (!header) continue;
      const spans = [];
      line.replace(/-+/g, (m, at) => { spans.push({ x0: at, x1: at + m.length }); return m; });
      const labels = spans.map((s) => header.slice(s.x0, Math.max(s.x1, s.x0 + 1) + 2).trim());
      const map = mapHeader(labels);
      if (map) {
        cols = spans.map((s, j) => ({ ...s, kind: Object.entries(map).find(([, idx]) => idx === j)?.[0] || "ignore" }));
        if (!cols.some((c) => c.kind === "desc")) {
          const after = cols.find((c, j) => j > map.date && c.kind === "ignore");
          if (after) after.kind = "desc";
        }
        widthDesc = (cols.find((c) => c.kind === "desc") || { x0: 0, x1: 0 });
        widthDesc = widthDesc.x1 - widthDesc.x0;
        i = lines.indexOf(header, i) + 1;
        if (DASH_ROW.test(lines[i] || "")) i++;
        rows.push(KINDS.map(() => "")); meta.push({ blank: true }); // break continuation across pages
      }
      continue;
    }
    if (!cols) continue;
    if (!line.trim() || /\*\*continue\*\*/i.test(line) || /^\s*\*{5,}/.test(line)) {
      rows.push(KINDS.map(() => "")); meta.push({ blank: true });
      continue;
    }
    const cells = Object.fromEntries(KINDS.map((k) => [k, []]));
    line.replace(/\S+(?: \S+)*/g, (seg, at) => {
      const end = at + seg.length;
      let col;
      if (MONEY_TOKEN.test(seg)) {
        col = cols.find((c) => end > c.x0 && end <= c.x1 + 1) || cols.reduce((a, c) => (Math.abs(c.x1 - end) < Math.abs(a.x1 - end) ? c : a));
      } else {
        let best = null, bestOverlap = -1;
        for (const c of cols) {
          const ov = Math.min(end, c.x1) - Math.max(at, c.x0);
          if (ov > bestOverlap) { bestOverlap = ov; best = c; }
        }
        col = best;
      }
      cells[col.kind].push(seg);
      return seg;
    });
    const row = KINDS.map((k) => cells[k].join(" ").trim());
    rows.push(row);
    meta.push({ blank: false, descLen: row[KI.desc].length });
  }

  const continuation = (r) => r > 0 && !meta[r - 1].blank && !rows[r][KI.date];
  const joiner = (r) => (widthDesc && meta[r - 1]?.descLen >= widthDesc - 1 ? "" : " ");
  const transactions = rowsToTransactions(rows, KI, { ...opts, continuation, joiner });
  return { transactions, method: "fixed-width" };
}
