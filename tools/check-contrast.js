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
  ['#1B1B1D', '#EFEFEC', 4.5, 'teks utama di kanvas'],
  ['#1B1B1D', '#FFFFFF', 4.5, 'teks utama di kartu'],
  ['#555555', '#EFEFEC', 4.5, '--ink-2 di kanvas'],
  ['#555555', '#FFFFFF', 4.5, '--ink-2 di kartu'],
  ['#555555', '#E6E6E2', 4.5, 'label seg aktif/nonaktif'],
  ['#6B6B6B', '#EFEFEC', 4.5, '--ink-3 / .faint di kanvas'],
  ['#6B6B6B', '#FFFFFF', 4.5, '.faint, .tx-time, placeholder, .stat-k'],
  ['#6B6B6B', '#F6F6F3', 4.5, 'teks redup saat baris ditekan'],
  ['#9A9A9A', '#1B1B1D', 4.5, 'label hero, quick-s, nav nonaktif'],
  ['#FFFFFF', '#1B1B1D', 4.5, 'teks di hero dan nav'],
  ['#146C38', '#FFFFFF', 4.5, 'nominal uang masuk di kartu'],
  ['#146C38', '#EFEFEC', 4.5, 'subtotal uang masuk di kanvas'],
  ['#146C38', '#E7F6EC', 4.5, 'badge persentase'],
  ['#DC2626', '#FFFFFF', 4.5, 'teks bahaya di kartu'],
  ['#FFFFFF', '#DC2626', 4.5, 'teks tombol bahaya'],
  ['#991B1B', '#FDECEC', 4.5, 'banner galat'],
  ['#FFFFFF', '#1B1B1D', 4.5, 'toast'],
  ['#4ADE80', '#1B1B1D', 4.5, 'aksi toast (Urungkan)'],
  ['#16A34A', '#FFFFFF', 3, 'isi progress bar'],
  ['#16A34A', '#1B1B1D', 3, 'lingkaran catat di nav'],
  ['#16A34A', '#FFFFFF', 3, 'sakelar aktif (state UI)'],
  ['#949490', '#FFFFFF', 3, 'sakelar mati: track vs kartu'],
  ['#FFFFFF', '#949490', 3, 'sakelar mati: knob vs track'],
  ['#FFFFFF', '#16A34A', 3, 'sakelar hidup: knob vs track'],
  ['#1B1B1D', '#FFFFFF', 4.5, 'ikon tab aktif di lingkaran putih'],
  ['#FFFFFF', '#1B1B1D', 4.5, 'label tab aktif di bar gelap'],
  ['#B4B4B4', '#122A22', 4.5, '--hero-ink di stop terang gradient hero'],
  ['#B4B4B4', '#15492E', 4.5, '--hero-ink di puncak glow hijau hero'],
  ['#FFFFFF', '#15492E', 4.5, 'angka hero di puncak glow'],
  ['#4ADE80', '#122A22', 4.5, 'tautan saldo awal + total masuk di hero'],
  ['#FFB69E', '#122A22', 3, 'angka hero saat saldo minus (teks 40px)'],
  ['#B4B4B4', '#22352F', 4.5, 'label "Masuk" di track seg kaca'],
  ['#E4E4E0', '#FFFFFF', 1, 'garis pemisah (dekoratif)'],
  ['#6B6B6B', '#FFFFFF', 3, 'ikon empty state'],
  ['#6B6B6B', '#EFEFEC', 3, 'ikon di lingkaran empty state'],
  ['#06251A', '#22C55E', 4.5, 'inisial avatar: stop tergelap gradient'],
  ['#06251A', '#B6F5CE', 4.5, 'inisial avatar: stop terang gradient']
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
