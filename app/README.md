# Catat Uang

PWA pencatat jajan harian untuk pelajar/mahasiswa. Tanpa akun, tanpa server,
tanpa iklan. Semua data tinggal di `localStorage` perangkat.

Arah desain dan alasan setiap keputusan visual: [`DESIGN.md`](DESIGN.md).

## Menjalankan

Service worker tidak jalan lewat `file://`, jadi jalankan lewat server lokal:

```bash
cd app
npx serve .          # atau: python -m http.server 8080
```

Lalu buka `http://localhost:3000` (atau `:8080`). Tanpa server, aplikasi tetap
terbuka dan berfungsi, tapi mode offline dan "pasang di layar utama" tidak aktif.

## Struktur

```text
app/
├── index.html        Beranda: sisa saldo, batas harian, Jajan Cepat, Bocor Halus
├── tambah.html       Catat transaksi: nominal, kategori, tanggal, catatan
├── riwayat.html      Daftar + filter, ketuk untuk ubah, hapus dengan urungkan
├── analitik.html     Periode (hari ini / 7 hari / bulan ini), grafik, per kategori
├── pengaturan.html   Privasi, saldo awal, batas harian, Jajan Cepat, rekap, reset
├── css/style.css     Design token + seluruh komponen (tanpa framework)
├── css/fonts.css     @font-face lokal
├── fonts/            Plus Jakarta Sans + subset Material Symbols (45 ikon)
├── icons/            Ikon PNG hasil tools/make-icons.js
├── js/app.js         Data, tanggal, uang, sheet, toast (logika bisa dites Node)
├── js/navigation.js  Nav pill + registrasi service worker
└── js/*.js           Logika tiap halaman
tests/logic.test.js   Tes logika murni (tanggal, uang, agregasi, escape)
tests/ui-audit.test.js Tes struktur: id, kelas CSS, shell, aset, manifest, SW
tools/make-icons.js   Pembuat ikon PNG, tanpa dependensi
tools/bump-cache.js   Penghitung nama cache service worker dari isi aset
tools/check-contrast.js Pemeriksa kontras token warna
```

## Fitur

- **Sapaan bernama**: Beranda menyapa dengan namamu dan emoji, ikut jam
  perangkat (Pagi/Siang/Sore/Malam). Nama diisi di menu Data; kalau kosong,
  sapaan jadi "Halo!".
- **Sisa saldo**: angka besar di Beranda adalah uang yang masih kamu pegang —
  saldo awal + semua pemasukan − semua pengeluaran. Tambah 203rb lalu keluar
  50rb, angkanya jadi 153rb. Saldo awal diatur di menu Data.
- **Jajan Cepat**: empat tombol di Beranda yang mencatat sekali ketuk, lengkap
  dengan tombol urungkan di toast. Diedit di menu Data.
- **Bocor Halus**: kategori pengeluaran terbesar beserta porsinya, 7 hari di
  Beranda dan sesuai periode di Analitik.
- **Batas harian opsional**: muncul sebagai progress bar di Beranda. Isi 0 untuk
  mematikan.
- **Privasi**: satu sakelar yang menyembunyikan semua angka di semua halaman.
  Posisinya tersimpan di perangkat.
- **Cadangan**: ekspor JSON, impor dengan pratinjau dan pilihan gabung/gantikan.
- **Bagikan rekap**: ringkasan 7 hari sebagai teks, lewat Web Share atau papan
  klip.
- **Offline**: seluruh aset (font, ikon, CSS, JS) di-cache service worker.

## Data

Kunci `localStorage`:

| Kunci | Isi |
|---|---|
| `catat_uang_tx_v2` | daftar transaksi |
| `catat_uang_quick_v2` | preset Jajan Cepat |
| `catat_uang_settings_v2` | nama, saldo awal, batas harian, periode terakhir |
| `catat_uang_demo_v2` | penanda data contoh |
| `catat_uang_private_v2` | sakelar privasi |

Tidak ada permintaan jaringan ke pihak ketiga. Font dan ikon di-host lokal.

Data contoh hanya dimuat kalau kamu menekan "Muat data contoh" di Beranda kosong,
ditandai dengan baris "Data contoh, bukan catatanmu" dan hilang lewat tombol di
baris itu atau lewat reset.

## Ikon

```bash
node tools/make-icons.js
```

Menghasilkan `app/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`.

## Ikon Material Symbols

Font ikon di-subset ke 45 glyph. Kalau memakai nama ikon baru, tambahkan ke
daftar `$icons` di perintah subset, lalu unduh ulang:

```bash
curl -A "Mozilla/5.0" "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined&text=<nama,ikon,terpisah,koma>&display=swap"
```

Simpan berkasnya sebagai `app/fonts/ms-subset.woff2` dan perbarui URL di
`css/fonts.css`.

## Tes

```bash
node tests/logic.test.js       # logika murni
node tests/ui-audit.test.js    # struktur halaman + aset
node tools/check-contrast.js   # kontras token warna
```

`logic.test.js` menjalankan `js/app.js` di dalam sandbox `vm` dengan tiruan
`localStorage`/`document`, jadi sumber yang diuji sama dengan yang dikirim ke
peramban. Cakupannya: tanggal lokal, periode, format rupiah, escape, agregasi,
Bocor Halus, dan siklus hidup preset Jajan Cepat.

`ui-audit.test.js` tidak butuh peramban. Ia membaca berkas yang sama dengan yang
dimuat peramban dan memeriksa sambungan yang biasanya putus diam-diam: setiap
`getElementById` punya elemen di markup atau template runtime, setiap kelas CSS
punya aturan, tiap halaman memuat `app.js` → `navigation.js` → skrip halaman,
tidak ada aset pihak ketiga, semua `href`/`src` lokal ada, `sw.js` mem-precache
semua berkas yang dikirim dan tidak menyebut berkas yang sudah dihapus, serta
ikon `manifest.json` benar-benar ada.

Ketiganya keluar dengan kode 1 saat gagal, jadi bisa dipakai di pemeriksaan
sebelum unggah.

## Versi cache service worker

`CACHE` di `sw.js` diturunkan dari isi aset, bukan diketik manual:

```bash
node tools/bump-cache.js          # tulis ulang nama cache
node tools/bump-cache.js --check  # gagal kalau nama sudah basi
```

Alurnya: tambahkan berkas baru ke `ASSETS` di `sw.js`, lalu jalankan
`bump-cache.js`. Skrip itu menolak jalan kalau ada berkas yang dikirim tapi
tidak di-precache, atau sebaliknya. Nama cache berubah hanya kalau isi aset
berubah, jadi build yang sama tidak memaksa peramban mengunduh ulang.

