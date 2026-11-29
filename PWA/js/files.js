// Formati di file: JSON nativo (conserva le formule) e CSV (solo valori, per scambio con Excel/LibreOffice).
// Solo funzioni su testo, senza DOM: download e selezione file stanno in app.js.
import { ROWS, COLS, key, parseRef } from './coordinates.js';
import { fmt } from './engine.js';

const byPos = (a, b) => { const p = parseRef(a[0]), q = parseRef(b[0]); return p.r - q.r || p.c - q.c; };

// ---- JSON: { app, version, rows, cols, cells: { "A1": "10", "B1": "=A1*2" } } ----
export function toJSON(raw) {
  const cells = Object.fromEntries([...raw].sort(byPos));
  return JSON.stringify({ app: 'minisheet', version: 1, rows: ROWS, cols: COLS, cells }, null, 1);
}

// Ritorna { entries: [[chiave, testo]], skipped }. Lancia un errore se il file non è un foglio valido.
export function fromJSON(text) {
  const d = JSON.parse(text);
  if (!d || typeof d.cells !== 'object' || d.cells === null || Array.isArray(d.cells)) throw new Error('Formato non riconosciuto');
  const entries = []; let skipped = 0;
  for (const [k, v] of Object.entries(d.cells)) {
    const p = parseRef(k);
    if (!p || p.r < 0 || p.r >= ROWS || p.c >= COLS || !['string', 'number'].includes(typeof v)) { skipped++; continue; }
    if (String(v) !== '') entries.push([key(p.r, p.c), String(v)]);   // chiave normalizzata: "a1" -> "A1"
  }
  return { entries, skipped };
}

// ---- CSV: separatore ";" e virgola decimale (convenzione Excel/LibreOffice italiani) ----
// Esporta i VALORI calcolati, non le formule (come "Salva con nome > CSV" in Excel).
export function toCSV(sheet) {
  let maxR = -1, maxC = -1;
  for (const k of sheet.raw.keys()) { const { r, c } = parseRef(k); maxR = Math.max(maxR, r); maxC = Math.max(maxC, c); }
  const q = s => /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  const out = [];
  for (let r = 0; r <= maxR; r++) {
    const row = [];
    for (let c = 0; c <= maxC; c++) {
      const v = sheet.val(key(r, c));
      row.push(q(typeof v === 'number' ? fmt(v).replace('.', ',') : fmt(v)));
    }
    out.push(row.join(';'));
  }
  return out.join('\r\n');
}

// Riconosce da solo il separatore (; , o tab), gestisce virgolette e a-capo nei campi,
// e converte la virgola decimale ("3,14" -> "3.14") quando il separatore non è la virgola.
export function fromCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, '');
  const delim = [';', '\t', ','].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], f = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch !== '"') f += ch;
      else if (text[i + 1] === '"') { f += '"'; i++; }
      else inQ = false;
    }
    else if (ch === '"' && f === '') inQ = true;
    else if (ch === delim) { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  const entries = []; let skipped = 0;
  rows.forEach((cells, r) => cells.forEach((v, c) => {
    if (v === '') return;
    if (r >= ROWS || c >= COLS) { skipped++; return; }
    if (delim !== ',' && /^-?\d+,\d+$/.test(v)) v = v.replace(',', '.');
    entries.push([key(r, c), v]);
  }));
  return { entries, skipped };
}
