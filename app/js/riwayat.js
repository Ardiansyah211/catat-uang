'use strict';

/* Riwayat: filter pill, grup tanggal, dialog edit, hapus + urungkan. */

const listSlot = document.getElementById('list-slot');
const editBody = document.getElementById('edit-body');
const privBtn = document.getElementById('priv-btn');
const privIcon = document.getElementById('priv-icon');

const filter = { type: 'all', cat: null };
let editing = null;      /* { id, type, cat } */
let pendingDelete = null;

/* ------------------------------------------------------------- helpers */

function groupDigits(s) { return String(s).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

function visibleTx() {
  return sortDesc(readTx()).filter(t => {
    if (filter.type !== 'all' && t.type !== filter.type) return false;
    if (filter.cat && t.cat !== filter.cat) return false;
    return true;
  });
}

function subLabel(rows) {
  if (isPrivate()) return '••••';
  const out = sumOut(rows);
  const inc = sumIn(rows);
  if (out > 0) return '- ' + rp(out);
  if (inc > 0) return '+ ' + rp(inc);
  return rp(0);
}

function subIsIncome(rows) {
  return sumOut(rows) === 0 && sumIn(rows) > 0;
}

/* ----------------------------------------------------------------- list */

function render() {
  const rows = visibleTx();
  document.getElementById('list-count').textContent =
    rows.length + ' catatan' + (filter.cat ? ' · ' + catOf('out', filter.cat).label : '');

  if (rows.length === 0) {
    listSlot.innerHTML = readTx().length === 0
      ? emptyHTML('receipt_long', 'Belum ada catatan', 'Semua jajan yang kamu catat akan muncul di sini.')
      : emptyHTML('search', 'Tidak ada yang cocok', 'Coba ubah saringan kategori atau jenisnya.');
    return;
  }

  const groups = [];
  const index = new Map();
  rows.forEach(t => {
    if (!index.has(t.date)) {
      index.set(t.date, groups.length);
      groups.push({ date: t.date, rows: [] });
    }
    groups[index.get(t.date)].rows.push(t);
  });

  listSlot.innerHTML = '<div class="tx-list">' + groups.map(g =>
    '<div class="grp"><span class="grp-t">' + esc(dayLabel(g.date)) + '</span>' +
    '<span class="grp-s' + (subIsIncome(g.rows) ? ' in' : '') + '">' + subLabel(g.rows) + '</span></div>' +
    g.rows.map(t => txRowHTML(t, {})).join('')
  ).join('') + '</div>';
}

function syncPriv() {
  const on = isPrivate();
  privBtn.setAttribute('aria-pressed', String(on));
  privBtn.setAttribute('aria-label', on ? 'Tampilkan semua angka' : 'Sembunyikan semua angka');
  privIcon.textContent = on ? 'visibility_off' : 'visibility';
}

/* ----------------------------------------------------------------- edit */

function editCatGrid() {
  const list = editing.type === 'in' ? INCOME_CATEGORIES : CATEGORIES;
  if (!list.some(c => c.id === editing.cat)) editing.cat = list[0].id;
  return '<div class="grid4" id="e-cat">' + list.map(c =>
    '<button type="button" class="cat' + (c.id === editing.cat ? ' on' : '') + '"' +
      ' data-cat="' + c.id + '" aria-pressed="' + (c.id === editing.cat) + '">' +
      '<span class="tile t-' + c.tint + '"><span class="material-symbols-outlined ic-18">' + c.icon + '</span></span>' +
      '<span>' + esc(c.label) + '</span>' +
    '</button>').join('') + '</div>';
}

/* Keep what the user already typed when the body is re-painted (type switch). */
function syncDraft() {
  if (!editing) return;
  const a = document.getElementById('e-amount');
  const d = document.getElementById('e-date');
  const n = document.getElementById('e-note');
  if (a) editing.amount = a.value;
  if (d) editing.date = d.value;
  if (n) editing.note = n.value;
}

function paintEditBody() {
  const t = readTx().find(x => x.id === editing.id);
  if (!t) { closeSheet('edit-sheet'); return; }
  const amount = editing.amount !== undefined ? editing.amount : groupDigits(String(t.amount));
  const date = editing.date !== undefined ? editing.date : t.date;
  const note = editing.note !== undefined ? editing.note : (t.note || '');
  editBody.innerHTML =
    '<div class="field"><label class="label" for="e-amount">Nominal</label>' +
      '<input class="input num" id="e-amount" type="text" inputmode="numeric" value="' +
      esc(amount) + '"></div>' +
    '<div class="field"><span class="label">Jenis</span>' +
      '<div class="seg" id="e-type" role="group" aria-label="Jenis transaksi">' +
        '<button type="button" class="seg-b' + (editing.type === 'out' ? ' on' : '') + '" data-type="out">Keluar</button>' +
        '<button type="button" class="seg-b' + (editing.type === 'in' ? ' on' : '') + '" data-type="in">Masuk</button>' +
      '</div></div>' +
    '<div class="field"><span class="label">Kategori</span>' + editCatGrid() + '</div>' +
    '<div class="field"><label class="label" for="e-date">Tanggal</label>' +
      '<input class="input" id="e-date" type="date" value="' + esc(date) + '" max="' + todayISO() + '"></div>' +
    '<div class="field"><label class="label" for="e-note">Catatan</label>' +
      '<input class="input" id="e-note" type="text" maxlength="60" value="' + esc(note) +
      '" placeholder="mis. gorengan di depan kelas"></div>';
}

function openEdit(id) {
  const t = readTx().find(x => x.id === id);
  if (!t) return;
  editing = { id: t.id, type: t.type, cat: t.cat };
  paintEditBody();
  openSheet('edit-sheet');
}

editBody.addEventListener('click', e => {
  const typeBtn = e.target.closest('[data-type]');
  if (typeBtn) {
    syncDraft();
    editing.type = typeBtn.getAttribute('data-type');
    paintEditBody();
    return;
  }
  const catBtn = e.target.closest('[data-cat]');
  if (catBtn) {
    editing.cat = catBtn.getAttribute('data-cat');
    editBody.querySelectorAll('[data-cat]').forEach(b => {
      const on = b.getAttribute('data-cat') === editing.cat;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
});

document.getElementById('edit-save').addEventListener('click', () => {
  const amount = Number(String(document.getElementById('e-amount').value).replace(/\D/g, '')) || 0;
  const date = document.getElementById('e-date').value || todayISO();
  const note = document.getElementById('e-note').value.trim();
  if (amount <= 0) { showToast('Nominal harus lebih dari 0', 'err'); return; }
  const updated = updateTx(editing.id, {
    amount: amount,
    type: editing.type,
    cat: editing.cat,
    date: date > todayISO() ? todayISO() : date,
    note: note
  });
  if (!updated) { showToast('Gagal menyimpan perubahan', 'err'); return; }
  closeSheet('edit-sheet');
  render();
  showToast('Perubahan disimpan');
});

document.getElementById('edit-delete').addEventListener('click', () => {
  const t = readTx().find(x => x.id === editing.id);
  if (!t) return;
  pendingDelete = t;
  document.getElementById('confirm-text').textContent =
    (t.note || catOf(t.type, t.cat).label) + ' · ' + rp(t.amount) + ' · ' + dayLabel(t.date);
  openSheet('confirm-sheet');
});

document.getElementById('confirm-ok').addEventListener('click', () => {
  if (!pendingDelete) return;
  const removed = removeTx(pendingDelete.id);
  pendingDelete = null;
  closeSheet('confirm-sheet');
  closeSheet('edit-sheet');
  if (!removed) { showToast('Gagal menghapus', 'err'); return; }
  render();
  showToast('Catatan dihapus', 'ok', {
    label: 'Urungkan',
    fn: () => { restoreTx(removed); render(); }
  });
});

/* -------------------------------------------------------------- filters */

document.getElementById('filter-row').addEventListener('click', e => {
  const btn = e.target.closest('[data-filter]');
  if (btn) {
    filter.type = btn.getAttribute('data-filter');
    document.querySelectorAll('#filter-row [data-filter]').forEach(b => {
      const on = b === btn;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    render();
    return;
  }
  if (e.target.closest('#cat-btn')) openCatSheet();
});

function openCatSheet() {
  const host = document.getElementById('cat-list');
  const items = [{ id: '', label: 'Semua kategori', icon: 'receipt_long', tint: 'green' }]
    .concat(CATEGORIES.map(c => Object.assign({}, c)));
  host.innerHTML = items.map(c =>
    '<button type="button" class="tx" data-pick="' + c.id + '">' +
      '<span class="tile t-' + c.tint + '"><span class="material-symbols-outlined ic-20">' + c.icon + '</span></span>' +
      '<span class="tx-body"><span class="tx-t">' + esc(c.label) + '</span></span>' +
      ((filter.cat || '') === c.id ? '<span class="material-symbols-outlined ic-20">check_circle</span>' : '') +
    '</button>').join('');
  openSheet('cat-sheet');
}

document.getElementById('cat-list').addEventListener('click', e => {
  const btn = e.target.closest('[data-pick]');
  if (!btn) return;
  const id = btn.getAttribute('data-pick') || null;
  filter.cat = id;
  const chip = document.getElementById('cat-btn');
  chip.classList.toggle('on', !!id);
  chip.setAttribute('aria-pressed', String(!!id));
  document.getElementById('cat-btn-label').textContent = id ? catOf('out', id).label : 'Kategori';
  closeSheet('cat-sheet');
  render();
});

/* ------------------------------------------------------------- rows/priv */

listSlot.addEventListener('click', e => {
  const row = e.target.closest('[data-tx]');
  if (row) openEdit(row.getAttribute('data-tx'));
});

privBtn.addEventListener('click', () => setPrivate(!isPrivate()));
document.addEventListener('privacy-changed', () => { syncPriv(); render(); });

/* ----------------------------------------------------------------- init */

syncPriv();
render();

const wanted = new URLSearchParams(location.search).get('tx');
if (wanted) openEdit(wanted);
