# Design System: Albird Maps v2

- **Versi:** 2.0 (11 Des 2026)
- **Produk:** Albird Maps (app navigasi komuter harian berbasis agen AI di Android)
- **Tagline:** "Mampir tanpa telat."
- **Rujukan:** `docs/DESIGN_BRIEF.md`, `scratch.png`, ekspor Stitch `3015955218925319842` (`design/stitch/`), `docs/PRD.md` v2.0, `anti-slop/audit-001-2026-12-11.md`
- **Dial Antislop:** `ENERGY 3 / RHYTHM 2 / MOTION 2` (komponen utama hidup seperti app peta harian; navigasi tetap tenang saat berkendara)

---

## 1. Alasan Keputusan Desain (R-31 Rationale)

| Keputusan | Alasan 1 Baris |
|---|---|
| Peta penuh layar di tab Maps | Pengemudi membutuhkan konteks jalur dan tempat sekitar secara langsung sebelum menyentuh tombol cari. |
| Fondasi kertas hangat `#F5EFE6` + tinta `#2C221E` | Mengurangi silau layar di luar ruang sekaligus mempertahankan kontras `13.56:1` (WCAG AAA). |
| Banner navigasi hijau `#2F5241` di atas peta gelap `#181512` | Memberi kontras tinggi (`8.74:1`) antara instruksi belokan aktif dan peta malam agar mudah dibaca sekilas. |
| Tombol utama `#C92A25` (bukan `#FF4F4A` milik maskot) | Merah maskot `#FF4F4A` gagal WCAG AA (`3.25:1`) dengan teks putih, sedangkan `#C92A25` mencapai `5.47:1`. |
| Bottom sheet bertingkat & HITL ringkas 1 baris | Membuka ruang peta lebih luas tanpa menyembunyikan status budget telat maupun tombol Setujui / Tolak. |
| 4 tab bawah dengan avatar Google | Menyatukan alur harian (Maps, Social, Jurnal, Akun) yang mewajibkan login Google sekali sentuh per tab >= 48 dp. |
| Font `Plus Jakarta Sans` + `JetBrains Mono` | Keterbacaan Bahasa Indonesia yang bersih dengan angka ETA, jarak, dan budget rata-kolom (`tabular-nums`). |
| Maskot Albird hanya di 5 momen status | Menghindari hiasan kosong: hadir saat welcome, agen bekerja, guard menolak, tiba, dan error/kosong. |

---

## 2. Token Warna (Terverifikasi WCAG 2.2 AA)

### 2.1 Mode Terang & Cahaya Ambient (Daylight Default)
- `lightSurface`: `#F5EFE6` (latar utama, sheet, peta terang; teks `#2C221E` kontras `13.56:1`)
- `lightSurfaceGlass`: `#FAF6F0` (bar pencarian mengambang, navigasi bawah, overlay peta 92% opasitas)
- `lightSurfaceElevated`: `#FFF9EF` (kartu tempat, kartu posting, modal)
- `lightSurfaceSand`: `#EDE7DE` (track pasif, chip belum terpilih, sisa Meteran Budget)
- `lightBorderHairline`: `#D8CFC4` (garis batas 1 dp antar kartu dan pemisah baris)
- `inkPrimary`: `#2C221E` (judul dan teks utama; `#000000` murni dilarang)
- `inkMuted`: `#5C4F48` (alamat, jarak, timestamp, label tab nonaktif; `6.89:1` di atas `#F5EFE6`)

### 2.2 Varian Cahaya Ambient (Sesuai Waktu & Open-Meteo)
- `ambientPagi`: `#F7F1E5` (cahaya pagi hangat; teks `#2C221E` `> 13:1`)
- `ambientSiang`: `#F5EFE6` (netral siang terang; teks `#2C221E` `13.56:1`)
- `ambientSore`: `#EFE3D5` (teduh sore; teks `#2C221E` `12.27:1`)
- `ambientHujan`: `#E6EDF0` (modifier mendung/hujan di atas peta saat `isRaining = true`; teks `#2C221E` `13.09:1`)
- `ambientMalam`: `#181512` (menggunakan token mode gelap di bawah)

### 2.3 Mode Gelap & Navigasi Aktif (`M15`, `M16`, `M17`)
- `darkSurface`: `#181512` (latar peta gelap dan halaman tema gelap; teks `#F6F0E7` kontras `16.05:1`)
- `darkSurfaceGlass`: `#221D19` (panel telemetri bawah & sheet overlay gelap)
- `darkSurfaceElevated`: `#2A241F` (kartu gelap, chip simulasi GPS)
- `darkBorderHairline`: `#3A322C` (border 1 dp gelap)
- `darkInkPrimary`: `#F6F0E7` (teks utama gelap, `16.05:1` di atas `#181512`)
- `darkInkMuted`: `#B8AFA4` (teks sekunder gelap, `8.40:1` di atas `#181512`)
- `navBannerGreen`: `#2F5241` (banner instruksi belokan utama; teks `#FFFFFF` kontras `8.74:1`)
- `navBannerDeep`: `#173B2B` (badge sub-maneuver/persimpangan berikutnya; teks `#C4ECD5` kontras `9.61:1`)

### 2.4 Aksen Merek & Semantik Status
- `albirdCrimson`: `#C92A25` (CTA utama dengan teks `#FFFFFF`: `5.47:1` di `#FFFFFF`, `5.22:1` di `#FFF9EF`; garis rute usulan/aktif)
- `albirdCrimsonDark`: `#FF7B77` (aksen merah aman di permukaan `#221D19` gelap: `6.64:1`)
- `albirdMascotRed`: `#FF4F4A` (warna badan maskot Albird & isi pin peta **saja**, dilarang untuk latar teks putih kecil)
- `beakGold`: `#FFC81E` (segmen durasi singgah di Meteran Budget & aksen paruh; teks `#2C221E` `9.99:1`)
- `beakOrange`: `#FF9F0F` (gradasi paruh maskot & badge peringkat atas)
- `wingForestText`: `#2E7D17` / `#173B2B` di `#E4EDE6` (`10.35:1`) | di mode gelap `#7CE364` di `#221D19` (`10.36:1`) -> lolos guard, tepat batas waktu, status buka
- `warningAmberText`: `#8F5100` di `#FFF7E0` (`5.87:1`) | di mode gelap `#FCD34D` di `#2A241F` (`10.63:1`) -> jam buka belum terverifikasi, `RAMAI`, keluar jalur, fallback cadangan
- `guardRejectText`: `#B42318` di `#FEF2F2` (`6.01:1`) | di mode gelap `#FCA5A5` di `#221D19` (`8.80:1`) -> penolakan guard (`OVER_BUDGET`, `TUTUP`), error jaringan/guardrail

---

## 3. Tipografi & Skala Ukuran

- **Font UI (`Plus Jakarta Sans`):**
  - Display / Sapaan Home (`O1`, `M1`): `26px`, Bold (`700`), tracking `-0.5px`
  - Judul Sheet / Halaman (`M11`, `S1`, `J1`, `A1`): `20px`, Bold (`700`), line-height `26px`
  - Judul Kartu / Tempat (`M5`, `S7`): `16px`, SemiBold (`600`), line-height `22px`
  - Isi Teks (`body`): `14px` s.d. `15px`, Regular (`400`), line-height `21px`, maks 65 karakter
  - Metadata / Atribusi Peta: minimum **`12px`** (ukuran `10px`-`11px` dari audit v1 dilarang)
- **Font Telemetri (`JetBrains Mono`, `tabular-nums`):**
  - Angka navigasi aktif (`M15`): `22px` Bold (`18:35`, `150 m`, `+14 mnt`)
  - Angka kartu / audit log (`M10`, `M11`, `J3`): `13px`-`15px` Medium/Bold
- **Dilarang:** font `Inter`, font serif generik, `text-[10px]`/`text-[11px]`, em dash (`—`), emoji dekoratif, ALL-CAPS berjarak lebar.

---

## 4. Komponen Inti v2

1. **Bottom Navigation Bar 4 Tab (`Maps | Social | Jurnal | Akun`):**
   - Tinggi `68 dp` + safe-area bawah, latar `#FAF6F0` (terang) atau `#221D19` (gelap) dengan border atas 1 dp.
   - Setiap item minimal `48 x 48 dp` sentuh: ikon vektor + label `12px` aktif `#C92A25` (terang) / `#FF7B77` (gelap), nonaktif `#5C4F48` / `#B8AFA4`.
   - Tab `Akun` memakai foto profil bulat akun Google (`24 x 24 dp`, border `1.5 dp` aktif saat di tab Akun).
2. **Kolom Cari Mengambang & Pil Cuaca (`M1`):**
   - Pil mengambang di atas peta berisi pin Albird, teks `"Mau ke mana, {nama}?"`, ikon suara (`Tanya Albird`), dan pil cuaca Open-Meteo (`27°C Gerimis`).
   - Di bawahnya: baris chip horizontal scrollable (`min-height: 48dp`): `Tanya Albird`, `Sarapan`, `Bensin`, `ATM`, `Apotek`, `Ngopi`.
3. **Bottom Sheet Bertingkat (`M1`, `M2`, `M9`–`M13`):**
   - 3 tinggi: `Peek` (22%), `Half` (52%), `Expanded` (88%). Handle tarik `36 x 4 dp` di tengah atas.
   - Di layar `M1`/`M2` ("Di sekitarmu"): menampilkan pintasan `Rumah` / `Kantor`, riwayat tujuan, dan tempat koridor dengan jarak + rating komunitas + status jam buka apa adanya.
4. **Kartu Detail Tempat (`M4`, `M5`, `S7`):**
   - Tag jam buka menyalin nilai OSM apa adanya (`Mo-Su 06:00-22:00`) atau label amber `"Jam buka belum terverifikasi"`.
   - Pil laporan kondisi terbaru berbatas waktu (`RAMAI · 20 mnt lalu`, `TUTUP · 2 laporan, disembunyikan guard`).
   - Aksi lengkap dengan target `>= 48 dp`: `Rute ke sini`, `Jadikan singgahan`, `Simpan`, `Tulis ulasan`, `Laporkan kondisi`.
5. **HITL Ringkas 1 Baris & Meteran Budget (`M11`, `M12`, `M13`):**
   - Batang **Meteran Budget** (`12 dp` tinggi): merah `#C92A25` (tambahan rute) + kuning `#FFC81E` (estimasi mampir) + krem `#EDE7DE` (sisa batas).
   - Footer lengket di sheet persetujuan menampilkan status 1 baris (`"+17 mnt / 20 mnt · 2 singgahan"`) + tombol `"Setujui & Mulai Navigasi"` (`#C92A25`) dan `"Tolak & Revisi"`.
6. **Banner Navigasi Gelap & Kontrol Simulasi (`M15`, `M16`, `M17`):**
   - Banner atas berwarna `#2F5241` (`#173B2B` untuk belokan selanjutnya), font mono besar untuk jarak belok, banner non-destruktif kuning `#FFC81E`/`#FFF7E0` (terang) atau `#2A241F` border `#FCD34D` (gelap) saat keluar jalur `> 60 m`.
   - Kontrol simulasi `1x`, `5x`, `15x` wajib minimal `44 x 44 dp` (aman `48 dp`).
   - Padanan Live Activity Stitch (`11-lock-screen-live-activity.html`): notifikasi berjalan Android berwarna `#2F5241` / `#181512` berisi instruksi belokan + ETA + sisa singgahan.
7. **Layar Login Google & Onboarding (`O1`–`O7`):**
   - `O3`: Peta koridor blur di latar belakang (diambil dari sketsa `scratch.png`: *"Blur form login"*), kartu tengah berisi maskot Albird menyapa, judul `"Masuk ke Albird Maps"`, satu tombol resmi Google `"Masuk dengan Google"`, dan tautan Syarat Layanan & Kebijakan Privasi.
   - `O4`: Jika Play Services atau jaringan gagal, tampil `"Coba lagi"` serta tautan kecil `"Masuk dengan kode demo juri"` (hanya tampil bila server mengaktifkan `DEMO_LOGIN=1`).

---

## 5. Maskot Albird (5 Pose) & Aset Visual

Folder aset vektor SVG sumber berada di `design/assets/`:
1. `mascot-idle.svg` : Diam / menyapa (Onboarding, State kosong `J4`/`M1`)
2. `mascot-searching.svg` : Menoleh mencari (Agen Bekerja `M10`, Tanya Albird memproses `M6`)
3. `mascot-alert.svg` : Waspada / memegang papan tanda (Penolakan guardrail `M8`, batas budget `M13`, error jaringan/GPS)
4. `mascot-happy.svg` : Senang sayap terangkat (Tiba di Tujuan `M18`)
5. `mascot-confused.svg` : Bingung miring (Gagal memuat, offline, atau hasil geocode kosong)
6. `albird-pin.svg` & `tab-icons.svg` : Pin kepala Albird bermata satu & set ikon tab (`Maps`, `Social`, `Jurnal`, `Akun`).

---

## 6. Katalog Layar Resmi v2 (5 Set, 45 Kode Layar)

Setiap layar data wajib menggambar 4 state: **kosong**, **memuat (skeleton terukur, tanpa spinner generik)**, **error ("Coba Lagi" / "Ubah Rencana")**, dan **offline**. Semua fokus input dan tombol wajib memiliki ring fokus terlihat minimal `3:1` (perbaikan Temuan `#4` audit v1).

- **Onboarding (`O1`–`O7`):** `O1` Welcome animasi, `O2` Perkenalan, `O3` Login Google blur, `O4` Error Login + kode demo juri, `O5` Syarat & Privasi wajib, `O6` Telemetri (default mati), `O7` Izin lokasi.
- **Maps (`M1`–`M18`):** `M1` Home Peta, `M2` Sheet Di Sekitarmu, `M3` Pencarian, `M4` Kartu Pratinjau, `M5` Detail Tempat, `M6` Tanya Albird Chat, `M7` Tanya Albird Suara, `M8` Ditolak Guardrail, `M9` Form Rencana, `M10` Albird Lagi Nyari (Audit Log), `M11` Persetujuan HITL, `M12` Tolak & Revisi, `M13` 0 Singgahan + Saran Budget, `M14` Alternatif Rute, `M15` Navigasi Gelap + Simulasi GPS, `M16` Keluar Jalur HITL, `M17` Notifikasi Berjalan, `M18` Tiba & Laporan Rute.
- **Social (`S1`–`S7`):** `S1` Direktori UMKM Lokal & Feed Teman/Kota (sub-tab `UMKM Lokal | Teman`, P0 UMKM + P1 Feed), `S2` Buat Posting, `S3` Detail Posting & Komentar, `S4` Teman (`@username` & QR), `S5` Share Lokasi (10m/30m/24j), `S6` Pin Teman di Peta, `S7` Tulis Ulasan / Laporkan Kondisi.
- **Jurnal (`J1`–`J4`):** `J1` Timeline Perjalanan (+ tombol `Ulangi` rute & lencana penjelajah P1), `J2` Detail Perjalanan & Ekspor GPX, `J3` Statistik & Grafik, `J4` State Kosong Jurnal.
- **Akun (`A1`–`A9`):** `A1` Profil & Skor Kontribusi, `A2` Favorit (Rumah/Kantor), `A3` Preferensi, `A4` Tema & Cahaya Ambient, `A5` Privasi, Ekspor JSON & Hapus Akun, `A6` Bantuan (Docs/FAQ/Support), `A7` Feedback, `A8` Tentang (Lisensi + Deklarasi AI), `A9` Admin Moderasi.

---

## 7. Referensi Project Stitch v2

- **Project Arsip v1:** `projects/16373864696952141788` (10 layar v1)
- **Project Rujukan ReRoute:** `projects/3015955218925319842` (11 layar ReRoute, diekspor ke `design/stitch/`)
- **Project Aktif v2:** [Albird Maps v2 - Super App Nav & Agentic Commuter](https://stitch.withgoogle.com/projects/1390515724049042375) (`projects/1390515724049042375`, Design System `assets/12942992025018199815`), **20 layar lengkap** terdokumentasi di [design/v2/README.md](./design/v2/README.md).
