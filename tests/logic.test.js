/* Pure-logic tests for app/js/app.js. Run: node tests/logic.test.js
   The file is executed inside a vm sandbox with browser stubs so the same
   source that ships in the browser is what gets tested. */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const store = new Map();

const sandbox = {
  console, Intl, Date, Math, JSON, Number, String, Array, Object, Map, Set,
  isNaN, isFinite, parseInt, parseFloat, Boolean, RegExp, Error,
  setTimeout, clearTimeout,
  localStorage: {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); },
    clear: () => { store.clear(); }
  },
  document: {
    addEventListener() {},
    dispatchEvent() {},
    getElementById: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, click() {}, remove() {} })
  },
  window: { addEventListener() {}, matchMedia: () => ({ matches: false }) },
  navigator: {},
  location: { href: '', search: '', hash: '' },
  CustomEvent: class CustomEvent {
    constructor(type, init) { this.type = type; this.detail = init && init.detail; }
  }
};

vm.createContext(sandbox);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'app', 'js', 'app.js'), 'utf8'),
  sandbox,
  { filename: 'app.js' }
);

const g = expr => vm.runInContext(expr, sandbox);

/* ------------------------------------------------------------------ harness */

let pass = 0;
let fail = 0;

function t(name, fn) {
  try {
    fn();
    pass++;
    console.log('ok   ' + name);
  } catch (e) {
    fail++;
    console.log('FAIL ' + name + '\n     ' + e.message);
  }
}

function eq(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error((msg ? msg + ': ' : '') +
      'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
  }
}

function ok(value, msg) {
  if (!value) throw new Error(msg || 'expected truthy');
}

const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

/* -------------------------------------------------------------------- dates */

t('todayISO has local YYYY-MM-DD shape', () => {
  eq(g('todayISO()'), iso(new Date()));
});

t('parseISO/toISO roundtrip keeps the same calendar day', () => {
  eq(g('toISO(parseISO("2026-02-01"))'), '2026-02-01');
  eq(g('toISO(parseISO("2026-12-31"))'), '2026-12-31');
});

t('addDays crosses month and year boundaries', () => {
  eq(g('addDays("2026-01-31", 1)'), '2026-02-01');
  eq(g('addDays("2026-03-01", -1)'), '2026-02-28');
  eq(g('addDays("2026-12-31", 1)'), '2027-01-01');
});

t('daysBetween counts whole days', () => {
  eq(g('daysBetween("2026-11-01", "2026-11-08")'), 7);
  eq(g('daysBetween("2026-11-08", "2026-11-01")'), -7);
});

t('dayLabel says Hari ini / Kemarin / tanggal panjang', () => {
  const now = new Date();
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const older = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 40);
  eq(g('dayLabel(' + JSON.stringify(iso(now)) + ')'), 'Hari ini');
  eq(g('dayLabel(' + JSON.stringify(iso(yest)) + ')'), 'Kemarin');
  const label = g('dayLabel(' + JSON.stringify(iso(older)) + ')');
  ok(label !== 'Hari ini' && label !== 'Kemarin', 'older date got ' + label);
  ok(/^\d{1,2} \w+$/.test(label), 'expected "24 Mei"-style label, got ' + label);
});

t('periodRange today/7d/month are consistent', () => {
  const today = g('todayISO()');
  eq(g('periodRange("today").from'), today);
  eq(g('periodRange("today").to'), today);
  eq(g('periodRange("7d").to'), today);
  eq(g('periodRange("7d").from'), g('addDays(todayISO(), -6)'));
  eq(g('daysBetween(periodRange("7d").from, periodRange("7d").to)'), 6);
  const from = g('periodRange("month").from');
  ok(/^\d{4}-\d{2}-01$/.test(from), 'month starts on day 1, got ' + from);
});

t('periodRange month ends today, not month end', () => {
  eq(g('periodRange("month").to'), g('todayISO()'));
});

/* -------------------------------------------------------------------- money */

t('rp formats with id-ID grouping', () => {
  eq(g('rp(0)'), 'Rp 0');
  eq(g('rp(1000)'), 'Rp 1.000');
  eq(g('rp(1500000)'), 'Rp 1.500.000');
  eq(g('rp(-5000)'), 'Rp 5.000');
});

t('money hides every amount while privacy is on', () => {
  eq(g('money(15000)'), 'Rp 15.000');
  g('setPrivate(true)');
  eq(g('money(15000)'), '••••');
  eq(g('amountLabel({type:"out", amount:5000})'), '••••');
  g('setPrivate(false)');
  eq(g('amountLabel({type:"out", amount:5000})'), '- Rp 5.000');
  eq(g('amountLabel({type:"in", amount:5000})'), '+ Rp 5.000');
});

/* --------------------------------------------------------------------- esc */

t('esc neutralises tags and attribute breakouts', () => {
  const out = g('esc(\'<img src=x onerror="alert(1)">\')');
  ok(!out.includes('<'), 'raw < survived: ' + out);
  ok(out.includes('&lt;'), 'no entity produced: ' + out);
  ok(!g('esc(\'" onmouseover="x\')').includes('"'), 'raw quote survived');
  ok(!g("esc(\"it's\")").includes("'"), 'raw apostrophe survived');
});

/* ---------------------------------------------------------- transactions */

function clearAll() {
  store.delete('catat_uang_tx_v2');
  store.delete('catat_uang_demo_v2');
  store.delete('catat_uang_private_v2');
}

t('readTx drops malformed rows', () => {
  clearAll();
  store.set('catat_uang_tx_v2', JSON.stringify([
    { id: 'a', type: 'out', amount: 5000, cat: 'makan', date: '2026-11-21', note: 'ok' },
    { id: 'b', type: 'out', amount: '5000', cat: 'makan', date: '2026-11-21' },
    { id: 'c', type: 'out', amount: 5000, cat: 'makan', date: '21-11-2026' },
    { id: 'd', type: 'other', amount: 5000, cat: 'makan', date: '2026-11-21' },
    null,
    'junk'
  ]));
  eq(g('readTx().length'), 1, 'valid rows kept');
  eq(g('readTx()[0].id'), 'a');
  clearAll();
});

t('readTx survives broken JSON', () => {
  clearAll();
  store.set('catat_uang_tx_v2', '{not json');
  eq(g('readTx().length'), 0);
  clearAll();
});

t('addTx/updateTx/removeTx roundtrip', () => {
  clearAll();
  const id = g('addTx({type:"out", amount:7000, cat:"makan", date:"2026-11-21", note:"kopi"}).id');
  ok(id, 'id assigned');
  eq(g('readTx().length'), 1);
  g('updateTx(' + JSON.stringify(id) + ', {amount: 9000})');
  eq(g('readTx()[0].amount'), 9000);
  eq(g('readTx()[0].note'), 'kopi', 'patch keeps untouched fields');
  const removed = g('removeTx(' + JSON.stringify(id) + ')');
  ok(removed, 'remove returns the row');
  eq(g('readTx().length'), 0);
  eq(g('removeTx("missing")'), null, 'unknown id returns null');
  clearAll();
});

t('quick list falls back to the four presets', () => {
  store.delete('catat_uang_quick_v2');
  eq(g('readQuick().length'), 4);
  eq(g('readQuick()[0].name'), 'Parkir');
  g('writeQuick([{id:"x", name:"Es", amount:3000, cat:"makan"}])');
  eq(g('readQuick().length'), 1);
  store.delete('catat_uang_quick_v2');
});

/* Deleting every preset is a real choice; an empty list must survive the
   round trip instead of resurrecting the defaults. */
t('quick list stays empty after the last preset is deleted', () => {
  store.delete('catat_uang_quick_v2');
  eq(g('readQuick().length'), 4, 'starts from presets');
  g('writeQuick([])');
  eq(g('readQuick().length'), 0, 'empty list is kept, not re-seeded');
  eq(g('readQuick().filter(q => q.id).length'), 0);
  /* A corrupt value still falls back, so the home screen never breaks. */
  store.set('catat_uang_quick_v2', '{"not":"an array"}');
  eq(g('readQuick().length'), 4, 'non-array value re-seeds');
  store.delete('catat_uang_quick_v2');
});

/* ------------------------------------------------------------- aggregation */

const rows = [
  { type: 'out', amount: 10000, cat: 'makan',     date: '2026-11-20' },
  { type: 'out', amount: 30000, cat: 'makan',     date: '2026-11-21' },
  { type: 'out', amount: 20000, cat: 'transport', date: '2026-11-21' },
  { type: 'in',  amount: 50000, cat: 'jajan',     date: '2026-11-21' },
  { type: 'out', amount: 4000,  cat: 'makan',     date: '2026-11-01' }
];

t('sumOut/sumIn split by type', () => {
  eq(g('sumOut')(rows), 64000);
  eq(g('sumIn')(rows), 50000);
});

/* The big number on Beranda: income minus spending, all time. */
t('balanceOf is income minus spending across every date', () => {
  eq(g('balanceOf')(rows), -14000);
  eq(g('balanceOf')([]), 0);
  eq(g('balanceOf')([
    { type: 'in',  amount: 203000, date: '2026-12-05' },
    { type: 'out', amount: 50000,  date: '2026-12-05' }
  ]), 153000, 'add 203rb then spend 50rb leaves 153rb');
  eq(g('balanceOf')([
    { type: 'in',  amount: 10000, date: '2026-12-05' },
    { type: 'out', amount: 25000, date: '2026-12-05' }
  ]), -15000, 'overspending goes negative, not clamped');
});

t('byCategory sums only expenses and sorts descending', () => {
  const cats = g('byCategory')(rows);
  eq(cats.length, 2);
  eq(cats[0].cat, 'makan');
  eq(cats[0].total, 44000);
  eq(cats[0].count, 3);
  eq(cats[1].cat, 'transport');
});

t('bocor reports the largest category share', () => {
  const b = g('bocor')(rows.filter(r => r.date >= '2026-11-20'));
  eq(b.total, 60000);
  eq(b.top.cat, 'makan');
  eq(b.share, 67, '40000/60000 rounded');
  eq(b.count, 3);
});

t('bocor of an empty period is safe', () => {
  const b = g('bocor')([]);
  eq(b.total, 0);
  eq(b.share, 0);
  eq(b.top, null);
  ok(g('bocorCardHTML')([]).includes('Belum ada pengeluaran'), 'empty card shown');
});

t('txInRange filters by ISO string comparison', () => {
  const r = g('periodRange("7d")');
  const inRange = g('txInRange')(rows, r);
  ok(inRange.every(x => x.date >= r.from && x.date <= r.to));
  eq(g('txInRange')(rows, { from: '2026-11-01', to: '2026-11-01' }).length, 1);
});

t('sortDesc orders by date then newest created', () => {
  const list = [
    { date: '2026-11-20', createdAt: 2 },
    { date: '2026-11-21', createdAt: 1 },
    { date: '2026-11-21', createdAt: 3 },
    { date: '2026-11-19', createdAt: 9 }
  ];
  const sorted = g('sortDesc')(list);
  eq(sorted.map(x => x.createdAt).join(','), '3,1,2,9');
});

t('fillDayTotals buckets expenses per day', () => {
  const range = { from: '2026-11-19', to: '2026-11-21' };
  const days = g('fillDayTotals')(range, rows);
  eq(days.length, 3);
  eq(days[0].total, 0);
  eq(days[1].total, 10000, 'only the 20th expense lands here');
  eq(days[2].total, 50000, 'income is excluded');
});

/* --------------------------------------------------------------- categories */

t('every category has an icon and no colour field', () => {
  const all = g('CATEGORIES').concat(g('INCOME_CATEGORIES'));
  ok(all.length >= 12, 'enough categories');
  all.forEach(c => {
    ok(c.id && c.label && c.icon, 'fields on ' + JSON.stringify(c.id));
    ok(/^[a-z_]+$/.test(c.icon), 'icon name ' + c.icon);
    /* The dark redesign keeps every icon tile neutral; a leftover tint field
       would be dead data pretending to be a feature. */
    ok(!('tint' in c), 'unexpected tint on ' + c.id);
  });
});
t('catOf falls back instead of returning undefined', () => {
  eq(g('catOf("out", "tidak-ada")').id, 'lain');
  eq(g('catOf("in", "tidak-ada")').id, 'lain');
  eq(g('catOf("out", "makan").label'), 'Makan & Minuman');
});

/* ------------------------------------------------------------ demo + reset */

t('demo data loads only on an empty ledger and can be cleared twice', () => {
  clearAll();
  ok(g('loadDemo()'), 'first load succeeds');
  eq(g('readTx().length'), 7);
  ok(g('isDemo()'), 'demo flag set');
  eq(g('loadDemo()'), false, 'second load refuses on non-empty ledger');
  g('clearAllData()');
  eq(g('readTx().length'), 0);
  ok(!g('isDemo()'), 'demo flag cleared');
  g('clearAllData()');
  eq(g('readTx().length'), 0, 'second clear stays empty');
  ok(g('loadDemo()'), 'can load demo again after reset');
  g('clearAllData()');
});

t('clearAllData keeps Jajan Cepat presets and settings', () => {
  clearAll();
  g('writeQuick')([{ id: 'mine', name: 'Kue', amount: 2000, cat: 'makan' }]);
  g('writeSettings')({ dailyLimit: 20000, lastPeriod: 'month' });
  g('clearAllData()');
  eq(g('readQuick()[0].name'), 'Kue');
  eq(g('readSettings().dailyLimit'), 20000);
  g('writeQuick')(g('DEFAULT_QUICK').map(q => Object.assign({}, q)));
  g('writeSettings')({ dailyLimit: 0, lastPeriod: '7d' });
  clearAll();
});

t('saldo awal is added once and defaults to zero', () => {
  clearAll();
  eq(g('readSettings().startBalance'), 0, 'default is 0');
  eq(g('startBalance()'), 0);

  g('writeSettings')(Object.assign(g('readSettings')(), { startBalance: 500000 }));
  eq(g('startBalance()'), 500000);
  eq(g('balanceOf')([
    { type: 'in',  amount: 203000, date: '2026-12-05' },
    { type: 'out', amount: 50000,  date: '2026-12-05' }
  ], g('startBalance()')), 653000, 'start + income - spending');

  g('writeSettings')(Object.assign(g('readSettings')(), { startBalance: 0 }));
  eq(g('balanceOf')([{ type: 'out', amount: 20000, date: '2026-12-05' }], g('startBalance()')), -20000);
  g('writeSettings')({ dailyLimit: 0, lastPeriod: '7d' });
  clearAll();
});

/* ------------------------------------------------------------- sapaan nama */

t('cleanName trims, collapses spaces, and cuts at a word boundary', () => {
  eq(g('cleanName')('  Ardiansyah  '), 'Ardiansyah');
  eq(g('cleanName')('Ardiansyah   Saputra'), 'Ardiansyah Saputra');
  eq(g('cleanName')('   '), '', 'whitespace only is no name');
  eq(g('cleanName')(null), '');
  eq(g('cleanName')(undefined), '');
  eq(g('cleanName')(42), '42', 'numbers are stringified, not thrown');
  eq(g('cleanName')('a'.repeat(40)).length, 24, 'capped at 24 chars');
  eq(g('cleanName')('Ardiansyah Saputra Wijaya'), 'Ardiansyah Saputra',
    'never leaves a half word behind');
  eq(g('cleanName')('Ardiansyah\tSaputra'), 'Ardiansyah Saputra', 'tabs count as space');
});

t('nameInitial takes the first letter, uppercase', () => {
  eq(g('nameInitial')('ardiansyah'), 'A');
  eq(g('nameInitial')('  budi santoso'), 'B');
  eq(g('nameInitial')(''), '');
  eq(g('nameInitial')(null), '');
});

t('greetingWord follows the clock, with no gap at any hour', () => {
  eq(g('greetingWord')(0), 'Malam');
  eq(g('greetingWord')(3), 'Malam');
  eq(g('greetingWord')(4), 'Pagi');
  eq(g('greetingWord')(10), 'Pagi');
  eq(g('greetingWord')(11), 'Siang');
  eq(g('greetingWord')(14), 'Siang');
  eq(g('greetingWord')(15), 'Sore');
  eq(g('greetingWord')(18), 'Sore');
  eq(g('greetingWord')(19), 'Malam');
  eq(g('greetingWord')(23), 'Malam');
  eq(g('greetingWord')(24), 'Malam', '24 wraps to 0');
  eq(g('greetingWord')('bukan angka'), 'Malam', 'garbage falls back, no throw');
  for (let h = 0; h < 24; h++) ok(g('greetingWord')(h), 'hour ' + h + ' has a word');
});

t('greetingText keeps the sentence whole without a name', () => {
  eq(g('greetingText')(8, 'Ardiansyah'), 'Pagi, Ardiansyah!');
  eq(g('greetingText')(13, 'Ardiansyah'), 'Siang, Ardiansyah!');
  eq(g('greetingText')(8, '  '), 'Halo!', 'no name, no dangling comma');
  eq(g('greetingText')(8, null), 'Halo!');
  eq(g('greetingText')(8, 'Ardiansyah   Saputra'), 'Pagi, Ardiansyah Saputra!', 'cleaned');
});

t('userName reads back what settings stored, and defaults to empty', () => {
  clearAll();
  eq(g('userName()'), '', 'fresh install has no name');
  g('writeSettings')(Object.assign(g('readSettings')(), { name: '  Ardiansyah ' }));
  eq(g('userName()'), 'Ardiansyah');
  eq(g('readSettings().name'), '  Ardiansyah ', 'raw value kept, display cleaned');
  g('writeSettings')({ dailyLimit: 0, lastPeriod: '7d' });
  clearAll();
});

/* ------------------------------------------------------------------- report */

console.log('\n' + pass + ' lolos, ' + fail + ' gagal');
process.exit(fail === 0 ? 0 : 1);
