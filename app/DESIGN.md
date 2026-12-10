# Catat Uang — Arah Desain

Status: aktif. Setiap keputusan visual di bawah ini punya alasan. Kalau ada yang
bertabrakan dengan kode, kodenya yang salah.

## Pengguna dan konteks

Pelajar/mahasiswa Indonesia. Pencatatan jajan harian: parkir, kopi, gorengan,
bensin, pulsa. Uang tunai dan QRIS kecil. Sering mencatat di sela kegiatan, jadi
satu ketukan harus langsung jalan. Tanpa akun, tanpa server, data tersimpan di
perangkat.

## Bahasa visual

Kanvas abu hangat, kartu putih tanpa border, satu kartu emerald gelap sebagai
titik fokus, satu aksen hijau, radius besar, angka tabular. Pemisahan objek lewat
nada dan ruang, bukan garis.

| Token | Nilai |
|---|---|
| Kanvas | `#EFEFEC` |
| Permukaan | `#FFFFFF` |
| Tinta (hero, teks utama) | `#1B1B1D` |
| Tinta redup | `#555555` |
| Tinta samar (label kecil, placeholder) | `#6B6B6B` |
| Tinta sekunder di kartu hero | `#B4B4B4` |
| Garis pemisah | `#E4E4E0` |
| Track sakelar mati | `#949490` |
| Aksen hijau (isi) | `#16A34A` |
| Aksen hijau (teks) | `#146C38` |
| Tint ikon | hijau `#16A34A`, oranye `#EA580C`, biru `#2563EB`, ungu `#7C3AED` |
| Bahaya | `#DC2626` |
| Radius | kartu 24, tile 20, chip 12, pill 9999, lingkaran 50% |
| Bayangan | `0 1px 2px rgba(27,27,29,.05)` dan `0 8px 24px rgba(27,27,29,.10)` |

## Tujuh elemen tanda tangan

1. **Kartu hero emerald gelap** sebagai satu-satunya titik fokus. Bukan bidang
   rata: gradient dari `#122A22` ke `#0A0D0C` dengan satu sumber cahaya hijau di
   kanan atas, kolam teal di sudut bawah, dan kilau 1px di tepi atas. Angkanya
   putih memudar ke mint, jadi menyatu dengan cahaya kartu. Glow dibatasi 20%
   alpha supaya label 12px tetap 4,5:1 di titik paling terang. Tanpa tekstur
   garis: pola garis hanya dipakai di isian bar chart, sebagai pembeda batang
   dari kanvas. Angka besarnya **sisa saldo** (saldo awal + masuk − keluar),
   bukan total jajan hari ini; pecahannya duduk di tiga kolom kecil di bawah
   (Saldo awal / Masuk / Keluar) supaya angka besar itu bisa diperiksa sendiri.
2. **Empat lingkaran Jajan Cepat di dalam hero.** Ide produk terbaik ini
   mendapat rumah di layar pertama, dengan bahan kaca yang sama seperti kontrol
   lain di atas hero.
3. **Lingkaran putih = tab aktif** (pada bar gelap). **Lingkaran hijau = catat
   transaksi.** Satu motif, dua arti. Lingkaran putih membungkus ikon saja;
   label duduk di bawahnya dengan tinta putih. Lingkaran yang cukup lebar untuk
   memuat label berhenti jadi lingkaran, dan yang cukup sempit membiarkan label
   meluber ke bar gelap lalu hilang.
4. **Progress bar tipis** yang selalu berpasangan dengan persentase dan satu
   baris penjelas. Dipakai di batas harian, Bocor Halus, dan analitik kategori.
5. **Tile ikon kategori:** kotak putih membulat, satu ikon bertinta.
6. **Bar chart bergaris** di Analitik. Murni CSS, tanpa library grafik.
7. **Sapaan bernama di Beranda.** Avatar lingkaran gradient hijau (inisial nama)
   + "Pagi, Ardiansyah! 👋" 19/800, tanggal di baris kedua. Sapaan mengikuti jam
   perangkat (Pagi 4–10, Siang 11–14, Sore 15–18, Malam 19–3) karena aplikasi ini
   offline: tidak ada jam server yang bisa dipercaya. Nama kosong → "Halo!" dan
   baris kedua berubah jadi ajakan mengisi nama, jadi layar pertama tidak pernah
   terasa setengah jadi. Seluruh baris adalah tautan ke isian nama di Data —
   sapaan sekaligus jalan pintas mengubahnya. Emoji ombak adalah elemen
   terpisah dari teks, sehingga nama panjang terpotong elipsis tanpa memakan
   emoji; nama > 20 karakter turun ke 15px supaya tetap satu baris.

## Aturan peran warna

- **Putih = status aktif** di atas warna gelap atau abu.
- **Hitam `#1B1B1D` = aksi utama** (Simpan, Hapus, Terapkan).
- **Hijau = uang masuk dan tombol catat.** Tidak ada warna lain untuk arti.
- **Empat tint ikon** hanya di tile 40px sebagai penanda kelompok kategori.
  Alasan dibatasi empat: warna mengubah makna, ikon membedakan kategori detail.

## Tipografi

Plus Jakarta Sans. Alasan: dirancang di Jakarta, cocok untuk Bahasa Indonesia,
dan angkanya geometris terbuka sehingga nominal mudah dibaca. Skala: 40/800
angka hero, 20/700 judul halaman, 16/700 judul seksi, 15/600 baris, 13/500 isi,
12/600 label. Semua nominal memakai `tabular-nums`.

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
termasuk pseudo-element view transition dan bar chart.

Satu gerak yang sengaja hanya sekali: emoji 👋 di sapaan melambai dua kali
(1,5s) saat Beranda dibuka, lalu diam. Sapaan yang melambai terus berubah dari
ramah jadi gelisah.

## Yang dilarang

- Border 1px di setiap baris atau kartu.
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
