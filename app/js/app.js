'use strict';

/* Catat Uang - shared data, money, date, sheet, toast.
   Pure logic (dates, money, aggregation) is kept free of DOM so it can be
   tested in Node. See tests/logic.test.js. */

/* ------------------------------------------------------------- constants */

const K = {
  tx: 'catat_uang_tx_v2',
  quick: 'catat_uang_quick_v2',
  settings: 'catat_uang_settings_v2',
  demo: 'catat_uang_demo_v2',
  priv: 'catat_uang_private_v2'
};

const CATEGORIES = [
  { id: 'makan',     label: 'Makan & Minuman', icon: 'restaurant',        tint: 'green'  },
  { id: 'transport', label: 'Transport',       icon: 'directions_bike',   tint: 'blue'   },
  { id: 'belanja',   label: 'Belanja',         icon: 'shopping_bag',      tint: 'purple' },
  { id: 'hiburan',   label: 'Hiburan',         icon: 'movie',             tint: 'orange' },
  { id: 'pulsa',     label: 'Pulsa & Data',    icon: 'phone_iphone',      tint: 'blue'   },
  { id: 'kesehatan', label: 'Kesehatan',       icon: 'health_and_safety', tint: 'green'  },
  { id: 'tagihan',   label: 'Tagihan',         icon: 'savings',           tint: 'purple' },
  { id: 'lain',      label: 'Lainnya',         icon: 'redeem',            tint: 'orange' }
];

const INCOME_CATEGORIES = [
  { id: 'jajan',    label: 'Uang Jajan', icon: 'south_west', tint: 'green'  },
  { id: 'freelance',label: 'Freelance',  icon: 'laptop_mac',  tint: 'blue'   },
  { id: 'bonus',    label: 'Bonus',      icon: 'redeem',      tint: 'orange' },
  { id: 'lain',     label: 'Lainnya',    icon: 'add_circle',  tint: 'purple' }
];

const DEFAULT_QUICK = [
  { id: 'q1', name: 'Parkir',   icon: 'local_parking',      amount: 2000,  cat: 'transport', tint: 'blue'   },
  { id: 'q2', name: 'Kopi',     icon: 'local_cafe',         amount: 5000,  cat: 'makan',     tint: 'green'  },
  { id: 'q3', name: 'Gorengan', icon: 'fastfood',           amount: 10000, cat: 'makan',     tint: 'orange' },
  { id: 'q4', name: 'Bensin',   icon: 'local_gas_station',  amount: 20000, cat: 'transport', tint: 'purple' }
];

const DEFAULT_SETTINGS = { dailyLimit: 0, startBalance: 0, lastPeriod: '7d', name: '' };

/* -------------------------------------------------------------- storage */

function lsGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function lsSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

function lsDel(key) {
  try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
}

function uid() {
  return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function validTx(t) {
  return !!t && typeof t === 'object' &&
    typeof t.amount === 'number' && isFinite(t.amount) && t.amount >= 0 &&
    typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
    (t.type === 'in' || t.type === 'out');
}

function readTx() {
  const v = lsGet(K.tx, null);
  return Array.isArray(v) ? v.filter(validTx) : [];
}

function writeTx(list) { return lsSet(K.tx, list); }

function readQuick() {
  const v = lsGet(K.quick, null);
  /* Only a missing key means "never configured" -> seed the presets.
     An empty array is a real choice (the user deleted every preset) and must
     stay empty, otherwise the last delete silently undoes itself. */
  if (!Array.isArray(v)) return DEFAULT_QUICK.map(q => Object.assign({}, q));
  return v.filter(q => q && typeof q.name === 'string' && typeof q.amount === 'number');
}

function writeQuick(list) { return lsSet(K.quick, list); }

function readSettings() {
  return Object.assign({}, DEFAULT_SETTINGS, lsGet(K.settings, {}));
}

function writeSettings(s) { return lsSet(K.settings, s); }

function isDemo() { return lsGet(K.demo, false) === true; }
function setDemo(v) { lsSet(K.demo, !!v); }

function addTx(t) {
  const list = readTx();
  const tx = Object.assign({ id: uid(), createdAt: Date.now() }, t);
  list.push(tx);
  return writeTx(list) ? tx : null;
}

function updateTx(id, patch) {
  const list = readTx();
  const i = list.findIndex(t => t.id === id);
  if (i < 0) return null;
  list[i] = Object.assign({}, list[i], patch, { updatedAt: Date.now() });
  return writeTx(list) ? list[i] : null;
}

function removeTx(id) {
  const list = readTx();
  const i = list.findIndex(t => t.id === id);
  if (i < 0) return null;
  const removed = list.splice(i, 1)[0];
  return writeTx(list) ? removed : null;
}

function restoreTx(tx) {
  const list = readTx();
  list.push(tx);
  return writeTx(list);
}

/* --------------------------------------------------------------- dates */
/* All dates are local calendar dates as YYYY-MM-DD. No UTC anywhere. */

function toISO(d) {
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function parseISO(s) {
  const parts = String(s).split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function todayISO() { return toISO(new Date()); }

function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

function daysBetween(fromISO, toISOStr) {
  return Math.round((parseISO(toISOStr) - parseISO(fromISO)) / 86400000);
}

const _fmtDay = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long' });
const _fmtFull = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const _fmtWd = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });

function dayLabel(iso) {
  const t = todayISO();
  if (iso === t) return 'Hari ini';
  if (iso === addDays(t, -1)) return 'Kemarin';
  return _fmtDay.format(parseISO(iso));
}

function fullDate(iso) { return _fmtFull.format(parseISO(iso)); }

function periodRange(period) {
  const t = todayISO();
  if (period === 'today') return { from: t, to: t, label: 'Hari ini' };
  if (period === 'month') {
    const d = parseISO(t);
    return { from: toISO(new Date(d.getFullYear(), d.getMonth(), 1)), to: t, label: 'Bulan ini' };
  }
  return { from: addDays(t, -6), to: t, label: '7 hari terakhir' };
}

function txInRange(list, range) {
  return list.filter(t => t.date >= range.from && t.date <= range.to);
}

/* Newest first: date desc, then creation time desc. */
function sortDesc(list) {
  return list.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

/* --------------------------------------------------------------- money */

const _nf = new Intl.NumberFormat('id-ID');

function rp(n) { return 'Rp ' + _nf.format(Math.round(Math.abs(n))); }

function isPrivate() { return lsGet(K.priv, false) === true; }

function setPrivate(v) {
  lsSet(K.priv, !!v);
  document.dispatchEvent(new CustomEvent('privacy-changed'));
}

/* Single place every on-screen amount goes through. */
function money(n) { return isPrivate() ? '••••' : rp(n); }

/* 8ms of haptic on the taps that change data. Silently ignored where the
   device or browser has no vibration motor. */
function tap() {
  try {
    if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8);
  } catch (e) { /* not supported */ }
}

function amountLabel(t) {
  if (isPrivate()) return '••••';
  return (t.type === 'in' ? '+ ' : '- ') + rp(t.amount);
}

/* ------------------------------------------------------------ categories */

function catOf(type, catId) {
  const list = type === 'in' ? INCOME_CATEGORIES : CATEGORIES;
  return list.find(c => c.id === catId) || list[list.length - 1];
}

/* ------------------------------------------------------------ aggregation */

function sumOut(list) { return list.filter(t => t.type === 'out').reduce((s, t) => s + t.amount, 0); }
function sumIn(list) { return list.filter(t => t.type === 'in').reduce((s, t) => s + t.amount, 0); }

/* Sisa uang: saldo awal + semua pemasukan - semua pengeluaran.
   Ini yang ditampilkan besar di Beranda, bukan total jajan hari ini. */
function balanceOf(list, start) {
  return (Number(start) || 0) + sumIn(list) - sumOut(list);
}

function startBalance() { return Number(readSettings().startBalance) || 0; }

/* ------------------------------------------------------------------ nama */
/* Satu nama panggilan untuk sapaan Beranda. Disimpan di settings, jadi ikut
   terbawa di cadangan JSON tanpa perubahan format. */

/* Satu baris, tanpa spasi ganda. Nama panjang dipotong di batas kata supaya
   tidak pernah tersisa "Ardiansyah Saputra W". */
const NAME_MAX = 24;

function cleanName(v) {
  const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (s.length <= NAME_MAX) return s;
  const cut = s.slice(0, NAME_MAX);
  const space = cut.lastIndexOf(' ');
  return (space >= 6 ? cut.slice(0, space) : cut).trim();
}

function userName() { return cleanName(readSettings().name); }

function nameInitial(name) {
  const n = cleanName(name);
  return n ? n.charAt(0).toUpperCase() : '';
}

/* Sapaan ikut jam perangkat, bukan jam server: aplikasi ini offline. */
const GREETINGS = [
  { from: 4,  word: 'Pagi'  },
  { from: 11, word: 'Siang' },
  { from: 15, word: 'Sore'  },
  { from: 19, word: 'Malam' }
];

function greetingWord(hour) {
  const h = ((Math.floor(Number(hour)) || 0) % 24 + 24) % 24;
  let word = 'Malam';
  for (const g of GREETINGS) if (h >= g.from) word = g.word;
  return word;
}

/* "Pagi, Ardiansyah!" tanpa nama jadi "Halo!" supaya kalimatnya tetap utuh. */
function greetingText(hour, name) {
  const n = cleanName(name);
  return (n ? greetingWord(hour) + ', ' + n : 'Halo') + '!';
}

function byCategory(list) {
  const map = new Map();
  list.filter(t => t.type === 'out').forEach(t => {
    const cur = map.get(t.cat) || { cat: t.cat, total: 0, count: 0 };
    cur.total += t.amount;
    cur.count += 1;
    map.set(t.cat, cur);
  });
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

/* "Bocor Halus": share of the largest expense category in the period. */
function bocor(list) {
  const out = list.filter(t => t.type === 'out');
  const total = sumOut(out);
  const rows = byCategory(out);
  const top = rows[0] || null;
  const share = total > 0 && top ? Math.round((top.total / total) * 100) : 0;
  return { total, top, share, count: out.length };
}

/* Shared card used by Beranda (7 days) and Analitik (selected period). */
function bocorCardHTML(list) {
  const b = bocor(list);
  if (b.count === 0) {
    return emptyHTML('lightbulb', 'Belum ada pengeluaran',
      'Bocor Halus muncul setelah kamu mencatat pengeluaran.');
  }
  const cat = b.top ? catOf('out', b.top.cat) : null;
  return '<div class="stat">' +
    '<div class="stat-head">' +
      '<span class="stat-title"><span class="material-symbols-outlined ic-18">lightbulb</span>Pengeluaran terbesar</span>' +
      '<span class="badge">' + b.share + '%</span>' +
    '</div>' +
    '<div class="stat-main">' +
      '<span class="stat-big">' + money(b.top.total) + '</span>' +
      '<span class="stat-side"><span class="stat-k">porsi dari total</span>' +
      '<span class="stat-v">' + money(b.total) + '</span></span>' +
    '</div>' +
    '<div class="bar"><i style="width:' + b.share + '%"></i></div>' +
    '<div class="stat-note">' +
      (cat ? '<b>' + esc(cat.label) + '</b> menyerap ' + b.share + '% dari pengeluaranmu' : 'Belum ada kategori') +
      ' pada periode ini. Kalau bukan kebutuhan, periode berikutnya bisa dikurangi.' +
    '</div>' +
  '</div>';
}

function dayTotals(range) {
  const out = [];
  const n = daysBetween(range.from, range.to);
  for (let i = 0; i <= n; i++) {
    const iso = addDays(range.from, i);
    out.push({ iso, label: _fmtWd.format(parseISO(iso)), total: 0 });
  }
  return out;
}

function fillDayTotals(range, list) {
  const days = dayTotals(range);
  const index = new Map(days.map((d, i) => [d.iso, i]));
  list.filter(t => t.type === 'out').forEach(t => {
    const i = index.get(t.date);
    if (i !== undefined) days[i].total += t.amount;
  });
  return days;
}

/* ----------------------------------------------------------------- esc */

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/* ---------------------------------------------------------------- toast */

let _toastTimer = null;

function showToast(msg, kind, action) {
  const el = document.getElementById('toast');
  if (!el) return;
  const icon = kind === 'err' ? 'error' : kind === 'warn' ? 'warning' : 'check_circle';
  let html = '<span class="material-symbols-outlined">' + icon + '</span>' +
    '<span>' + esc(msg) + '</span>';
  if (action) {
    html += '<button type="button" class="toast-act" id="toast-act">' + esc(action.label) + '</button>';
  }
  el.className = 'toast on' + (kind ? ' ' + kind : '');
  el.innerHTML = html;
  if (action) {
    document.getElementById('toast-act').onclick = () => {
      hideToast();
      action.fn();
    };
  }
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(hideToast, action ? 6000 : 2600);
}

function hideToast() {
  const el = document.getElementById('toast');
  if (el) el.classList.remove('on');
  clearTimeout(_toastTimer);
}

/* --------------------------------------------------------------- sheets */
/* Every overlay is a .sheet-overlay. Not open = visibility:hidden, so it is
   out of the tab order. Open adds focus trap, Esc, backdrop click. */

let _sheetStack = [];

function openSheet(id) {
  const ov = document.getElementById(id);
  if (!ov || ov.classList.contains('open')) return;
  ov.classList.add('open');
  ov.setAttribute('aria-hidden', 'false');
  document.body.classList.add('locked');
  _sheetStack.push({ ov, prev: document.activeElement });
  const first = ov.querySelector('[data-autofocus]') ||
    ov.querySelector('button, [href], input, select, textarea');
  if (first) first.focus();
}

function closeSheet(id) {
  const idx = id
    ? _sheetStack.findIndex(s => s.ov.id === id)
    : _sheetStack.length - 1;
  if (idx < 0) return;
  const entry = _sheetStack.splice(idx, 1)[0];
  entry.ov.classList.remove('open');
  entry.ov.setAttribute('aria-hidden', 'true');
  if (_sheetStack.length === 0) document.body.classList.remove('locked');
  if (entry.prev && typeof entry.prev.focus === 'function') entry.prev.focus();
}

function closeAllSheets() {
  while (_sheetStack.length) closeSheet();
}

/* Drag the grab handle down to dismiss. Handle-only on purpose: dragging the
   body would fight the sheet's own scrolling. Below the threshold the sheet
   springs back through its normal CSS transition. */
let _springRAF = 0;

/* Critically damped spring: no overshoot, so the sheet never lifts off the
   bottom edge and exposes the page behind it. k sets how quick it settles. */
function springBack(sheet, from, v0) {
  cancelAnimationFrame(_springRAF);
  let x = from;
  let v = v0;
  let last = performance.now();
  sheet.style.transition = 'none';
  const k = 260;
  const c = 2 * Math.sqrt(k);
  const step = now => {
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
    last = now;
    v += (-k * x - c * v) * dt;
    x += v * dt;
    if (x <= 0.4 && Math.abs(v) < 12) {
      sheet.style.transform = '';
      sheet.style.transition = '';
      return;
    }
    sheet.style.transform = 'translateY(' + Math.max(0, x).toFixed(2) + 'px)';
    _springRAF = requestAnimationFrame(step);
  };
  _springRAF = requestAnimationFrame(step);
}

function enableSheetDrag(ov) {
  const sheet = ov.querySelector('.sheet');
  if (!sheet || sheet.dataset.dragReady) return;
  sheet.dataset.dragReady = '1';

  let startY = 0;
  let dy = 0;
  let t0 = 0;
  let dragging = false;

  sheet.addEventListener('pointerdown', e => {
    if (!e.target.closest('.sheet-handle')) return;
    /* Also stops the browser from starting a text selection on the way down. */
    e.preventDefault();
    cancelAnimationFrame(_springRAF);
    dragging = true;
    startY = e.clientY;
    dy = 0;
    t0 = performance.now();
    sheet.style.transition = 'none';
    ov.style.transition = 'none';
    /* Without this the drag highlights text on the way down. */
    document.body.style.userSelect = 'none';
    if (sheet.setPointerCapture) sheet.setPointerCapture(e.pointerId);
  });

  sheet.addEventListener('pointermove', e => {
    if (!dragging) return;
    dy = Math.max(0, e.clientY - startY);
    sheet.style.transform = 'translateY(' + dy + 'px)';
    ov.style.opacity = String(Math.max(0.12, 1 - dy / 420));
    /* Belt and braces: some engines still highlight text under the cursor
       even with user-select: none during an active drag. */
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) sel.removeAllRanges();
  });

  const end = () => {
    if (!dragging) return;
    dragging = false;
    const speed = dy / Math.max(1, performance.now() - t0);
    document.body.style.userSelect = '';
    ov.style.transition = '';
    ov.style.opacity = '';
    if (dy > 90 || speed > 0.45) {
      sheet.style.transition = '';
      sheet.style.transform = '';
      closeSheet(ov.id);
    } else if (dy > 0) {
      springBack(sheet, dy, speed * 1000);
    } else {
      sheet.style.transition = '';
      sheet.style.transform = '';
    }
  };

  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);
}

Array.prototype.forEach.call(
  document.querySelectorAll('.sheet-overlay'),
  enableSheetDrag
);

function trapTab(e) {
  if (_sheetStack.length === 0 || e.key !== 'Tab') return;
  const ov = _sheetStack[_sheetStack.length - 1].ov;
  const nodes = Array.from(ov.querySelectorAll(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )).filter(n => n.offsetParent !== null || n === document.activeElement);
  if (nodes.length === 0) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && _sheetStack.length) { e.preventDefault(); closeSheet(); return; }
  trapTab(e);
});

document.addEventListener('click', e => {
  const closer = e.target.closest('[data-close]');
  if (closer) { e.preventDefault(); closeSheet(closer.getAttribute('data-close')); return; }
  const ov = e.target.closest('.sheet-overlay');
  if (ov && e.target === ov) closeSheet(ov.id);
});

/* ------------------------------------------------------------ row render */

function txRowHTML(t, opts) {
  const o = opts || {};
  const c = catOf(t.type, t.cat);
  const title = t.note && t.note.trim() ? t.note.trim() : c.label;
  const subBits = [];
  if (o.showDate) subBits.push(dayLabel(t.date));
  if (t.note && t.note.trim()) subBits.push(c.label);
  if (subBits.length === 0) subBits.push(c.label);
  return '<button type="button" class="tx" data-tx="' + esc(t.id) + '">' +
    '<span class="tile t-' + c.tint + '"><span class="material-symbols-outlined ic-20">' + c.icon + '</span></span>' +
    '<span class="tx-body">' +
      '<span class="tx-t">' + esc(title) + '</span>' +
      '<span class="tx-s">' + esc(subBits.join(' · ')) + '</span>' +
    '</span>' +
    '<span class="tx-r">' +
      '<span class="amt' + (t.type === 'in' ? ' in' : '') + '">' + amountLabel(t) + '</span>' +
      (o.showTime && t.createdAt ? '<span class="tx-time">' + new Date(t.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '</span>' : '') +
    '</span>' +
  '</button>';
}

function emptyHTML(icon, title, sub, action) {
  return '<div class="empty">' +
    '<span class="empty-ic"><span class="material-symbols-outlined">' + icon + '</span></span>' +
    '<span class="empty-t">' + esc(title) + '</span>' +
    '<span class="empty-s">' + esc(sub) + '</span>' +
    (action || '') +
  '</div>';
}

/* ------------------------------------------------------------ demo data */

function sampleTransactions() {
  const t = todayISO();
  const rows = [
    { type: 'out', amount: 5000,  cat: 'makan',     note: 'Kopi susu',        date: t },
    { type: 'out', amount: 10000, cat: 'makan',     note: 'Gorengan sore',    date: t },
    { type: 'out', amount: 3000,  cat: 'transport', note: 'Parkir motor',     date: addDays(t, -1) },
    { type: 'out', amount: 15000, cat: 'belanja',   note: 'Alat tulis',       date: addDays(t, -2) },
    { type: 'in',  amount: 50000, cat: 'jajan',     note: 'Uang jajan minggu',date: addDays(t, -2) },
    { type: 'out', amount: 7000,  cat: 'hiburan',   note: 'Nonton bioskop',   date: addDays(t, -4) },
    { type: 'out', amount: 4000,  cat: 'pulsa',     note: 'Isi pulsa',        date: addDays(t, -5) }
  ];
  return rows.map((r, i) => Object.assign({ id: 'demo' + i, createdAt: Date.now() - i * 3600000 }, r));
}

function loadDemo() {
  if (readTx().length > 0) return false;
  if (!writeTx(sampleTransactions())) return false;
  setDemo(true);
  return true;
}

function clearAllData() {
  lsDel(K.tx);
  lsDel(K.demo);
}

/* ------------------------------------------------------------ install UI */

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}

function renderInstallCard() {
  const card = document.getElementById('install-card');
  if (!card) return;
  if (isStandalone()) { card.classList.add('hidden'); return; }
  const deferred = window._deferredPrompt;
  if (deferred) {
    card.classList.remove('hidden');
    const btn = document.getElementById('install-btn');
    if (btn) btn.onclick = async () => {
      deferred.prompt();
      const res = await deferred.userChoice;
      if (res && res.outcome === 'accepted') showToast('Aplikasi dipasang');
      window._deferredPrompt = null;
      card.classList.add('hidden');
    };
  } else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    card.classList.remove('hidden');
    const btn = document.getElementById('install-btn');
    if (btn) btn.classList.add('hidden');
    const hint = document.getElementById('install-hint');
    if (hint) hint.hidden = false;
  } else {
    card.classList.add('hidden');
  }
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  window._deferredPrompt = e;
  renderInstallCard();
});
