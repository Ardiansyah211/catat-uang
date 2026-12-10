'use strict';

/* Analitik: pengganti periode, bar chart bergaris, Bocor Halus, per kategori. */

const privBtn = document.getElementById('priv-btn');
const privIcon = document.getElementById('priv-icon');
const wdFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });

let period = ['today', '7d', 'month'].includes(readSettings().lastPeriod)
  ? readSettings().lastPeriod
  : '7d';

function syncSeg() {
  document.querySelectorAll('#period-seg .seg-b').forEach(b => {
    const on = b.getAttribute('data-period') === period;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function syncPriv() {
  const on = isPrivate();
  privBtn.setAttribute('aria-pressed', String(on));
  privBtn.setAttribute('aria-label', on ? 'Tampilkan semua angka' : 'Sembunyikan semua angka');
  privIcon.textContent = on ? 'visibility_off' : 'visibility';
}

/* Hari ini dipecah per 3 jam, periode lain per hari. */
function bucketsFor(range, list) {
  if (period === 'today') {
    const arr = Array.from({ length: 8 }, (_, i) => ({ label: String(i * 3).padStart(2, '0'), total: 0 }));
    list.filter(t => t.type === 'out').forEach(t => {
      const h = t.createdAt ? new Date(t.createdAt).getHours() : 12;
      arr[Math.min(7, Math.floor(h / 3))].total += t.amount;
    });
    return arr;
  }
  const days = fillDayTotals(range, list);
  return days.map(d => ({
    label: period === 'month' ? String(parseISO(d.iso).getDate()) : wdFmt.format(parseISO(d.iso)),
    iso: d.iso,
    total: d.total
  }));
}

function renderChart(range, list) {
  const out = list.filter(t => t.type === 'out');
  const total = sumOut(out);
  const dayCount = daysBetween(range.from, range.to) + 1;
  const buckets = bucketsFor(range, list);
  const max = Math.max.apply(null, buckets.map(b => b.total).concat([1]));
  const today = todayISO();

  if (out.length === 0) {
    document.getElementById('chart-card').innerHTML =
      emptyHTML('bar_chart', 'Belum ada pengeluaran',
        'Ganti periode atau catat jajan dulu, grafiknya langsung muncul.');
    return;
  }

  const bars = buckets.map((b, i) => {
    const h = b.total > 0 ? Math.max(6, Math.round((b.total / max) * 100)) : 3;
    const isToday = period === 'today' || b.iso === today;
    return '<div class="chart-col">' +
      '<div class="chart-bar' + (isToday ? ' today' : '') + '"' +
      ' style="height:' + h + '%;--i:' + i + '"' +
      ' title="' + esc(money(b.total)) + '"></div>' +
      '<span class="chart-day">' + esc(b.label) + '</span>' +
    '</div>';
  }).join('');

  const note = period === 'today'
    ? 'Dikelompokkan per 3 jam. ' + (total > 0 ? 'Puncaknya ' + money(Math.max.apply(null, buckets.map(b => b.total))) + '.' : '')
    : 'Rata-rata ' + money(total / dayCount) + ' per hari selama ' + dayCount + ' hari.';

  document.getElementById('chart-card').innerHTML =
    '<div class="stat-head">' +
      '<span class="stat-title"><span class="material-symbols-outlined ic-18">bar_chart</span>Total keluar</span>' +
      '<span class="badge">' + out.length + ' catatan</span>' +
    '</div>' +
    '<div class="stat-main">' +
      '<span class="stat-big">' + money(total) + '</span>' +
      '<span class="stat-side"><span class="stat-k">rata-rata / hari</span>' +
      '<span class="stat-v">' + money(total / dayCount) + '</span></span>' +
    '</div>' +
    '<div class="chart">' + bars + '</div>' +
    '<div class="chart-note">' + esc(note) + '</div>';
}

function renderCats(list) {
  const host = document.getElementById('cat-slot');
  const rows = byCategory(list);
  const total = sumOut(list);
  if (rows.length === 0) {
    host.innerHTML = emptyHTML('shopping_bag', 'Belum ada rincian',
      'Setelah ada pengeluaran, porsi tiap kategori muncul di sini.');
    return;
  }
  host.innerHTML = rows.map(r => {
    const c = catOf('out', r.cat);
    const share = total > 0 ? Math.round((r.total / total) * 100) : 0;
    return '<div class="stat">' +
      '<div class="row between gap2">' +
        '<span class="row gap2"><span class="tile">' +
          '<span class="material-symbols-outlined ic-20">' + c.icon + '</span></span>' +
          '<span class="h3">' + esc(c.label) + '</span></span>' +
        '<span class="stat-v">' + money(r.total) + '</span>' +
      '</div>' +
      '<div class="bar"><i style="width:' + share + '%"></i></div>' +
      '<div class="bar-meta"><span>' + share + '% dari pengeluaran</span>' +
      '<span>' + r.count + ' catatan</span></div>' +
    '</div>';
  }).join('');
}

function render() {
  const range = periodRange(period);
  const list = txInRange(readTx(), range);
  document.getElementById('range-label').textContent = range.label;
  document.getElementById('sum-in').textContent = money(sumIn(list));
  document.getElementById('sum-out').textContent = money(sumOut(list));
  renderChart(range, list);
  document.getElementById('bocor-slot').innerHTML = bocorCardHTML(list);
  renderCats(list);
  syncSeg();
  syncPriv();
}

document.getElementById('period-seg').addEventListener('click', e => {
  const btn = e.target.closest('[data-period]');
  if (!btn) return;
  period = btn.getAttribute('data-period');
  const s = readSettings();
  s.lastPeriod = period;
  writeSettings(s);
  render();
});

privBtn.addEventListener('click', () => setPrivate(!isPrivate()));
document.addEventListener('privacy-changed', render);

render();
