# Ledger — Catat Uang redesign (inline execution)

Plan source: percakapan (review antislop + arah persona A + gambar referensi + 3 gelombang).
Mode: eksekusi inline. Berhenti kapan saja, lanjut dari baris terakhir.

## Rulings (keputusan di luar rencana)

- Ruling: Tidak ada file plan/spec terpisah; percakapan jadi spesifikasi — biaya kalau salah: ambigu saat resume.
- Ruling: Tidak pakai git worktree / commit per tugas; repo `app/` masih tanpa commit, user minta dikerjakan sekarang — biaya: sulit bisect. **Diperbarui 4 Des 2026: user minta deploy ke GitHub lalu Vercel, jadi repo git dibuat di akar proyek (branch `main`) dan `app/.git` yang kosong tanpa commit dipindahkan ke luar proyek. Repo kini mencakup `app/`, `tests/`, `tools/`, dan dokumen; Vercel diarahkan ke Root Directory `app`.**
- Ruling: TDD hanya untuk lapisan logika murni (tanggal/periode/format/escape) lewat file tes Node; UI diverifikasi lewat pemeriksaan DOM ter-script + checklist klik — biaya: regresi UI tak tertangkap otomatis.
- Ruling: Review akhir oleh diri sendiri (tanpa subagent segar) jika token menipis; wajib dinyatakan di pesan akhir — biaya: blind spot penulis.
- Ruling: Sumber kebenaran kategori dipindah ke `CATEGORIES`/`INCOME_CATEGORIES` tunggal di `js/app.js`; daftar di form/filter mengikuti dari sana — biaya: kategori tidak bisa diedit user (di luar scope).
- Ruling: Ganti Tailwind CDN dengan CSS token milik sendiri; self-host font kalau jaringan tersedia — biaya: perlu tulis ulang semua class di 5 halaman.
- Ruling: Reset menghapus transaksi + flag contoh; preset Jajan Cepat tetap (itu konfigurasi, bukan catatan) — biaya: preset lama masih ada setelah reset.
- Ruling: Privasi jadi satu sakelar global yang menyembunyikan semua angka di semua halaman dan disimpan — biaya: kecil.
- Ruling: Hero Beranda = "Hari ini" + progress batas harian opsional (sesuai persetujuan user) — biaya: kalau user ingin saldo, perlu tambah kartu. **Diganti 5 Des 2026: angka besar hero = sisa saldo (saldo awal + masuk − keluar), karena user mengira itu uang yang masih dipegang. Pengeluaran hari ini pindah ke baris kecil di bawah angka.**
- Ruling: Nav = 4 tab + lingkaran hijau "catat" di tengah; tab aktif = lingkaran putih (sesuai persetujuan user).
- Ruling: Daftar kosong pada Jajan Cepat berarti "user menghapus semua preset" dan harus bertahan; hanya kunci yang hilang yang memicu preset bawaan — biaya: `beranda.js`/`pengaturan.js` perlu state kosong yang benar-benar tampil.
- Ruling: `CACHE` di `sw.js` diturunkan dari hash isi `ASSETS` lewat `tools/bump-cache.js`, bukan diketik manual — biaya: satu langkah tambahan sebelum unggah.
- Ruling: Verifikasi UI otomatis dilakukan lewat `tests/ui-audit.test.js` (struktur, bukan render) — biaya: tata letak dan interaksi tetap harus dilihat mata.
- Ruling: Hero tidak lagi memakai tekstur garis diagonal. Diganti gradient emerald gelap + glow terbatas 20% alpha, karena garis terlihat seperti tekstur murah dan menurunkan keterbacaan label — biaya: glow harus dijaga di bawah ambang kontras, dan tinta sekunder hero naik ke `#B4B4B4`.

## Status

- [x] DESIGN.md — 6 elemen tanda tangan, token warna, aturan peran warna, daftar larangan.
- [x] css/style.css — token sendiri, tanpa Tailwind, 168 kelas, tanpa border 1px dekoratif.
- [x] js/app.js — data + UI + tanggal + periode + privasi; logika murni bebas DOM.
- [x] js/navigation.js — nav pill + FAB + registrasi SW + toast versi baru.
- [x] index.html — hero sisa saldo (3 kolom saldo awal/masuk/keluar), batas harian, Jajan Cepat, Bocor Halus, transaksi terakhir.
- [x] tambah.html — satu layar, nominal 0, chip +5rb/+10rb/+50rb, tanggal opsional.
- [x] riwayat.html — filter pill, filter kategori, grup tanggal, sheet edit, hapus + urungkan.
- [x] analitik.html — periode hari ini/7 hari/bulan, bar chart CSS, Bocor Halus, per kategori.
- [x] pengaturan.html — privasi, saldo awal, batas harian, Jajan Cepat, rekap, cadangan, reset, kartu pasang.
- [x] manifest.json + sw.js + README.md — SW mem-precache 24 aset, `CACHE` = `catat-uang-59376ceb`.
- [x] hapus js/storage.js — sudah tidak ada di `app/js`.
- [x] tes logika murni (Node) — `tests/logic.test.js`, 28 lolos.
- [x] verifikasi akhir — lihat bagian Verifikasi di bawah.

## Verifikasi akhir (4 Des 2026)

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Logika murni | `node tests/logic.test.js` | 28 lolos, 0 gagal |
| Struktur halaman + aset | `node tests/ui-audit.test.js` | 18 lolos, 0 gagal |
| Kontras token warna | `node tools/check-contrast.js` | 34 lolos, 0 gagal |
| Nama cache SW | `node tools/bump-cache.js --check` | mutakhir, 24 aset |

Tes audit sudah diuji-negatif: menambah `getElementById('ghost-el')` dan
`class="ghost-missing"` membuat dua pemeriksaan gagal, lalu hijau lagi setelah
dikembalikan.

## Verifikasi peramban (4 Des 2026)

Chrome headless lewat CDP, viewport 390x844 @2x, data 10 transaksi disemai ke
`localStorage`, kelima halaman dibuka dan diinteraksikan.

| Yang diperiksa | Hasil |
|---|---|
| Error konsol / exception di 5 halaman | 0 |
| Beranda: hero, batas 52%, 4 Jajan Cepat, Bocor Halus 48%, 5 baris terakhir | benar |
| Tambah: 8 kategori, simpan 12.500 → tersimpan di `localStorage`, form reset | benar |
| Riwayat: 11 baris, filter "Keluar" → 10, grup tanggal, sheet edit buka/tutup | benar |
| Analitik: 7 batang (7 hari) dan 4 batang (bulan ini), 4 kategori | benar |
| Pengaturan: 11 catatan, batas 50.000, 4 preset, sakelar privasi menyembunyikan semua angka | benar |
| Jajan Cepat dikosongkan → "Belum ada…" bertahan setelah muat ulang | benar |
| Service worker terdaftar, mengontrol halaman, cache `catat-uang-59376ceb` | benar |
| Padding bawah vs nav tetap (108px vs 80px) di 5 halaman | aman |
| Tinggi kartu kategori dalam satu baris | seragam |

Dua cacat visual ditemukan di sini dan sudah diperbaiki:

1. **Label tab aktif tidak terbaca.** `.nav-i.active` memakai satu lingkaran putih
   untuk ikon + label. Lingkaran 50x49 tidak bisa memuat teks selebar "Beranda",
   jadi label meluber ke luar lengkung dan berubah gelap di atas bar gelap.
   Sekarang lingkaran 34x34 hanya di ikon (`padding-top/bottom: 0` menjaga tinggi
   item tetap 50px, sama dengan tab lain), label jadi putih. Diukur di 5 halaman:
   label selalu di dalam bar, tidak ada pergeseran tinggi.
2. **Sakelar mati nyaris tak terlihat.** Track memakai `--line` (#E4E4E0) di kartu
   putih: 1,27:1, di bawah ambang 3:1 untuk batas kontrol. Ditambah token
   `--track` (#949490) = 3,04:1 terhadap kartu maupun knob putih. Pasangan
   kontrasnya masuk `tools/check-contrast.js` supaya tidak diam-diam kembali.

## Hero tanpa tekstur garis (4 Des 2026)

Permintaan user: kartu hero hitam bergaris diagonal terlihat murah, minta diganti
yang lebih menarik. Perubahan di `css/style.css`:

- Token `--hatch` dihapus. `.hero` sekarang memakai `--hero-bg`: gradient
  `#122A22` → `#0E1C17` → `#0A0D0C` dengan glow hijau di kanan atas (alpha 0,20)
  dan kolam teal di sudut bawah (alpha 0,14), plus kilau `inset 0 1px` di tepi
  atas untuk kesan bahan.
- Angka hero memakai gradient putih → mint lewat `background-clip: text`, dengan
  fallback putih polos di `@supports` kalau peramban tidak mendukung.
- Kontrol di atas hero disamakan bahannya jadi kaca: `.quick-ic`, `.hero .seg`,
  `.hero .btn-ghost` memakai `rgba(255,255,255,0.10)` + garis dalam 1px +
  `backdrop-filter`. Sebelumnya seg berwarna `#E6E6E2` padat dan chip putih
  penuh, sehingga terlihat seperti tempelan di atas gradient.
- Tinta sekunder hero dipisah jadi `--hero-ink` (#B4B4B4). `#9A9A9A` yang lama
  hanya mencapai **3,69:1** di puncak glow hijau (gagal 4,5:1); `#B4B4B4` dapat
  **5,00:1** di titik terburuk dan 7,34:1 di stop terang. Empat pasangan kontras
  hero ditambahkan ke pemeriksa (kini 32 pasangan).
- Yang **tidak** diubah: isian bar chart masih bergaris halus. Kalau garis di
  sana juga mengganggu, tinggal bilang — satu aturan di `.chart-bar`.

Yang tidak terbukti dari pemeriksaan ini: perangkat asli, iOS Safari, Android
Chrome, mode standalone hasil "Pasang", gestur sentuh, dan pembaca layar.

## Hero = sisa saldo (5 Des 2026)

User menunjuk angka besar di hero dan bilang itu seharusnya sisa uangnya: tambah
203rb, lalu keluar 50rb, angkanya jadi 153rb. Sebelumnya angka itu `sumOut` hari
ini, jadi selalu bertambah saat belanja.

- `balanceOf(list, start)` di `app/js/app.js`: saldo awal + semua pemasukan −
  semua pengeluaran. Tidak di-clamp, jadi bisa minus.
- Setelan baru `startBalance` (default 0) di `DEFAULT_SETTINGS`, diisi lewat
  bagian "Saldo awal" di halaman Data (`#start-input`). Tanpa ini, orang yang
  sudah punya uang sebelum pakai aplikasi akan melihat saldo minus.
- Hero: tag jadi "Sisa saldo", baris meta jadi "Hari ini keluar Rp X" + "Masuk
  Rp Y", dan tiga kolom kecil (Saldo awal / Masuk / Keluar) memakai `.hero-split`
  yang sebelumnya kelas mati. Kolom saldo awal disembunyikan kalau 0; seluruh
  baris disembunyikan kalau belum ada catatan dan saldo awal 0.
- Saldo minus: angka diberi awalan `-`, gradient teks jadi peach
  (`#FFEDE6` → `#FFB69E`, 3:1 untuk teks 40px), dan sisi kanan meta menampilkan
  tautan "Atur saldo awal" ke `pengaturan.html#saldo`.
- Tes: `balanceOf is income minus spending across every date` (termasuk kasus
  203rb − 50rb = 153rb) dan `saldo awal is added once and defaults to zero`.
- Diuji di peramban: isi saldo awal 500.000 di Data, catat masuk 203.000 dan
  keluar 50.000 lewat form, Beranda menampilkan **Rp 653.000** dengan tiga kolom
  yang benar, 0 error konsol.

## Motion pass (10 Des 2026)

User menanyakan apakah aplikasi bisa dibuat jauh lebih baik, lalu memilih paket
"motion pass". Sebelumnya: 12 `transition` di seluruh CSS, **0 `@keyframes`**, dan
pindah halaman lewat `location.href` reload penuh — jadi aplikasi praktis tanpa
gerak.

- **Transisi halaman.** `@view-transition { navigation: auto }` + root fade/lift
  8px, dan `.nav` diberi `view-transition-name: nav` supaya bar tidak berkedip
  saat konten bertukar. Tanpa JS, tanpa fallback: peramban lama mengabaikan.
- **Saldo ber-tween.** `paintSaldo()` di `beranda.js` menganimasikan nilai lama →
  baru (620ms, ease-out kubik) lewat rAF; kunjungan pertama menghitung dari 0.
  Dimatikan saat mode privasi atau `prefers-reduced-motion`.
- **Chip delta.** `flashDelta()` meminjam slot kanan baris meta (bukan menumpuk
  di atas angka — versi absolut menabrak angka 8 digit) lalu `render()`
  mengembalikannya setelah 1,25s. `.hero-meta` diberi `min-height: 24px` supaya
  tidak ada pergeseran tata letak saat chip muncul (diukur: 24px → 24px).
- **Bar chart.** Garis diagonal dihapus (sisa terakhir tekstur hatch), batang jadi
  solid `var(--ink)` / `var(--green)`, tumbuh `scaleY` 520ms dengan stagger 45ms
  per batang lewat `--i` inline. Diberi `padding-top: 18px` supaya batang
  tertinggi tidak menempel ke angka rata-rata.
- **Sheet bisa ditarik.** `enableSheetDrag()` di `app.js`: drag hanya dari handle
  (area sentuh diperlebar `::before`), tutup kalau > 90px atau > 0.45px/ms,
  di bawah itu spring balik lewat transition CSS.
- **Umpan balik sentuh.** `:active` scale untuk `.chip`, `.cat`, `.tx-row`, ikon
  nav; `tap()` memanggil `navigator.vibrate(8)` pada Jajan Cepat dan simpan.
- **Toast dipindah** ke `top: 76px` — sebelumnya menutupi judul halaman.
- **Drag tidak lagi menyeleksi teks.** `.sheet` dan handle diberi
  `user-select: none`, `touch-action: none` di handle, `preventDefault()` di
  pointerdown, dan `removeAllRanges()` tiap pointermove.

Susulan (menutup sisa daftar): **empty state** didesain ulang — ikon di
lingkaran lembut 56px, judul 15px, deskripsi maksimal 28ch, dan slot aksi
opsional (Beranda dapat tombol "Catat pengeluaran"). **Sheet** sekarang kembali
lewat spring teredam kritis di `springBack()` (bukan cubic-bezier), jadi durasi
ikut kecepatan lepas jari; overshoot sengaja dihindari karena sheet menempel di
tepi bawah. Latar meredup sebanding jarak tarik (`opacity = 1 - dy/420`).
Diukur: tarik 45px lalu lepas → translateY 17.36px pada 120ms, 0 pada 820ms,
sheet tetap terbuka, latar kembali 1.

Jebakan saat menguji: service worker menyajikan CSS/JS lama, sehingga tiga
perbaikan pertama tampak tidak bekerja padahal belum terkirim ke halaman. Tes
drag harus membatalkan registrasi SW dan menghapus cache dulu — kalau tidak,
yang diuji adalah versi sebelumnya.

Verifikasi di Chrome 158 headless (CDP), viewport 390x900 @2x:

| Yang diperiksa | Hasil |
|---|---|
| Tween saldo | 56.394 → 112.374 → 153.000 (3 sampel) |
| Chip delta | `-Rp 2.000` muncul, meta kembali ke "Masuk Rp 203.000" |
| Pergeseran layout saat chip | 0px (tinggi meta 24 → 24, hero 405.6 → 405.6) |
| Bar chart | `background-image: none`, `animation: bar-grow`, delay 0 / 45 / 90 / 135ms |
| Sheet drag | terbuka → ditutup dengan drag 160px |
| Nav setelah navigasi | tetap di top 820, tinggi 80 |
| Error konsol | 0 |

Batas yang jujur: transisi halaman hanya terverifikasi lewat `viewTransitionName`
dan dukungan API, bukan tangkapan layar di tengah animasi — itu perlu mata di
peramban sungguhan. Safari < 18 dan Firefox belum mendukung view transition, jadi
di sana halaman kembali berkedip seperti sebelumnya (fungsional, tidak rusak).

## Sapaan nama di Beranda (10 Des 2026)

User minta Beranda punya sapaan ke pemilik aplikasi seperti referensi aplikasi
fintech ("Hello, Ardiansyah!") plus emoji. Sebelumnya topbar hanya berisi judul
"Catat Uang" + tanggal.

- **Data.** `settings.name` (default `''`), ikut di cadangan JSON tanpa mengubah
  format. `cleanName()` merapikan spasi dan memotong di **batas kata** maks 24
  karakter — potongan keras 20 menghasilkan "Ardiansyah Saputra W" yang terlihat
  seperti bug.
- **Sapaan ikut jam perangkat:** Pagi 4–10, Siang 11–14, Sore 15–18, Malam
  19–3. Aplikasi offline, jadi tidak ada jam server; `greetingWord()` diuji untuk
  ke-24 jam supaya tidak ada lubang di pergantian jam.
- **Topbar Beranda** jadi avatar gradient hijau berisi inisial + "Pagi,
  Ardiansyah! 👋" (19/800) + tanggal 13px. Tinggi topbar tetap 75px, jadi tidak
  ada konten yang bergeser. Seluruh baris adalah tautan ke `pengaturan.html#nama`.
- **Tanpa nama** → "Halo!" dan baris kedua "Ketuk untuk isi nama", avatar "?".
  Layar pertama tetap utuh, bukan sapaan setengah jadi.
- **Nama panjang.** Emoji adalah flex item terpisah dari teks, jadi elipsis
  memotong nama tanpa memakan 👋 (versi pertama menaruh emoji di dalam span yang
  dipotong: hasilnya "Ardiansyah Saputra! …"). Nama > 20 karakter turun ke 15px.
  Diukur: "Malam, Ardiansyah Saputra! 👋" muat penuh, tombol mata tetap di
  kanan 370px, tidak ada overflow horizontal.
- **Halaman Data** dapat seksi "Nama kamu" (sebelum Privasi) dengan isian +
  preview langsung memakai komponen yang sama, jadi keputusan "kepanjangan atau
  tidak" diambil sebelum kembali ke Beranda. `#nama`, `#saldo`, dan `#quick`
  semuanya deep link; `.sec-head[id] { scroll-margin-top: 84px }` supaya tidak mendarat di
  bawah topbar sticky.
- **Gerak.** `greet-wave`: dua lambaian 1,5s saat halaman dibuka, lalu diam
  (sapaan yang melambai terus jadi gelisah). Dimatikan oleh
  `prefers-reduced-motion`.
- **bfcache.** Kembali dari Data tidak menjalankan skrip lagi, jadi
  `pageshow` → `render()` kalau `persisted`.

Verifikasi Chrome 158 headless (CDP), 390x900 @2x:

| Yang diperiksa | Hasil |
|---|---|
| Sapaan bernama | "Malam, Ardiansyah! 👋", avatar "A", sub "Kamis, 10 Desember" |
| Nama panjang 25 karakter | disimpan "Ardiansyah Saputra", sapaan muat satu baris |
| Tanpa nama | "Halo! 👋", avatar "?", sub "Ketuk untuk isi nama" |
| Simpan di Data | `settings.name = "Ardiansyah"`, toast "Halo, Ardiansyah!" |
| Kembali ke Beranda | sapaan ikut berubah |
| Mode privasi | uang jadi ••••, nama tetap (yang disembunyikan hanya nominal) |
| `prefers-reduced-motion` | durasi animasi emoji 1e-05s |
| Error konsol | 0 |

Batas: sapaan memakai jam perangkat, jadi jam perangkat yang salah menghasilkan
"Pagi" di malam hari — itu konsekuensi offline yang dipilih. Emoji dirender font
emoji sistem, jadi bentuknya beda antar platform (Android/Windows/iOS).

Jebakan yang terulang: service worker menyajikan `pengaturan.html` versi lama
saat tes, sehingga isian nama tampak tidak ada. Tes sekarang memakai
`Network.setBypassServiceWorker` + cache disabled.

## Redesign gelap + lime (10 Des 2026)

User mengirim referensi aplikasi fintech gelap (kartu lime, angka besar, panel
putih, pill) dan minta tampilan diubah ke arah itu, dengan catatan eksplisit:
"hindari AI slop". Jadi bukan sekadar mengganti warna — sistemnya dibangun ulang
supaya tetap konsisten dan tidak jatuh ke trik generik.

Arah yang dipilih: **kanvas hampir hitam, garis rambut 1px, satu aksen lime, satu
panel putih**. Yang sengaja **tidak** dipakai: gradient (termasuk ungu/biru khas
template), glassmorphism, emoji sebagai ikon, bayangan di semua kartu, dan warna
kategori. Warna hanya untuk tiga arti: lime (aktif/uang masuk/aksi utama), putih
(teks), merah (bahaya).

Yang berubah:

- **Token.** `--bg #0A0A0B`, `--surface #141416`, `--surface-2 #1C1C1F`,
  `--ink #F3F3F0`, `--line #26262A`, `--lime #CDFB5B`. Token terang lama
  (`--canvas`, `--green`, `--hero-*`, `--track`, `--shadow`) dihapus, bukan
  ditimpa, supaya tidak ada sisa yang diam-diam masih dipakai.
- **Beranda.** Kartu hero gradient diganti blok saldo tanpa kartu: `Rp` 19px abu
  + angka 42px di kanvas. Tiga pill bergaris (Catat / Riwayat / Analitik),
  kartu batas harian lime datar (sisa hari ini 26px + track 6px), Jajan Cepat
  jadi empat kartu kecil, dan transaksi terakhir pindah ke **panel putih**.
- **Panel putih membalik token.** `.tx-panel` menimpa `--ink`, `--ink-2`,
  `--ink-3`, `--line`, `--surface-2`, `--pos` di dalam dirinya, jadi komponen
  baris yang sama otomatis terbaca gelap-di-terang. Tidak ada satu pun kelas
  "light" baru.
- **Nav.** Bar gelap bergaris, tab aktif = lozenge lime di belakang ikon (label
  tetap abu), tombol catat = kotak lime 44px. Lingkaran putih lama dihapus.
- **Analitik.** Pill periode bergaris + aktif lime, total 30px, batang chart
  `#6A6A74` (3,44:1 — ambang grafik bermakna) dan hari ini lime, plus dua tile
  Masuk/Keluar. Judul kartu jadi "Total keluar" supaya tidak mengulang rentang
  yang sudah ada di topbar dan pill.
- **Tambah.** Nominal dan `Rp` sekarang satu baris dengan garis bawah
  `:focus-within` — versi bertumpuk membuat "Rp" menggantung di atas angka.
- **Toast pindah ke bawah** (92px di atas nav). Di atas, toast menutupi saldo —
  satu-satunya angka yang orang mungkin sedang tunggu berubah.
- **Tile kategori netral.** Field `tint` dihapus dari data kategori, preset, dan
  semua template; tesnya sekarang memastikan `tint` tidak muncul lagi. Empat
  pastel di kanvas hitam adalah bising, bukan informasi.
- **Kontras dihitung ulang.** `tools/check-contrast.js` ditulis ulang untuk
  palet baru: 25 pasang, semua lolos. Tiga yang menentukan: `--ink-3` 5,30:1 di
  kartu, teks di atas lime 16,53:1, teks panel putih 19,28:1.

Verifikasi Chrome 158 headless (CDP), 390x900 @2x, lima halaman:

| Yang diperiksa | Hasil |
|---|---|
| Saldo 7 digit (9.999.999) | muat satu baris, tidak ada overflow horizontal |
| Nama 25 karakter | sapaan 15px, satu baris, tombol mata tidak terdorong |
| Jajan Cepat diketuk | saldo ber-tween, chip `-Rp 2.000`, toast bawah 1 baris |
| Mode privasi | saldo `••••`, sisa batas `••••` |
| Panel putih kosong | empty state + "Catat pengeluaran" + "Muat data contoh" |
| Chart 7 hari | 7 batang, hari ini lime, sisanya `#6A6A74` |
| Grid kategori | 8 sel sama tinggi walau label dua baris |
| Error konsol | 0 di semua halaman |

Batas: palet gelap belum diuji di layar OLED nyata (hitam murni bisa terlihat
"bolong" di beberapa panel), dan `backdrop-filter` topbar diabaikan Safari lama
(topbar jadi solid — masih terbaca).

## Beranda dipangkas: batas harian & Bocor Halus dibuang (11 Des 2026)

User: dua menu itu tidak terpakai ("menurut saya pribadi menu seperti itu tidak
terpakai di saya"). Keduanya dihapus, bukan disembunyikan.

- **Batas harian hilang total**: kartu lime di Beranda, seksi "Batas pengeluaran
  per hari" di halaman Data, `settings.dailyLimit`, dan handler `change`-nya.
  Alasan desain: widget yang harus diisi dulu sebelum berguna bukan widget yang
  dipakai orang tiap hari. Kartu itu juga satu-satunya permukaan lime di Beranda,
  jadi begitu hilang layarnya kehilangan titik fokus.
- **Bocor Halus hilang dari Beranda dan Analitik.** `bocor()` tetap ada karena
  tombol "Bagikan rekap" memakainya untuk baris "Terbesar: Makan (57%)".
  `bocorCardHTML()` dihapus.
- **Pengganti fokusnya: pill "Catat" terisi lime.** Tanpa kartu lime, Beranda
  jadi rata abu semua. Satu-satunya aksi yang benar-benar dipakai di layar itu
  adalah mencatat, jadi pill pertama yang dapat aksen. Tombol `+` di nav tetap
  lime — warnanya sama karena aksinya sama, bukan dua aksen berbeda.
- **Panel putih jadi mini history**: 3 baris (dulu 5) + baris "n catatan lagi"
  kalau masih ada. Tanpa itu, memotong dari 5 ke 3 terlihat seperti bug.
  Barisnya `#56565A` di putih (7,3:1).
- **Tombol di dalam panel putih membalik jadi gelap**, bukan lime. Di layar
  kosong ada tiga kandidat lime sekaligus (pill Catat, tombol empty state, `+`
  nav); tiga objek lime berhenti jadi aksen dan mulai jadi hiasan.
- **Efek samping yang bagus**: Beranda sekarang muat satu layar penuh 390×900
  tanpa scroll (`scrollHeight` 900). Dua seksi yang dibuang itu memang yang
  membuat layar pertama terasa panjang.

Verifikasi: 33 tes logika, 18 audit UI, 26 pasang kontras — semua lolos.
Diukur di Chromium 390×900 @2x: tinggi halaman 900 (tidak scroll), baris
"2 catatan lagi" sejajar dengan chevron di kanan, 0 error konsol. Halaman Data
tidak menyisakan judul atau kartu kosong bekas seksi batas harian.

## Catatan

- Bug P0 yang wajib hilang: TypeError quick-log (`activeQuickItem` dipakai setelah di-null), reset yang menanam ulang data contoh, tanggal UTC, render `innerHTML` tanpa escape, `onclick` string interpolation, ekspor `encodeURI` yang terpotong `#`, modal yang bisa di-Tab walau tertutup. **Semua sudah tidak ada di kode saat ini**: quick-log tidak lagi menyimpan state antar-klik, `clearAllData()` hanya menghapus `K.tx` dan `K.demo`, semua tanggal lewat `toISO`/`parseISO` lokal, render memakai `esc()`, aksi memakai properti `onclick` bukan string, ekspor memakai `Blob` + `createObjectURL`, sheet tertutup `visibility:hidden` + `aria-hidden` sehingga keluar dari urutan Tab.
- Bug yang ditemukan dan diperbaiki pada putaran ini: `readQuick()` mengembalikan `DEFAULT_QUICK` saat array kosong, sehingga menghapus preset terakhir memunculkan lagi keempatnya dan state kosong di Beranda/Data jadi kode mati. Sekarang fallback hanya untuk nilai yang bukan array; tes `quick list stays empty after the last preset is deleted` mengunci perilakunya.
- Berkas dev scratch (`_direct.html`, `_measure.html`, `_probe.html`, `_seed.html`, `_shot.html`) sudah dihapus dari `app/` supaya tidak ikut terdeploy. `_seed.html` khususnya menanam data ke `localStorage`.
- `harga_rumah.db` dihapus manual oleh user (bukan bagian proyek ini).
- `stitch_catat_uang_offline_tracker/` tetap disimpan sebagai referensi desain; jangan ikut diunggah bersama `app/`.
- Yang masih manual: perangkat asli (iOS Safari / Android Chrome), mode standalone
  setelah "Pasang", gestur sentuh, dan pembaca layar. Render di Chromium 390px
  sudah diperiksa dan bebas error konsol.
- Ikon Material Symbols di-subset ke 45 glyph; 35 nama dipakai saat ini. Menambah nama ikon baru berarti menjalankan ulang subset sesuai `README.md`, kalau tidak glyph-nya kosong tanpa error.
