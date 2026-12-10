'use strict';

/* Beranda: hero "Hari ini" + batas harian + Jajan Cepat, Bocor Halus,
   transaksi terakhir. */

const _privBtn = document.getElementById('priv-btn');
const _privIcon = document.getElementById('priv-icon');

/* Sapaan + nama di topbar. Tanggal jadi baris kedua; kalau nama belum diisi,
   baris kedua itu berubah jadi ajakan mengisi nama. */
const DATE_LABEL = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long'
}).format(new Date());

function renderGreeting() {
  const name = userName();
  const line = document.getElementById('greet-line');
  const av = document.getElementById('avatar');
  const greet = document.getElementById('greet');
  const text = greetingText(new Date().getHours(), name);

  if (line.dataset.text !== text) {
    line.dataset.text = text;
    /* Text only: the wave emoji is a sibling, so the ellipsis never eats it. */
    line.textContent = text;
    /* A long name drops a size instead of running into the eye button. */
    line.classList.toggle('sm', text.length > 20);
  }
  if (av.dataset.name !== name) {
    av.dataset.name = name;
    av.textContent = nameInitial(name) || '?';
  }
  document.getElementById('date-label').textContent =
    name ? DATE_LABEL : 'Ketuk untuk isi nama';

  greet.setAttribute('aria-label',
    name ? 'Sapaan untuk ' + name + '. Ketuk untuk ubah nama.'
         : 'Ketuk untuk isi nama panggilan.');
}

function syncPrivBtn() {
  const on = isPrivate();
  _privBtn.setAttribute('aria-pressed', String(on));
  _privBtn.setAttribute('aria-label', on ? 'Tampilkan semua angka' : 'Sembunyikan semua angka');
  _privIcon.textContent = on ? 'visibility_off' : 'visibility';
}

function renderLimit(spent) {
  const limit = Number(readSettings().dailyLimit) || 0;
  const box = document.getElementById('limit-box');
  const left = document.getElementById('limit-left');
  const pctEl = document.getElementById('limit-pct');
  const bar = document.getElementById('limit-bar');
  const note = document.getElementById('limit-note');

  box.classList.toggle('off', limit <= 0);

  if (limit <= 0) {
    pctEl.textContent = '';
    left.textContent = '';
    bar.style.width = '0%';
    note.textContent = 'Belum diatur';
    return;
  }

  const pct = Math.min(100, Math.round((spent / limit) * 100));
  pctEl.textContent = pct + '%';
  bar.style.width = pct + '%';

  const sisa = limit - spent;
  left.textContent = (sisa < 0 ? '-' : '') + money(Math.abs(sisa));
  note.textContent = sisa >= 0
    ? 'Sisa hari ini dari ' + money(limit)
    : 'Lewat dari batas ' + money(limit);
}

function renderQuick() {
  const host = document.getElementById('quick-row');
  const quick = readQuick().slice(0, 4);
  if (quick.length === 0) {
    host.innerHTML = '<p class="faint" style="grid-column:1/-1">Jajan Cepat belum diatur. Tambah di menu Data.</p>';
    return;
  }
  host.innerHTML = quick.map(q =>
    '<button type="button" class="quick" data-quick="' + esc(q.id) + '">' +
      '<span class="quick-ic"><span class="material-symbols-outlined ic-22">' + esc(q.icon) + '</span></span>' +
      '<span class="quick-t">' + esc(q.name) + '</span>' +
      '<span class="quick-s">' + (isPrivate() ? '••••' : rp(q.amount)) + '</span>' +
    '</button>'
  ).join('');
}

function renderDemoBar() {
  const host = document.getElementById('demo-slot');
  if (!isDemo()) { host.innerHTML = ''; return; }
  host.innerHTML = '<div class="demo-bar mt3">' +
    '<span>Data contoh, bukan catatanmu.</span>' +
    '<button type="button" class="link-btn" id="demo-drop">Hapus contoh</button></div>';
  document.getElementById('demo-drop').onclick = () => {
    const keep = readTx().filter(t => !String(t.id).startsWith('demo'));
    writeTx(keep);
    setDemo(false);
    render();
    showToast('Data contoh dihapus');
  };
}

function renderBocor() {
  const host = document.getElementById('bocor-slot');
  host.innerHTML = bocorCardHTML(txInRange(readTx(), periodRange('7d')));
}

function renderRecent() {
  const host = document.getElementById('recent-slot');
  const all = sortDesc(readTx());
  if (all.length === 0) {
    host.innerHTML = emptyHTML('receipt_long', 'Belum ada catatan',
      'Mulai dari sini, atau ketuk Jajan Cepat di atas.',
      '<a class="btn btn-sm empty-act" href="tambah.html">Catat pengeluaran</a>') +
      '<button type="button" class="btn btn-ghost mt3" id="demo-load">Muat data contoh</button>';
    document.getElementById('demo-load').onclick = () => {
      if (!loadDemo()) { showToast('Gagal memuat contoh', 'err'); return; }
      render();
      showToast('Data contoh dimuat. Bukan catatanmu.');
    };
    return;
  }
  host.innerHTML = all.slice(0, 5).map(t => txRowHTML(t, { showDate: true })).join('');
}

/* The balance ticks to its new value instead of jumping: money moving is the
   one thing on this screen worth animating. */
let _shownSaldo = null;
let _saldoRAF = 0;

function reducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function paintSaldo(saldo) {
  const el = document.getElementById('hero-amount');
  const sign = v => (v < 0 ? '-' : '') + rpNum(v);

  el.classList.toggle('neg', saldo < 0);

  if (isPrivate()) {
    cancelAnimationFrame(_saldoRAF);
    _shownSaldo = null;
    el.textContent = '••••';
    return;
  }

  const from = _shownSaldo === null ? 0 : _shownSaldo;
  _shownSaldo = saldo;

  if (from === saldo || reducedMotion()) {
    cancelAnimationFrame(_saldoRAF);
    el.textContent = sign(saldo);
    return;
  }

  cancelAnimationFrame(_saldoRAF);
  const t0 = performance.now();
  const dur = 620;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = sign(Math.round(from + (saldo - from) * e));
    if (p < 1) _saldoRAF = requestAnimationFrame(step);
  };
  _saldoRAF = requestAnimationFrame(step);
}

/* Short-lived chip showing what just moved the balance. It takes over the
   right slot of the meta row, then render() puts the normal text back. */
let _deltaTimer = 0;
let _deltaSeq = 0;

function flashDelta(n) {
  const el = document.getElementById('hero-in');
  if (!el || isPrivate() || reducedMotion() || !n) return;
  const seq = ++_deltaSeq;
  el.innerHTML = '<span class="hero-delta' + (n > 0 ? ' in' : '') + '">' +
    (n > 0 ? '+' : '-') + rp(Math.abs(n)) + '</span>';
  clearTimeout(_deltaTimer);
  _deltaTimer = setTimeout(() => {
    if (seq !== _deltaSeq) return;
    _deltaSeq++;
    render();
  }, 1250);
}

function render() {
  const tx = readTx();
  const today = txInRange(tx, periodRange('today'));
  const spent = sumOut(today);
  const income = sumIn(today);
  const saldo = balanceOf(tx, startBalance());

  renderGreeting();
  paintSaldo(saldo);

  document.getElementById('hero-count').textContent = today.length === 0
    ? 'Belum ada catatan hari ini'
    : spent > 0 ? 'Hari ini keluar ' + money(spent) : 'Hari ini belum keluar';
  const inEl = document.getElementById('hero-in');
  if (income > 0) inEl.textContent = 'Masuk ' + money(income);
  else if (saldo < 0 || tx.length === 0) {
    inEl.innerHTML = '<a class="link-btn" href="pengaturan.html#saldo">Atur saldo awal</a>';
  } else inEl.textContent = '';

  const start = startBalance();
  const splitEl = document.getElementById('hero-split');
  splitEl.hidden = tx.length === 0 && start <= 0;
  document.getElementById('hero-start-box').hidden = start <= 0;
  splitEl.classList.toggle('three', start > 0);
  document.getElementById('hero-total-start').textContent = money(start);
  document.getElementById('hero-total-in').textContent = money(sumIn(tx));
  document.getElementById('hero-total-out').textContent = money(sumOut(tx));
  document.getElementById('hero-date').textContent = fullDate(todayISO());

  renderLimit(spent);
  renderQuick();
  renderDemoBar();
  renderBocor();
  renderRecent();
  syncPrivBtn();
}

_privBtn.addEventListener('click', () => setPrivate(!isPrivate()));
document.addEventListener('privacy-changed', render);

/* Coming back from Data through the bfcache would otherwise keep the old
   greeting, because no script runs again. */
window.addEventListener('pageshow', e => { if (e.persisted) render(); });

document.getElementById('quick-row').addEventListener('click', e => {
  const btn = e.target.closest('[data-quick]');
  if (!btn) return;
  const q = readQuick().find(x => x.id === btn.getAttribute('data-quick'));
  if (!q) return;
  const saved = addTx({ type: 'out', amount: q.amount, cat: q.cat, note: q.name, date: todayISO() });
  if (!saved) {
    showToast('Gagal menyimpan. Penyimpanan penuh atau diblokir perangkat.', 'err');
    return;
  }
  render();
  flashDelta(-q.amount);
  tap();
  showToast(q.name + ' ' + rp(q.amount) + ' dicatat', 'ok', {
    label: 'Urungkan',
    fn: () => { removeTx(saved.id); render(); flashDelta(q.amount); }
  });
});

document.getElementById('limit-set').addEventListener('click', () => {
  location.href = 'pengaturan.html#batas';
});

document.addEventListener('click', e => {
  const row = e.target.closest('[data-tx]');
  if (row) location.href = 'riwayat.html?tx=' + encodeURIComponent(row.getAttribute('data-tx'));
});

render();
