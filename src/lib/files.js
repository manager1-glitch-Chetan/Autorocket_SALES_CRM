import { services } from './claude.js';

const loaded = {};
export function loadScript(src) {
  return (loaded[src] ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = res;
    s.onerror = () => { delete loaded[src]; rej(new Error('Could not load a helper library')); };
    document.head.appendChild(s);
  }));
}
export const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
export const JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

export function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
export const csvOf = (rows) =>
  rows.map((r) => r.map((v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');

const rowsToText = (rows) => {
  if (rows.length < 2) return rows.map((r) => r.join(' ')).join('\n');
  const h = rows[0];
  return rows.slice(1).map((r) => r.map((v, i) => (v ? `${h[i] || 'Field'}: ${v}` : '')).filter(Boolean).join('; ')).join('\n\n');
};

/** Reads text out of PDF, DOCX, TXT, MD, JSON, CSV and XLSX files in the browser. */
export async function extractText(f) {
  const n = f.name.toLowerCase();
  if (/\.(txt|md|json)$/.test(n)) return await f.text();
  if (/\.csv$/.test(n)) return rowsToText(parseCSV(await f.text()));
  if (/\.xlsx?$/.test(n)) {
    await loadScript(XLSX_URL);
    const wb = window.XLSX.read(await f.arrayBuffer());
    return wb.SheetNames.map((s) => rowsToText(parseCSV(window.XLSX.utils.sheet_to_csv(wb.Sheets[s])))).join('\n\n');
  }
  if (/\.docx$/.test(n)) {
    await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js');
    return (await window.mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value;
  }
  if (/\.pdf$/.test(n)) {
    const B = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    await loadScript(B + 'pdf.min.js');
    await loadScript(B + 'pdf.worker.min.js');
    const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
    lib.GlobalWorkerOptions.workerSrc = B + 'pdf.worker.min.js';
    const pdf = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false }).promise;
    let out = '';
    for (let p = 1; p <= Math.min(pdf.numPages, 300); p++) {
      const tc = await (await pdf.getPage(p)).getTextContent();
      out += tc.items.map((i) => i.str).join(' ') + '\n\n';
    }
    return out;
  }
  throw new Error('This file type is not supported. Use PDF, DOCX, TXT, CSV or XLSX.');
}

/** Saves a file: through claude.ai downloads when available, otherwise a normal browser download. */
export async function saveFile(filename, data, toast) {
  if (services.downloads) {
    try { await services.downloads.save({ filename, data }); } catch { toast?.('The download was cancelled.'); }
    return;
  }
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch {
    if (typeof data === 'string') { try { await navigator.clipboard.writeText(data); toast?.('Copied to your clipboard instead.'); return; } catch {} }
    toast?.('File downloads are not available here.');
  }
}
