# Catat Uang

PWA pencatat jajan harian untuk pelajar/mahasiswa. Tanpa akun, tanpa server,
tanpa iklan. Seluruh data tinggal di `localStorage` perangkat.

Aplikasi yang di-deploy ada di folder [`app/`](app/). Arah desain dan alasan
setiap keputusan visual: [`app/DESIGN.md`](app/DESIGN.md).

## Struktur

```text
app/        Situs statis yang di-deploy (5 halaman, CSS, JS, font, ikon, SW)
tests/      Tes logika murni + audit struktur (Node, tanpa dependensi)
tools/      Pembuat ikon, pemeriksa kontras, penanda versi cache SW
PROGRESS.md Catatan keputusan dan hasil verifikasi
```

## Menjalankan lokal

Service worker tidak aktif lewat `file://`, jadi pakai server statis:

```bash
cd app
python -m http.server 8080     # atau: npx serve .
```

Buka `http://localhost:8080`.

## Tes

```bash
node tests/logic.test.js       # tanggal, uang, agregasi, escape
node tests/ui-audit.test.js    # id, kelas CSS, shell, aset, manifest, SW
node tools/check-contrast.js   # kontras token warna
node tools/bump-cache.js --check
```

Semua keluar dengan kode 1 saat gagal, jadi bisa dipakai sebagai pemeriksaan
sebelum push.

## Deploy: GitHub lalu Vercel

Repo ini menyimpan seluruh proyek, tetapi **Vercel hanya menyajikan `app/`**.
Karena itu Root Directory di Vercel harus diisi `app` (langkah 3).

### 1. Repo lokal (sudah dilakukan)

```bash
git init -b main
git add -A
git commit -m "Catat Uang: PWA pencatat jajan"
```

### 2. Dorong ke GitHub

Login sekali lewat CLI, lalu buat repo dan push:

```bash
gh auth login                  # pilih GitHub.com → HTTPS → login lewat browser
gh repo create catat-uang --private --source=. --remote=origin --push
```

Tanpa `gh`, buat repo kosong di github.com, lalu:

```bash
git remote add origin https://github.com/<user>/catat-uang.git
git push -u origin main
```

### 3. Impor di Vercel

1. Buka vercel.com → **Add New… → Project**.
2. Pilih repo `catat-uang` → **Import**.
3. Di layar konfigurasi, buka **Root Directory** dan pilih **`app`**.
   Framework Preset: **Other**. Build Command: kosongkan. Output Directory:
   kosongkan.
4. **Deploy**.

Vercel memberi domain `*.vercel.app` dengan HTTPS. HTTPS wajib untuk service
worker, jadi PWA dan tombol "Pasang di layar utama" baru benar-benar aktif di
sini, bukan di `file://`.

### 4. Setelah itu

Setiap `git push` ke `main` memicu deploy otomatis. Sebelum push, kalau ada
perubahan aset:

```bash
node tools/bump-cache.js
```

Nama cache di `app/sw.js` diturunkan dari isi aset, jadi peramban hanya
mengunduh ulang saat berkasnya memang berubah.

## Data

Kunci `localStorage`: `catat_uang_tx_v2`, `catat_uang_quick_v2`,
`catat_uang_settings_v2`, `catat_uang_demo_v2`, `catat_uang_private_v2`.
Tidak ada permintaan jaringan ke pihak ketiga; font dan ikon di-host lokal.
