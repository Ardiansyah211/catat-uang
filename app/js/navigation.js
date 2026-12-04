'use strict';

/* Bottom nav pill + service worker registration.
   The nav is rendered here so the markup is identical on all five pages. */

const NAV_ITEMS = [
  { file: 'index.html',     label: 'Beranda',  icon: 'home' },
  { file: 'riwayat.html',   label: 'Riwayat',  icon: 'receipt_long' },
  { file: 'analitik.html',  label: 'Analitik', icon: 'bar_chart' },
  { file: 'pengaturan.html',label: 'Data',     icon: 'tune' }
];

function currentFile() {
  const path = location.pathname.replace(/\\/g, '/');
  const name = path.split('/').pop();
  return name === '' ? 'index.html' : name;
}

function renderNav() {
  const host = document.getElementById('nav');
  if (!host) return;
  const here = currentFile();
  let html = '<div class="nav-in">';
  NAV_ITEMS.forEach((item, i) => {
    if (i === 2) html += navFab();
    const active = item.file === here;
    html += '<a class="nav-i' + (active ? ' active' : '') + '" href="' + item.file + '"' +
      (active ? ' aria-current="page"' : '') + '>' +
      '<span class="material-symbols-outlined">' + item.icon + '</span>' +
      '<span>' + item.label + '</span></a>';
  });
  html += '</div>';
  host.innerHTML = html;
}

function navFab() {
  const active = currentFile() === 'tambah.html';
  return '<a class="nav-i" href="tambah.html" aria-label="Catat transaksi"' +
    (active ? ' aria-current="page"' : '') + ' style="gap:0">' +
    '<span class="nav-fab"><span class="material-symbols-outlined ic-24">add</span></span>' +
    '</a>';
}

/* ------------------------------------------------------------------- SW */

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) {
          showToast('Versi baru siap. Muat ulang halaman.', 'warn', {
            label: 'Muat ulang',
            fn: () => location.reload()
          });
        }
      });
    });
  }).catch(() => { /* offline or unsupported: app still works from cache */ });
}

renderNav();
registerSW();
