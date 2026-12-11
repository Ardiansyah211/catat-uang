/* WCAG 2.1 contrast check for the palette in app/css/style.css.
   Run: node tools/check-contrast.js
   Text needs 4.5:1, meaningful graphics and UI state need 3:1. */

'use strict';

const hex = h => {
  const s = h.replace('#', '');
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
};

const lum = rgb => {
  const f = c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = rgb.map(f);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a, b) => {
  const la = lum(hex(a));
  const lb = lum(hex(b));
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
};

/* [foreground, background, minimum, where it is used] */
const PAIRS = [
  ['#F3F3F0', '#0A0A0B', 4.5, 'teks utama di kanvas'],
  ['#A6A6A0', '#0A0A0B', 4.5, '--ink-2 di kanvas'],
  ['#8A8A83', '#0A0A0B', 4.5, '--ink-3 / .faint di kanvas'],
  ['#F3F3F0', '#141416', 4.5, 'teks utama di kartu'],
  ['#A6A6A0', '#141416', 4.5, '--ink-2 di kartu'],
  ['#8A8A83', '#141416', 4.5, '.faint, .tx-s, .label di kartu'],
  ['#F3F3F0', '#1C1C1F', 4.5, 'teks di dalam input/well'],
  ['#8A8A83', '#1C1C1F', 4.5, 'placeholder di input'],
  ['#CDFB5B', '#0A0A0B', 4.5, 'aksen lime sebagai teks di kanvas'],
  ['#CDFB5B', '#141416', 4.5, 'aksen lime sebagai teks di kartu'],
  ['#0A0A0B', '#CDFB5B', 4.5, 'teks di atas permukaan lime'],
  ['#3E4A15', '#CDFB5B', 4.5, '--on-lime-2 di kartu batas harian'],
  ['#FF8B7A', '#0A0A0B', 4.5, 'saldo minus di kanvas'],
  ['#FF9C8F', '#141416', 4.5, 'banner galat di kartu'],
  ['#0E0E10', '#FFFFFF', 4.5, 'teks di panel putih transaksi'],
  ['#56565A', '#FFFFFF', 4.5, 'teks sekunder di panel putih'],
  ['#71717A', '#FFFFFF', 4.5, '.faint di panel putih'],
  ['#15803D', '#FFFFFF', 4.5, 'nominal masuk di panel putih'],
  ['#0A0A0B', '#F3F3F0', 4.5, 'toast terang'],
  ['#15803D', '#F3F3F0', 3, 'ikon sukses di toast'],
  ['#B42318', '#F3F3F0', 3, 'ikon galat di toast'],
  ['#6A6A74', '#141416', 3, 'batang chart (grafik bermakna)'],
  ['#CDFB5B', '#141416', 3, 'batang chart hari ini'],
  ['#F3F3F0', '#1C1C1F', 3, 'ikon di tile kategori'],
  ['#56565A', '#FFFFFF', 4.5, 'baris "catatan lagi" di panel putih'],
  ['#26262A', '#0A0A0B', 1, 'garis pemisah (dekoratif)']
];

let fail = 0;
PAIRS.forEach(([fg, bg, min, use]) => {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) fail++;
  console.log(
    (ok ? 'ok   ' : 'GAGAL') + ' ' + fg + ' on ' + bg +
    ' = ' + r.toFixed(2) + ' (min ' + min + ')  ' + use
  );
});

console.log('\n' + (PAIRS.length - fail) + ' lolos, ' + fail + ' gagal');
process.exit(fail ? 1 : 0);
