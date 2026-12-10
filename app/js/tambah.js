'use strict';

/* Tambah: satu layar, nominal default 0, tanpa dompet, tanpa merchant. */

const amountEl = document.getElementById('amount');
const noteEl = document.getElementById('note');
const catGrid = document.getElementById('cat-grid');
const dateInput = document.getElementById('date-input');
const errBox = document.getElementById('form-error');
const errText = document.getElementById('form-error-text');

const state = { type: 'out', cat: CATEGORIES[0].id, date: todayISO(), pick: false };

function groupDigits(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

function readAmount() {
  return Number(String(amountEl.value).replace(/\D/g, '')) || 0;
}

function setAmount(n) {
  amountEl.value = groupDigits(String(Math.max(0, Math.round(n))));
}

function showError(msg) {
  errText.textContent = msg;
  errBox.classList.remove('hidden');
}

function hideError() { errBox.classList.add('hidden'); }

function renderCats() {
  const list = state.type === 'in' ? INCOME_CATEGORIES : CATEGORIES;
  if (!list.some(c => c.id === state.cat)) state.cat = list[0].id;
  catGrid.innerHTML = list.map(c =>
    '<button type="button" class="cat' + (c.id === state.cat ? ' on' : '') + '"' +
      ' data-cat="' + c.id + '" aria-pressed="' + (c.id === state.cat) + '">' +
      '<span class="tile t-' + c.tint + '"><span class="material-symbols-outlined ic-18">' + c.icon + '</span></span>' +
      '<span>' + esc(c.label) + '</span>' +
    '</button>'
  ).join('');
}

function syncDateUI() {
  document.getElementById('form-date-label').textContent = fullDate(state.date);
  dateInput.value = state.date;
  dateInput.max = todayISO();
  dateInput.classList.toggle('hidden', !state.pick);
  document.querySelectorAll('#date-seg .seg-b').forEach(b => {
    const on = (b.getAttribute('data-date') === 'pick') === state.pick;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

document.getElementById('type-seg').addEventListener('click', e => {
  const btn = e.target.closest('[data-type]');
  if (!btn) return;
  state.type = btn.getAttribute('data-type');
  document.querySelectorAll('#type-seg .seg-b').forEach(b => {
    const on = b === btn;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  renderCats();
});

catGrid.addEventListener('click', e => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  state.cat = btn.getAttribute('data-cat');
  renderCats();
});

document.getElementById('chip-row').addEventListener('click', e => {
  const btn = e.target.closest('[data-add]');
  if (!btn) return;
  setAmount(readAmount() + Number(btn.getAttribute('data-add')));
  hideError();
});

amountEl.addEventListener('input', () => {
  const before = amountEl.value.replace(/\D/g, '');
  const grouped = groupDigits(before);
  /* Regroup only while typing forward, so backspace is never blocked
     by a separator being re-inserted. Canonical form is applied on blur. */
  if (grouped !== amountEl.value && before.length > (amountEl.dataset.len || '0').length) {
    const end = amountEl.selectionStart === amountEl.value.length;
    amountEl.value = grouped;
    if (end) amountEl.setSelectionRange(grouped.length, grouped.length);
  }
  amountEl.dataset.len = String(before.length);
  hideError();
});

amountEl.addEventListener('focus', () => amountEl.select());

amountEl.addEventListener('blur', () => setAmount(readAmount()));

document.getElementById('date-seg').addEventListener('click', e => {
  const btn = e.target.closest('[data-date]');
  if (!btn) return;
  state.pick = btn.getAttribute('data-date') === 'pick';
  if (!state.pick) state.date = todayISO();
  syncDateUI();
  if (state.pick) dateInput.focus();
});

dateInput.addEventListener('change', () => {
  if (!dateInput.value) return;
  state.date = dateInput.value > todayISO() ? todayISO() : dateInput.value;
  syncDateUI();
});

document.getElementById('cancel-btn').addEventListener('click', () => {
  if (history.length > 1) history.back();
  else location.href = 'index.html';
});

document.getElementById('save-btn').addEventListener('click', () => {
  const amount = readAmount();
  if (amount <= 0) {
    showError('Nominal masih 0. Isi nominalnya dulu.');
    amountEl.focus();
    return;
  }
  const saved = addTx({
    type: state.type,
    amount: amount,
    cat: state.cat,
    date: state.date,
    note: noteEl.value.trim()
  });
  if (saved) tap();
  if (!saved) {
    showError('Gagal menyimpan. Penyimpanan penuh atau diblokir perangkat.');
    return;
  }
  hideError();
  setAmount(0);
  amountEl.dataset.len = '1';
  noteEl.value = '';
  showToast('Tersimpan · ' + rp(amount), 'ok', {
    label: 'Selesai',
    fn: () => { location.href = 'index.html'; }
  });
});

renderCats();
syncDateUI();
setAmount(0);
amountEl.dataset.len = '1';
