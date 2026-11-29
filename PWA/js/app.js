// UI: griglia virtualizzata (solo le celle visibili esistono nel DOM), tastiera, barra formula.
import { ROWS, COLS, colName, key } from './coordinates.js';
import { Sheet, fmt } from './engine.js';
import { toJSON, fromJSON, toCSV, fromCSV } from './files.js';

const W = 90, H = 26;                       // devono coincidere con style.css
const $ = id => document.getElementById(id);
const vp = $('vp'), cells = $('cells'), ed = $('editor'), fb = $('fbar'), addr = $('addr');
const sh = new Sheet();
let sel = { r: 0, c: 0 }, editing = false, raf = 0, saveT = 0;

try { sh.load(JSON.parse(localStorage.getItem('mini-sheet') || '[]')); } catch { }
const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('mini-sheet', JSON.stringify([...sh.raw])); } catch { } }, 300); };
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

$('layer').style.cssText = `width:${COLS * W}px;height:${ROWS * H}px`;
$('chi').style.width = COLS * W + 'px'; $('rhi').style.height = ROWS * H + 'px';
$('chi').innerHTML = Array.from({ length: COLS }, (_, c) => `<div class="hd" style="left:${c * W}px;width:${W}px">${colName(c)}</div>`).join('');
$('rhi').innerHTML = Array.from({ length: ROWS }, (_, r) => `<div class="hd" style="top:${r * H}px">${r + 1}</div>`).join('');

// VIRTUALIZZAZIONE: calcola la finestra visibile (+2 celle di margine) e ridisegna solo quella.
function render() {
  const x = vp.scrollLeft, y = vp.scrollTop;
  const vw = vp.clientWidth || innerWidth, vh = vp.clientHeight || innerHeight;  // fallback se il layout non è ancora pronto
  const c0 = Math.max(0, Math.floor(x / W) - 2), c1 = Math.min(COLS - 1, Math.ceil((x + vw) / W) + 2);
  const r0 = Math.max(0, Math.floor(y / H) - 2), r1 = Math.min(ROWS - 1, Math.ceil((y + vh) / H) + 2);
  let h = '';
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const v = sh.val(key(r, c));   // valutazione lazy: si ricalcolano solo le celle visibili invalidate
    const cls = typeof v === 'number' ? 'num' : typeof v === 'object' ? 'err' : '';
    h += `<div class="cell ${cls}${r === sel.r && c === sel.c ? ' sel' : ''}" style="left:${c * W}px;top:${r * H}px" data-r="${r}" data-c="${c}">${esc(fmt(v))}</div>`;
  }
  cells.innerHTML = h;
}
const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
vp.addEventListener('scroll', () => {
  $('chi').style.transform = `translateX(${-vp.scrollLeft}px)`;
  $('rhi').style.transform = `translateY(${-vp.scrollTop}px)`;
  schedule();
}, { passive: true });
new ResizeObserver(schedule).observe(vp);  // ridisegna quando cambia la dimensione (CSS caricato, rotazione, resize)
addEventListener('load', schedule);

function select(r, c) {
  if (editing) commit();
  $('chi').children[sel.c].classList.remove('cur'); $('rhi').children[sel.r].classList.remove('cur');
  sel = { r: Math.max(0, Math.min(ROWS - 1, r)), c: Math.max(0, Math.min(COLS - 1, c)) };
  $('chi').children[sel.c].classList.add('cur'); $('rhi').children[sel.r].classList.add('cur');
  addr.textContent = key(sel.r, sel.c); fb.value = sh.getRaw(key(sel.r, sel.c));
  const l = sel.c * W, t = sel.r * H;   // porta la cella nel viewport
  if (l < vp.scrollLeft) vp.scrollLeft = l; else if (l + W > vp.scrollLeft + vp.clientWidth) vp.scrollLeft = l + W - vp.clientWidth;
  if (t < vp.scrollTop) vp.scrollTop = t; else if (t + H > vp.scrollTop + vp.clientHeight) vp.scrollTop = t + H - vp.clientHeight;
  render();
}
function setCell(k, v) { sh.set(k, v); persist(); schedule(); }
function startEdit(initial) {
  editing = true; Object.assign(ed.style, { display: 'block', left: sel.c * W + 'px', top: sel.r * H + 'px' });
  ed.value = initial ?? sh.getRaw(key(sel.r, sel.c)); fb.value = ed.value; ed.focus();
}
function commit() { if (!editing) return; editing = false; ed.style.display = 'none'; setCell(key(sel.r, sel.c), ed.value); }

cells.addEventListener('click', e => { const d = e.target.closest('.cell'); if (d) { vp.focus(); select(+d.dataset.r, +d.dataset.c); } });
cells.addEventListener('dblclick', e => { if (e.target.closest('.cell')) startEdit(); });
vp.addEventListener('keydown', e => {
  if (editing) return;
  const pg = Math.max(1, Math.floor(vp.clientHeight / H) - 1), { r, c } = sel;
  const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0], PageUp: [-pg, 0], PageDown: [pg, 0] }[e.key];
  if (e.key === 'Tab') { e.preventDefault(); select(r, c + (e.shiftKey ? -1 : 1)); }
  else if (mv) { e.preventDefault(); select(r + mv[0], c + mv[1]); }
  else if (e.key === 'F2') { e.preventDefault(); startEdit(); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { setCell(key(r, c), ''); fb.value = ''; }
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); startEdit(e.key); }
});
ed.addEventListener('input', () => fb.value = ed.value);
ed.addEventListener('blur', () => commit());
ed.addEventListener('keydown', e => {
  e.stopPropagation();   // altrimenti l'evento risale a #vp e muove la selezione una seconda volta
  const { r, c } = sel;
  if (e.key === 'Enter') { e.preventDefault(); select(r + 1, c); vp.focus(); }
  else if (e.key === 'Tab') { e.preventDefault(); select(r, c + (e.shiftKey ? -1 : 1)); vp.focus(); }
  else if (e.key === 'Escape') { editing = false; ed.style.display = 'none'; fb.value = sh.getRaw(key(r, c)); vp.focus(); }
});
fb.addEventListener('keydown', e => {
  if (e.key === 'Enter') { setCell(key(sel.r, sel.c), fb.value); select(sel.r + 1, sel.c); vp.focus(); }
});

// FILE: nuovo / apri / salva (.json, con formule) / esporta CSV (solo valori). La logica dei formati è in files.js.
let fileName = 'foglio';
const MAX_BYTES = 5e6, fileIn = $('fileIn'), menu = $('fileMenu');

function toast(msg, ok = true) {
  const d = document.createElement('div');
  d.className = `alert alert-${ok ? 'success' : 'danger'} position-fixed bottom-0 py-2 px-3 mb-3 shadow`;
  d.style.cssText = 'left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;z-index:2000';
  d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 3500);
}
function download(name, parts, type) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob(parts, { type }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast('Scaricato: ' + name);
}
const refresh = () => { vp.scrollTo(0, 0); select(0, 0); };   // dopo nuovo/apri: torna ad A1 e ridisegna

function newSheet() {
  if (sh.raw.size && !confirm('Cancellare il foglio corrente?')) return;
  sh.clear(); persist(); fileName = 'foglio'; refresh();
}
function saveJSON() { if (editing) commit(); download(fileName + '.json', [toJSON(sh.raw)], 'application/json'); }
function exportCSV() { if (editing) commit(); download(fileName + '.csv', ['﻿', toCSV(sh)], 'text/csv;charset=utf-8'); }  // BOM: Excel riconosce UTF-8

async function openFile(file) {
  if (!file) return;
  if (file.size > MAX_BYTES) return toast('File troppo grande (max 5 MB)', false);
  try {
    const text = (await file.text()).replace(/^﻿/, '');
    const isJson = /\.json$/i.test(file.name) || (!/\.(csv|tsv|txt)$/i.test(file.name) && text.trimStart()[0] === '{');
    const { entries, skipped } = isJson ? fromJSON(text) : fromCSV(text);   // se il file è invalido lancia qui, prima di toccare il foglio
    if (sh.raw.size && !confirm('Il foglio corrente sarà sostituito. Continuare?')) return;
    sh.load(entries); persist(); fileName = file.name.replace(/\.[^.]*$/, '') || 'foglio'; refresh();
    toast(`Aperto ${file.name}: ${entries.length} celle` + (skipped ? ` (${skipped} fuori griglia ignorate)` : ''));
  } catch { toast('File non valido o non leggibile', false); }
}

const actions = { new: newSheet, open: () => fileIn.click(), save: saveJSON, csv: exportCSV };
$('fileBtn').onclick = e => { e.stopPropagation(); menu.classList.toggle('show'); };
menu.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { menu.classList.remove('show'); vp.focus(); actions[b.dataset.act](); } });   // focus alla griglia: si può continuare a scrivere
addEventListener('click', () => menu.classList.remove('show'));
fileIn.addEventListener('change', () => { openFile(fileIn.files[0]); fileIn.value = ''; });   // reset: permette di riaprire lo stesso file
// Scorciatoie in fase di cattura: funzionano anche mentre si modifica una cella (l'editor ferma la propagazione).
addEventListener('keydown', e => {
  if (e.key === 'Escape') menu.classList.remove('show');
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;   // altKey escluso: AltGr = Ctrl+Alt su Windows
  const k = e.key.toLowerCase();
  if (k === 's') { e.preventDefault(); saveJSON(); }
  else if (k === 'o') { e.preventDefault(); fileIn.click(); }
}, true);

// PWA: registrazione SW (percorso relativo!) e pulsante di installazione
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
let deferred; const ib = $('install');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; ib.classList.remove('d-none'); });
ib.onclick = () => { deferred?.prompt(); ib.classList.add('d-none'); };

select(0, 0); vp.focus();
