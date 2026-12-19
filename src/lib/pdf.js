/**
 * HTML statement → real, multi-page A4 PDF, entirely in the browser.
 * Renders the HTML in a hidden fixed-width iframe (so phone and desktop produce the
 * same document), rasterises with html2canvas, and slices pages at blank rows so
 * table rows are not cut in half.
 */
export const PRINT_WIDTH = 720; // px — the statement templates are designed for ≤680px

const HIDE_CHROME_CSS = `.no-print{display:none!important}html,body{background:#fff!important}`;

export function withViewerCss(html) {
  const tag = `<style data-vv-viewer>${HIDE_CHROME_CSS}</style>`;
  return html.includes("</head>") ? html.replace("</head>", `${tag}</head>`) : tag + html;
}

function loadIntoIframe(html, width) {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:1200px;border:0;opacity:0;pointer-events:none;`;
    iframe.onload = async () => {
      try {
        const doc = iframe.contentDocument;
        // Wait for web fonts (templates @import Google Fonts) but never hang on them.
        await Promise.race([doc.fonts?.ready, new Promise((r) => setTimeout(r, 2500))]);
        await new Promise((r) => setTimeout(r, 60));
        iframe.style.height = `${doc.documentElement.scrollHeight}px`;
        resolve(iframe);
      } catch (e) { reject(e); }
    };
    iframe.onerror = reject;
    iframe.srcdoc = withViewerCss(html);
    document.body.appendChild(iframe);
  });
}

/** Find a y (canvas px) near `ideal` where the whole row is one flat colour. */
function findCleanBreak(ctx, width, ideal, minY) {
  const band = Math.max(1, ideal - minY);
  const top = Math.max(minY, ideal - band);
  let data;
  try { data = ctx.getImageData(0, top, width, ideal - top).data; } catch { return ideal; }
  const rowLen = width * 4;
  for (let y = ideal - top - 1; y >= 0; y--) {
    const o = y * rowLen;
    const r0 = data[o], g0 = data[o + 1], b0 = data[o + 2];
    let clean = true;
    for (let x = 4; x < rowLen; x += 8) { // sample every other pixel
      if (Math.abs(data[o + x] - r0) > 6 || Math.abs(data[o + x + 1] - g0) > 6 || Math.abs(data[o + x + 2] - b0) > 6) { clean = false; break; }
    }
    if (clean) return top + y;
  }
  return ideal;
}

export async function htmlToPdfBlob(html) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const iframe = await loadIntoIframe(html, PRINT_WIDTH);
  try {
    const doc = iframe.contentDocument;
    const target = doc.body;
    const h = doc.documentElement.scrollHeight;
    // Keep total canvas area under ~16M px (iOS Safari limit) while staying crisp.
    const scale = Math.max(1, Math.min(2, Math.sqrt(16_000_000 / (PRINT_WIDTH * h))));
    const canvas = await html2canvas(target, {
      scale, useCORS: true, backgroundColor: "#ffffff",
      windowWidth: PRINT_WIDTH, width: PRINT_WIDTH, height: h, logging: false,
    });

    const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const pxPerPt = canvas.width / pageW;
    const pagePx = Math.floor(pageH * pxPerPt);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    let y = 0, first = true;
    while (y < canvas.height - 2) {
      let end = Math.min(canvas.height, y + pagePx);
      if (end < canvas.height) end = findCleanBreak(ctx, canvas.width, end, y + Math.floor(pagePx * 0.7));
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = end - y;
      slice.getContext("2d").drawImage(canvas, 0, y, canvas.width, end - y, 0, 0, canvas.width, end - y);
      if (!first) pdf.addPage();
      pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pageW, (end - y) / pxPerPt, undefined, "FAST");
      first = false;
      y = end;
    }
    return pdf.output("blob");
  } finally {
    iframe.remove();
  }
}

export function canShareFiles() {
  try {
    return typeof navigator !== "undefined" && !!navigator.canShare &&
      navigator.canShare({ files: [new File([""], "x.pdf", { type: "application/pdf" })] });
  } catch { return false; }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function shareBlob(blob, filename, title) {
  const file = new File([blob], filename, { type: "application/pdf" });
  await navigator.share({ files: [file], title, text: title });
}
