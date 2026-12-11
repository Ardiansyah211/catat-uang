# Catat Uang — Arah Desain

Status: aktif. Setiap keputusan visual di bawah ini punya alasan. Kalau ada yang
bertabrakan dengan kode, kodenya yang salah.

## Pengguna dan konteks

Pelajar/mahasiswa Indonesia. Pencatatan jajan harian: parkir, kopi, gorengan,
bensin, pulsa. Uang tunai dan QRIS kecil. Sering mencatat di sela kegiatan, jadi
satu ketukan harus langsung jalan. Tanpa akun, tanpa server, data tersimpan di
perangkat.

## Bahasa visual

Kanvas hampir hitam, kartu senada dengan garis rambut 1px, satu aksen lime, satu
panel putih untuk buku besar, dan angka tabular besar. Pemisahan objek lewat
garis tipis dan nada, bukan bayangan. Tidak ada gradient, tidak ada kaca, tidak
ada aksen kedua: warna adalah informasi, bukan hiasan.

| Token | Nilai |
|---|---|
| Kanvas | `#0A0A0B` |
| Permukaan (kartu) | `#141416` |
| Permukaan cekung (input, tile, chip) | `#1C1C1F` |
| Tinta utama | `#F3F3F0` |
| Tinta sekunder | `#A6A6A0` |
| Tinta samar (label, placeholder) | `#8A8A83` |
| Garis rambut | `#26262A` |
| Garis kontrol (pill, input) | `#33333A` |
| Aksen lime | `#CDFB5B` |
| Teks di atas lime | `#0A0A0B` |
| Teks sekunder di atas lime | `#3E4A15` |
| Bahaya | `#FF6B5A` |
| Panel putih (transaksi) | `#FFFFFF` dengan tinta `#0E0E10` |
| Radius | kartu 22, tile 16, input 14, pill 9999, lingkaran 50% |
| Bayangan | hanya nav dan toast: `0 10px 30px rgba(0,0,0,.45)` |

Rasio kontras yang dijaga ada di `tools/check-contrast.js` (25 pasang). Teks
sekecil apa pun di aplikasi ini minimal 4,5:1; grafik minimal 3:1.

## Tujuh elemen tanda tangan

1. **Saldo sebagai angka, bukan kartu.** Angka 42px duduk langsung di kanvas,
   dengan `Rp` 19px abu-abu di kirinya. Membungkusnya dalam kartu hanya
   menambah kotak yang harus dibaca sebelum angkanya. Pecahan (saldo awal /
   masuk / keluar) jadi satu baris tiga kolom di bawah garis rambut, supaya
   angka besar itu bisa diperiksa sendiri.
2. **Satu permukaan lime per layar, dan itu tombol catat.** Di Beranda: pill
   "Catat" 46px berisi ikon `+`. Tidak ada kartu lime lagi — kartu batas harian
   sudah dibuang bersama fiturnya, karena widget yang harus diatur dulu bukan
   yang dipakai orang tiap hari. Tombol catat di nav tetap lime: warnanya sama
   karena aksinya sama.
3. **Panel putih untuk buku besar.** Satu-satunya permukaan terang di aplikasi,
   memuat transaksi terakhir. Di dalamnya token warna dibalik (`--ink`,
   `--line`, `--pos`), jadi komponen baris yang sama terbaca gelap-di-terang
   tanpa kelas baru.
4. **Pill bergaris, bukan tombol besar.** Aksi di Beranda (Catat / Riwayat /
   Analitik) adalah pill 46px bergaris rambut dengan ikon kecil. Yang pertama
   terisi lime karena itulah aksi yang paling sering dipakai di layar itu.
   Tombol penuh hanya untuk aksi utama halaman lain (Simpan Catatan).
5. **Nav dengan lozenge lime.** Tab aktif ditandai lozenge lime di belakang
   ikon saja, labelnya tetap abu. Tombol catat di tengah kotak lime 44px.
6. **Tile ikon netral.** Satu kotak `#1C1C1F` untuk semua kategori; bentuk ikon
   yang membedakan, bukan warna. Empat pastel di kanvas hampir hitam hanya
   menambah bising.
7. **Sapaan bernama di Beranda.** Avatar lingkaran (inisial) + "Pagi,
   Ardiansyah! 👋" 19/700, tanggal 12px di baris kedua. Sapaan ikut jam
   perangkat (Pagi 4–10, Siang 11–14, Sore 15–18, Malam 19–3) karena aplikasi
   ini offline: tidak ada jam server yang bisa dipercaya. Nama kosong → "Halo!"
   dan baris kedua berubah jadi ajakan mengisi nama, jadi layar pertama tidak
   pernah terasa setengah jadi. Seluruh baris adalah tautan ke isian nama.
   Emoji ombak adalah elemen terpisah dari teks, sehingga nama panjang terpotong
   elipsis tanpa memakan emoji; nama > 20 karakter turun ke 15px.

## Aturan peran warna

- **Lime = uang masuk, keadaan aktif, dan aksi utama.** Tidak ada arti lain.
- **Putih `#F3F3F0` = teks.** Bukan tombol, bukan latar kartu.
- **Panel putih = buku besar.** Hanya satu per layar (Beranda), tiga baris
  terakhir plus satu baris "n catatan lagi". Tombol di dalamnya membalik jadi
  gelap, bukan lime: tiga objek lime di satu layar berhenti jadi aksen.
- **Merah = bahaya dan saldo minus.** Tidak dipakai untuk "pengeluaran";
  pengeluaran cukup tanda minus.
- Tidak ada aksen kedua. Biru/ungu/oranye sudah dihapus dari token maupun data
  kategori.

## Tipografi

Plus Jakarta Sans. Alasan: dirancang di Jakarta, cocok untuk Bahasa Indonesia,
dan angkanya geometris terbuka sehingga nominal mudah dibaca. Skala: 42/700
saldo, 30/700 total di kartu grafik, 19/700 sapaan,
18/700 judul halaman, 14/700 judul seksi, 13/600 baris, 12/500 isi, 11/600
label. Semua nominal memakai `tabular-nums`.

`Rp` selalu lebih kecil dan lebih redup daripada angkanya. Itu yang membuat
nominal panjang terbaca sebagai satu objek, bukan tiga.

Label seksi memakai huruf normal, bukan huruf besar berjarak lebar.

## Gerak

Gerak dipakai untuk menjelaskan perubahan, bukan menghias. Tiga aturan:

1. **Kalau angkanya berubah, angkanya bergerak.** Saldo tidak pernah melompat:
   ia ber-tween 620ms dengan ease-out kubik, dari nilai lama ke nilai baru.
2. **Perpindahan halaman terasa seperti perpindahan layar.** `@view-transition`
   membuat konten naik 8px sambil memudar, dan nav diangkat ke layer sendiri
   (`view-transition-name: nav`) supaya tidak ikut berkedip. Peramban yang tidak
   mendukung cukup mengabaikannya — tidak ada fallback JS yang perlu dirawat.
3. **Umpan balik sentuh harus instan.** Skala 0.97 pada `:active`, 8ms getar di
   aksi yang mengubah data, dan sheet yang bisa ditarik turun dari handle.
   Ambang tutup: 90px atau kecepatan 0.45px/ms. Di bawah ambang, sheet kembali
   lewat spring teredam kritis (bukan cubic-bezier) supaya terasa mengikuti
   kecepatan lepas jari. Sengaja tanpa overshoot: sheet menempel di tepi bawah,
   memantul ke atas akan membuka celah dan memperlihatkan halaman di baliknya.
   Latar ikut meredup sebanding jarak tarik.

Getar hanya untuk aksi yang **mengubah data** (Jajan Cepat, simpan). Navigasi
dan filter tidak bergetar — getar di setiap ketukan jadi bising, bukan informasi.

Durasi: 120ms untuk umpan balik, 240–620ms untuk perubahan state, tidak ada yang
lebih lama dari 1,2s. Semua dimatikan di `prefers-reduced-motion: reduce`,
termasuk pseudo-element view transition, bar chart, dan lambaian emoji.

Satu gerak yang sengaja hanya sekali: emoji 👋 di sapaan melambai dua kali
(1,5s) saat Beranda dibuka, lalu diam. Sapaan yang melambai terus berubah dari
ramah jadi gelisah.

## Yang dilarang

- Gradient sebagai latar kartu atau tombol.
- Kaca/blur selain topbar yang menempel saat scroll.
- Aksen kedua, atau warna kategori sebagai pembeda.
- Border 1px di setiap baris **dan** bayangan di kartu yang sama.
- Label huruf besar berlebihan.
- Angka memakai font monospace.
- Data contoh tersembunyi sebagai data nyata.
- Klaim yang tidak bisa dibuktikan, misalnya "privat" atau "offline", kalau
  kodenya belum benar-benar begitu.
- Menimpa nominal preset Jajan Cepat tanpa izin pengguna.

## Ikon dan font

Material Symbols dan Plus Jakarta Sans di-host lokal di `app/fonts`, subset lewat
`css/fonts.css`. Kalau menambah ikon baru, daftarkan di `text=` pada perintah
subset di `README.md`, lalu jalankan ulang.

## Angka

Format `Rp 1.000.000`. Tanggal memakai zona waktu perangkat, bukan UTC. Label
hari memakai bentuk manusiawi: "Hari ini", "Kemarin", "24 Mei".
