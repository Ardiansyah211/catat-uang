'use strict';

/* Data: privasi, batas harian, Jajan Cepat, rekap, cadangan, reset. */

const privBtn = document.getElementById('priv-btn');
const privIcon = document.getElementById('priv-icon');
const privToggle = document.getElementById('priv-toggle');
const limitInput = document.getElementById('limit-input');
const startInput = document.getElementById('start-input');
const nameInput = document.getElementById('name-input');
const quickList = document.getElementById('quick-list');
const confirmBody = document.getElementById('confirm-body');
const confirmActions = document.getElementById('confirm-actions');

let qEditing = null;   /* { id: string|null } */

/* --------------------------------------------------------------- helper */

function openConfirm(title, bodyHTML, actions) {
  document.getElementById('confirm-title').textContent = title;
  confirmBody.innerHTML = bodyHTML;
  confirmActions.innerHTML = actions.map((a, i) =>
    '<button type="button" class="btn ' + (a.kind || 'btn-ghost') + '" data-act="' + i + '">' +
    esc(a.label) + '</button>').join('');
  confirmActions.querySelectorAll('[data-act]').forEach(b => {
    b.onclick = () => {
      const a = actions[Number(b.getAttribute('data-act'))];
      closeSheet('confirm-sheet');
      if (a.fn) a.fn();
    };
  });
  openSheet('confirm-sheet');
}

function groupDigits(s) { return String(s).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

function syncPriv() {
  const on = isPrivate();
  privBtn.setAttribute('aria-pressed', String(on));
  privBtn.setAttribute('aria-label', on ? 'Tampilkan semua angka' : 'Sembunyikan semua angka');
  privIcon.textContent = on ? 'visibility_off' : 'visibility';
  privToggle.classList.toggle('on', on);
  privToggle.setAttribute('aria-checked', String(on));
}

function render() {
  const tx = readTx();
  document.getElementById('data-count').textContent = tx.length + ' catatan di perangkat';
  limitInput.value = String(Number(readSettings().dailyLimit) || 0);
  startInput.value = String(startBalance());
  nameInput.value = userName();
  renderNamePreview(nameInput.value);
  renderQuick();
  syncPriv();
}

/* ---------------------------------------------------------------- nama */

/* Preview isi Beranda apa adanya, supaya keputusan "nama ini kelihatan
   panjang atau tidak" diambil sebelum kembali ke Beranda. */
function renderNamePreview(raw) {
  const name = cleanName(raw);
  const text = greetingText(new Date().getHours(), name);
  document.getElementById('name-preview').innerHTML =
    '<span class="avatar" aria-hidden="true">' + esc(nameInitial(name) || '?') + '</span>' +
    '<span class="stack grow">' +
      '<span class="greet-t-row">' +
        '<span class="greet-t' + (text.length > 20 ? ' sm' : '') + '">' + esc(text) + '</span>' +
        '<span class="greet-emoji" aria-hidden="true">👋</span>' +
      '</span>' +
      '<span class="faint">' +
        (name ? 'Sapaan di Beranda' : 'Belum ada nama, Beranda menyapa “Halo!”') +
      '</span>' +
    '</span>';
}

function saveName() {
  const s = readSettings();
  s.name = cleanName(nameInput.value);
  if (!writeSettings(s)) { showToast('Gagal menyimpan nama', 'err'); return; }
  nameInput.value = s.name;
  renderNamePreview(s.name);
  showToast(s.name ? 'Halo, ' + s.name + '!' : 'Nama dikosongkan');
}

nameInput.addEventListener('input', () => renderNamePreview(nameInput.value));
nameInput.addEventListener('change', saveName);
nameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); nameInput.blur(); }
});

/* -------------------------------------------------------- jajan cepat */

function renderQuick() {
  const quick = readQuick();
  if (quick.length === 0) {
    quickList.innerHTML = '<p class="sub">Belum ada. Tambahkan tombol cepat untuk jajan yang sering kamu catat.</p>';
    return;
  }
  quickList.innerHTML = quick.map(q => {
    const c = catOf('out', q.cat);
    return '<div class="kv">' +
      '<span class="row gap2 grow">' +
        '<span class="tile t-' + (q.tint || c.tint) + '">' +
          '<span class="material-symbols-outlined ic-20">' + esc(q.icon || c.icon) + '</span></span>' +
        '<span class="grow"><span class="kv-k">' + esc(q.name) + '</span>' +
        '<span class="kv-s">' + (isPrivate() ? '••••' : rp(q.amount)) + ' · ' + esc(c.label) + '</span></span>' +
      '</span>' +
      '<button type="button" class="icon-btn" data-qedit="' + esc(q.id) + '" aria-label="Ubah ' + esc(q.name) + '">' +
        '<span class="material-symbols-outlined ic-20">edit</span></button>' +
    '</div>';
  }).join('');
}

function quickSheetBody(q) {
  const options = CATEGORIES.map(c =>
    '<option value="' + c.id + '"' + (c.id === q.cat ? ' selected' : '') + '>' + esc(c.label) + '</option>').join('');
  return '<div class="field"><label class="label" for="q-name">Nama</label>' +
      '<input class="input" id="q-name" type="text" maxlength="18" value="' + esc(q.name) + '" placeholder="mis. Parkir"></div>' +
    '<div class="field"><label class="label" for="q-amount">Nominal (Rp)</label>' +
      '<input class="input num" id="q-amount" type="text" inputmode="numeric" value="' + esc(groupDigits(String(q.amount))) + '"></div>' +
    '<div class="field"><label class="label" for="q-cat">Kategori</label>' +
      '<select class="input" id="q-cat">' + options + '</select></div>';
}

function openQuickSheet(id) {
  const quick = readQuick();
  const existing = id ? quick.find(q => q.id === id) : null;
  qEditing = { id: existing ? existing.id : null };
  document.getElementById('quick-title').textContent = existing ? 'Ubah Jajan Cepat' : 'Jajan Cepat baru';
  document.getElementById('quick-body').innerHTML = quickSheetBody(
    existing || { name: '', amount: 5000, cat: 'makan' }
  );
  document.getElementById('quick-delete').classList.toggle('hidden', !existing);
  openSheet('quick-sheet');
}

quickList.addEventListener('click', e => {
  const btn = e.target.closest('[data-qedit]');
  if (btn) openQuickSheet(btn.getAttribute('data-qedit'));
});

document.getElementById('quick-add').addEventListener('click', () => openQuickSheet(null));

document.getElementById('quick-save').addEventListener('click', () => {
  const name = document.getElementById('q-name').value.trim();
  const amount = Number(String(document.getElementById('q-amount').value).replace(/\D/g, '')) || 0;
  const cat = document.getElementById('q-cat').value;
  if (!name) { showToast('Namanya masih kosong', 'err'); return; }
  if (amount <= 0) { showToast('Nominal harus lebih dari 0', 'err'); return; }
  const quick = readQuick();
  const c = catOf('out', cat);
  if (qEditing.id) {
    const i = quick.findIndex(q => q.id === qEditing.id);
    if (i >= 0) quick[i] = Object.assign({}, quick[i], { name, amount, cat });
  } else {
    quick.push({ id: 'q' + Date.now().toString(36), name, amount, cat, icon: c.icon, tint: c.tint });
  }
  if (!writeQuick(quick)) { showToast('Gagal menyimpan', 'err'); return; }
  closeSheet('quick-sheet');
  render();
  showToast('Jajan Cepat disimpan');
});

document.getElementById('quick-delete').addEventListener('click', () => {
  const quick = readQuick();
  const target = quick.find(q => q.id === qEditing.id);
  if (!target) return;
  openConfirm('Hapus ' + target.name + ' dari Jajan Cepat?',
    '<p class="sub">Tombol ini hilang dari Beranda. Catatan lama tidak ikut terhapus.</p>',
    [
      { label: 'Batal' },
      { label: 'Hapus', kind: 'btn-danger', fn: () => {
        writeQuick(quick.filter(q => q.id !== target.id));
        closeSheet('quick-sheet');
        render();
        showToast('Dihapus dari Jajan Cepat');
      } }
    ]
  );
});

document.getElementById('quick-reset').addEventListener('click', () => {
  openConfirm('Kembalikan preset Jajan Cepat?',
    '<p class="sub">Parkir, Kopi, Gorengan, dan Bensin kembali seperti semula. Catatanmu tidak berubah.</p>',
    [
      { label: 'Batal' },
      { label: 'Kembalikan', fn: () => {
        writeQuick(DEFAULT_QUICK.map(q => Object.assign({}, q)));
        render();
        showToast('Preset dikembalikan');
      } }
    ]
  );
});

/* --------------------------------------------------------------- privasi */

privBtn.addEventListener('click', () => setPrivate(!isPrivate()));
privToggle.addEventListener('click', () => setPrivate(!isPrivate()));
document.addEventListener('privacy-changed', render);

/* ----------------------------------------------------------- saldo awal */

startInput.addEventListener('change', () => {
  const s = readSettings();
  s.startBalance = Math.max(0, Number(startInput.value) || 0);
  writeSettings(s);
  startInput.value = String(s.startBalance);
  showToast('Saldo awal ' + rp(s.startBalance));
});

/* ---------------------------------------------------------------- batas */

limitInput.addEventListener('change', () => {
  const s = readSettings();
  s.dailyLimit = Math.max(0, Number(limitInput.value) || 0);
  writeSettings(s);
  limitInput.value = String(s.dailyLimit);
  showToast(s.dailyLimit > 0 ? 'Batas harian ' + rp(s.dailyLimit) : 'Batas harian dimatikan');
});

/* ---------------------------------------------------------------- rekap */

function buildRekap() {
  const range = periodRange('7d');
  const list = txInRange(readTx(), range);
  const out = list.filter(t => t.type === 'out');
  const inc = sumIn(list);
  const b = bocor(list);
  const lines = [
    'Rekap jajan ' + fullDate(range.from) + ' - ' + fullDate(range.to),
    'Pengeluaran: ' + rp(sumOut(out)),
    'Masuk: ' + rp(inc),
    'Jumlah catatan: ' + list.length
  ];
  if (b.top) {
    lines.push('Terbesar: ' + catOf('out', b.top.cat).label + ' (' + b.share + '%)');
  }
  return lines.join('\n');
}

document.getElementById('share-btn').addEventListener('click', async () => {
  const text = buildRekap();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Rekap jajan', text: text });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast('Rekap disalin ke papan klip');
  } catch (e) {
    showToast('Peramban ini tidak bisa membagikan teks', 'err');
  }
});

/* ------------------------------------------------------------- cadangan */

function exportBackup() {
  const data = {
    app: 'catat-uang',
    version: 2,
    exportedAt: new Date().toISOString(),
    transactions: readTx(),
    quick: readQuick(),
    settings: readSettings()
  };
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catat-uang-' + todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('Cadangan disimpan');
  } catch (e) {
    showToast('Gagal membuat berkas cadangan', 'err');
  }
}

document.getElementById('export-btn').addEventListener('click', exportBackup);

const importFile = document.getElementById('import-file');
document.getElementById('import-btn').addEventListener('click', () => importFile.click());

importFile.addEventListener('change', async () => {
  const file = importFile.files && importFile.files[0];
  importFile.value = '';
  if (!file) return;
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch (e) {
    showToast('Berkas itu bukan cadangan yang valid', 'err');
    return;
  }
  const raw = Array.isArray(data) ? data : data && data.transactions;
  if (!Array.isArray(raw)) {
    showToast('Berkas itu bukan cadangan Catat Uang', 'err');
    return;
  }
  const good = raw.filter(validTx);
  const skipped = raw.length - good.length;
  if (good.length === 0) {
    showToast('Tidak ada catatan valid di berkas itu', 'err');
    return;
  }
  const body =
    '<p class="sub">' + good.length + ' catatan siap dimuat, total pengeluaran ' + rp(sumOut(good)) + '.</p>' +
    (skipped > 0 ? '<p class="faint">' + skipped + ' baris tidak valid akan dilewati.</p>' : '') +
    '<p class="faint">Hanya catatan yang dimuat. Preset dan pengaturan tidak diubah.</p>';
  openConfirm('Muat cadangan?', body, [
    { label: 'Batal' },
    { label: 'Gabung', fn: () => mergeImport(good) },
    { label: 'Gantikan', kind: 'btn-danger', fn: () => replaceImport(good) }
  ]);
});

function mergeImport(incoming) {
  const have = new Set(readTx().map(t => t.id));
  const merged = readTx().concat(incoming.filter(t => !have.has(t.id)));
  if (!writeTx(merged)) { showToast('Gagal menyimpan', 'err'); return; }
  render();
  showToast(merged.length + ' catatan sekarang tersimpan');
}

function replaceImport(incoming) {
  if (!writeTx(incoming)) { showToast('Gagal menyimpan', 'err'); return; }
  setDemo(false);
  render();
  showToast(incoming.length + ' catatan dimuat');
}

/* ---------------------------------------------------------------- reset */

document.getElementById('reset-btn').addEventListener('click', () => {
  openConfirm('Hapus semua catatan?',
    '<p class="sub">Semua catatan di perangkat ini hilang permanen. Preset Jajan Cepat tetap ada.</p>' +
    '<p class="faint">Belum punya cadangan? Simpan dulu lewat tombol di atas.</p>',
    [
      { label: 'Batal' },
      { label: 'Hapus semua', kind: 'btn-danger', fn: () => {
        clearAllData();
        render();
        showToast('Semua catatan dihapus');
      } }
    ]
  );
});

/* ----------------------------------------------------------------- init */

render();
renderInstallCard();

/* #nama and #batas both arrive as deep links from Beranda. */
if (location.hash.length > 1) {
  try {
    const target = document.querySelector(location.hash);
    if (target) target.scrollIntoView({ block: 'start' });
  } catch (e) { /* malformed hash: stay at the top */ }
}
