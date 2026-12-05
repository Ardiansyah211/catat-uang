'use strict';

/* Beranda: hero "Hari ini" + batas harian + Jajan Cepat, Bocor Halus,
   transaksi terakhir. */

const _privBtn = document.getElementById('priv-btn');
const _privIcon = document.getElementById('priv-icon');

function syncPrivBtn() {
  const on = isPrivate();
  _privBtn.setAttribute('aria-pressed', String(on));
  _privBtn.setAttribute('aria-label', on ? 'Tampilkan semua angka' : 'Sembunyikan semua angka');
  _privIcon.textContent = on ? 'visibility_off' : 'visibility';
}

function renderLimit(spent) {
  const limit = Number(readSettings().dailyLimit) || 0;
  const box = document.getElementById('limit-box');
  if (limit <= 0) {
    document.getElementById('limit-pct').textContent = '';
    document.getElementById('limit-note').textContent = 'Belum ada batas harian';
    document.getElementById('limit-bar').style.width = '0%';
    return;
  }
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  document.getElementById('limit-pct').textContent = pct + '%';
  document.getElementById('limit-bar').style.width = pct + '%';
  const sisa = limit - spent;
  document.getElementById('limit-note').textContent = sisa >= 0
    ? 'Sisa ' + money(sisa) + ' dari ' + money(limit)
    : 'Lewat ' + money(-sisa) + ' dari ' + money(limit);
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
      'Tekan tombol hijau di bawah, atau pakai Jajan Cepat di atas.') +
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

function render() {
  const tx = readTx();
  const today = txInRange(tx, periodRange('today'));
  const spent = sumOut(today);
  const income = sumIn(today);
  const saldo = balanceOf(tx, startBalance());

  const amountEl = document.getElementById('hero-amount');
  amountEl.textContent = (saldo < 0 ? '-' : '') + money(Math.abs(saldo));
  amountEl.classList.toggle('neg', saldo < 0);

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

document.getElementById('date-label').textContent =
  new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

_privBtn.addEventListener('click', () => setPrivate(!isPrivate()));
document.addEventListener('privacy-changed', render);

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
  showToast(q.name + ' ' + rp(q.amount) + ' dicatat', 'ok', {
    label: 'Urungkan',
    fn: () => { removeTx(saved.id); render(); }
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
