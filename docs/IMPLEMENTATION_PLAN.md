# Rencana Implementasi Albird Maps v2

Dokumen terkait: [PRD.md](./PRD.md) (kebutuhan produk), [SPEC.md](./SPEC.md) (kontrak API dan tipe), [DESIGN_BRIEF.md](./DESIGN_BRIEF.md) (arah visual v2 untuk Antigravity), [CHANGELOG.md](./CHANGELOG.md) (riwayat perubahan).
Arsip: [PLAN.md](./PLAN.md) dan bagian opsi di [MASTER_PLAN.md](./MASTER_PLAN.md). Matriks kepatuhan guidebook (MASTER_PLAN bagian 1) dan referensinya (bagian 7) tetap berlaku.

- Revisi 3, 11 Des 2026. Menggantikan revisi 2 (lingkup "satu tujuan, satu alur").
- Deadline submit 6 Jan 2027 23.59 WIB, target kirim 5 Jan. Feature freeze 1 Jan 23.59 WIB.

## 0. Aturan dokumen

### Sumber kebenaran
| Hal | Satu-satunya tempat |
|---|---|
| Keputusan teknis, task, jadwal | Dokumen ini |
| Kontrak API, tipe, kode error | `SPEC.md` (tipe kode: `server/src/domain/types.ts`) |
| Visual: warna, tipografi, komponen, gerak | `DESIGN.md` (dipegang Antigravity). Arah v2 ditulis di `DESIGN_BRIEF.md` sampai `DESIGN.md` v2 selesai. |
| Kebutuhan produk, user story, metrik | `PRD.md` |
| Aturan lomba | `software-development.pdf`, diringkas di MASTER_PLAN bagian 1 |

Kalau dua dokumen bertentangan, urutan di atas yang menang. Aturan lomba selalu menang atas semua dokumen.

### Aturan pencatatan perubahan
Setiap perubahan, sekecil apa pun, wajib melewati empat langkah ini sebelum dianggap selesai:
1. **Dokumen relevan diperbarui.** Keputusan dan status task di dokumen ini, kontrak di `SPEC.md`, kebutuhan di `PRD.md`, cara pakai di `README.md`.
2. **`docs/CHANGELOG.md` diisi.** Entri di bawah tanggal hari itu: apa yang berubah, di file mana, dan alasannya.
3. **Commit dan push ke GitHub** dengan pesan format `tipe(area): ringkasan` ditambah body yang menjelaskan isi perubahan. Tipe: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`. Tes dan typecheck harus lulus sebelum commit kode. Kerja dari Antigravity di-commit terpisah dengan keterangan asalnya.
4. **Catatan Obsidian diperbarui** (`04 - Projects Knowledge Base/Tech League 2026 - ReRoute.md` dan satu baris di `07 - Timeline & Project History/Changelog & Activity History.md`).

### Pembagian kerja agen
- **Antigravity:** desain (`DESIGN.md`, layar Stitch, aset visual).
- **Agen kode (Kiro):** implementasi `server/` dan `mobile/`, dokumen teknis.
- Kalau implementasi bertabrakan dengan desain (kontras, ukuran sentuh, aturan lomba), `DESIGN.md` yang diubah lewat Gilank.

## 1. Kenapa direncanakan ulang
Masukan Gilank setelah melihat app v1 (11 Des):
1. **Fitur masih minim.** App v1 hanya punya satu alur: rencana, agen bekerja, persetujuan, navigasi, tiba.
2. **Tampilan kurang menarik.** Layar v1 berupa form bertumpuk, bukan app peta yang hidup.
3. **Tidak mirip skema awal.** Skema awal ada di dua tempat:
   - Sketsa papan tulis `scratch.png` (fitur, konsep guardrail, alur layar, tech stack).
   - Google Stitch project `3015955218925319842` (UI kit 11 layar ReRoute): peta penuh layar, 4 tab `Maps | Social | Jurnal | Akun` dengan avatar Google, bottom sheet yang bisa digeser (peek dan pratinjau tempat), detail tempat lengkap, cahaya ambient sesuai waktu (pagi, siang, sore, malam, plus hujan), gaya garis rute per moda, HITL ringkas satu baris, chip "Tanya AI", laporan kondisi tempat, dan "Laporan Rute Kamu" saat tiba.

App v1 mengikuti PRD dan `DESIGN.md` v1 yang sengaja sempit (melarang login, feed sosial, dan navigasi bawah). Revisi ini membuka lingkup itu dengan tetap menjaga inti yang sudah kuat: agen dengan guard deterministik dan HITL.

### Pencocokan dengan ekspor Stitch (`design/stitch/`, 11 layar ReRoute Yogyakarta)
Antigravity sudah mengekspor 11 layar Stitch ke `design/stitch/` (HTML). Struktur layarnya cocok dengan rencana ini. Beberapa isi layar harus diubah karena bertentangan dengan syarat gratis atau aturan lomba, dan beberapa ide bagus diadopsi.

| Isi layar Stitch | Keputusan | Alasan |
|---|---|---|
| Rating dan ulasan berlabel "Google Maps" (misalnya "4.8 (142) · Google Maps") | **Diganti** rating dan ulasan komunitas Albird sendiri | Data Google Places butuh billing dan lisensinya melarang ditampilkan di peta non-Google. Menampilkan label "Google Maps" tanpa datanya adalah pemalsuan data. |
| "Booking terkirim via n8n · Terkonfirmasi" di gerbang HITL | **Tidak dipakai** | Tidak ada integrasi nyata dengan pedagang; klaim pemesanan palsu melanggar aturan pemalsuan data. Tombol HITL menjadi "Setujui & Mulai Navigasi". |
| Harga (Rp10.000, "Belanja Rp92.000") | **Hanya bila ada datanya** (tag OSM atau isian komunitas); total belanja di Jurnal tidak dipakai | App tidak memproses pembayaran, jadi angka belanja akan karangan. |
| Batas detour dalam persen (≤20%) | **Tetap dalam menit** (batas telat), persen boleh tampil sebagai info tambahan | Guard dan PRD memakai menit; komuter berpikir dalam menit terlambat. |
| Moda Transit | **Tidak dipakai** | ORS tidak punya rute transportasi umum. |
| "Simpan Peta Offline 24 MB" | **P2**, kemungkinan tidak dikerjakan | Peta offline di WebView MapLibre butuh kerja besar. |
| Bahasa ID/EN | **P2** | Server sudah mendukung `locale`; teks app perlu diterjemahkan. |
| Lencana penjelajah (Pejalan Pagi, Sahabat UMKM, Jaga Batas) | **Diadopsi, P1** | Murah dibuat dari data Jurnal, memperkuat cerita dampak. |
| Gaya jelajah (Santai, Kuliner, Kriya, Cepat), "Prioritas berteduh saat hujan", "Hanya UMKM non-viral" | **Diadopsi, P1** sebagai preferensi agen | Masuk ke prompt dan filter tool. "Non-viral" diterjemahkan jujur menjadi "Utamakan usaha lokal", yaitu tempat tanpa tag `brand` OSM (bukan jaringan waralaba). |
| Social berupa direktori UMKM lokal | **Diadopsi, P0**: tab Social punya dua sub-tab, **UMKM Lokal** (direktori + ulasan komunitas) dan **Teman** (feed, P1) | Menyambungkan sketsa (teman, posting) dengan Stitch (UMKM) dan narasi ekonomi digital di PRD. |
| Pengingat 100 m sebelum singgahan | **Diadopsi, P1** | Notifikasi lokal, gratis. |
| Tombol "Ulangi" rute di Jurnal | **Diadopsi, P0** | Membuat rencana baru dengan tujuan dan niat yang sama. |
| Nama dan email contoh ("Nadia Pratama", Yogyakarta, Kyoto) | **Diganti** data sintetis koridor demo | Konsisten dengan seed demo; email contoh tidak boleh menyerupai alamat nyata. |

## 2. Syarat mutlak dari Gilank dan cara memenuhinya
| Syarat | Cara memenuhi |
|---|---|
| **Gratis** | Semua layanan punya tier gratis tanpa kartu kredit atau self-host di VPS sendiri (tabel bagian 5). Google Maps SDK **tidak** dipakai karena Google Maps Platform mewajibkan billing aktif; peta memakai MapLibre + OpenFreeMap dengan tampilan bergaya Google Maps. |
| **Bisa dipakai dengan baik** | Setiap fitur punya state kosong, memuat, dan error dalam Bahasa Indonesia. Fitur yang belum siap tidak ditampilkan (tidak ada tombol mati). Uji di 2 HP Android fisik sebelum freeze. |
| **Login Google wajib** | Satu-satunya cara masuk adalah Google Sign-In (Credential Manager, gratis). Detail di bagian 6. |
| **Sesuai aturan dan kriteria lomba** | Matriks kepatuhan di bagian 9, peta rubrik di bagian 10. |

## 3. Peta fitur dari sketsa
Prioritas: **P0** wajib ada sebelum freeze, **P1** dikerjakan setelah semua P0 hijau, **P2** hanya bila waktu tersisa. Kolom "Keputusan" menjelaskan bila isi sketsa diubah.

| Area | Fitur sketsa | Prioritas | Keputusan |
|---|---|---|---|
| Masuk | Animasi welcome (credit, ikon, Get Started) | P0 | Albird terbang masuk, logo, kredit tim. |
| Masuk | Login wajib (Google) | P0 | Hanya Google. Form login di atas latar peta blur sesuai sketsa. |
| Masuk | TOS wajib | P0 | Syarat Layanan + Kebijakan Privasi, wajib dicentang. Juga dipublikasi di GitHub Pages (dibutuhkan layar persetujuan OAuth Google). |
| Masuk | Telemetri on/off | P0 | Default **off**. Hanya hitungan anonim ke server sendiri. |
| Masuk | Izin aplikasi | P0 | Diminta saat dibutuhkan dengan penjelasan: lokasi (saat dipakai), notifikasi, mikrofon (saat pakai suara), kamera/foto (saat posting). **Tidak** meminta kontak, kalender, semua file, email, atau pengecualian penghemat baterai, karena tidak dibutuhkan fitur dan melanggar prinsip izin minimum Google Play. |
| Maps | Peta utama, cari tujuan, lokasi terakhir | P0 | Peta penuh layar, kolom "Mau ke mana, {nama}?", riwayat pencarian. |
| Maps | Tempat sekitar, saran, rekomendasi | P0 | Bottom sheet "Di sekitarmu" dari Overpass + rating komunitas. Label jujur bila data kosong. |
| Maps | Kartu tempat, detail tempat dan rute | P0 | Kartu pratinjau mengambang dan detail tempat penuh (jam buka, ulasan, laporan kondisi, foto). |
| Maps | Rute terbaik dan tercepat | P1 | Rute alternatif dari ORS (`alternative_routes`, gratis): Tercepat, Terpendek. |
| Maps | Cuaca live | P0 | Pil cuaca di peta (Open-Meteo), memengaruhi cahaya ambient dan saran agen. |
| Maps | Agen singgahan (inti lomba) | P0 | Alur v1 dipertahankan, tampilannya diganti total (bottom sheet di atas peta). |
| Maps | Navigasi gaya Google Maps | P0 | Peta gelap saat navigasi, banner belokan hijau, ETA, simulasi GPS, reroute HITL. |
| AI | Chat box, suara, STT, cepat | P0 | "Tanya Albird": teks dan suara (pengenal suara bawaan Android, gratis). Selalu memakai tool, bukan chatbot bebas. |
| AI | Guardrail input, AI, guardrail output, ditolak, laporan admin | P0 | Guardrail berlapis (bagian 7). Penolakan tampil di audit log dan masuk log admin. |
| AI | Admin log, ringkasan, rekomendasi, report | P1 | Layar Admin untuk email terdaftar, dan ringkasan harian lewat n8n ke Telegram. |
| Social | Review, catatan, foto | P0 | Ulasan tempat (rating, teks, foto) dan laporan kondisi (TUTUP, STOK HABIS, RAMAI, INFO SALAH). Dipakai agen sebagai sinyal. |
| Social | Direktori UMKM lokal (dari Stitch) | P0 | Sub-tab "UMKM Lokal": tempat usaha lokal di sekitar dengan rating komunitas dan filter kategori. |
| Akun | Lencana, gaya jelajah, preferensi agen (dari Stitch) | P1 | Lencana dari data Jurnal; gaya jelajah, berteduh saat hujan, dan "Utamakan usaha lokal" diteruskan ke agen. |
| Social | Postingan, komentar | P1 | Feed teman dan kota, posting teks + foto + tag tempat/rute, suka, komentar, laporkan. |
| Social | Teman, tambah teman | P1 | Lewat `@username` dan kode QR. **Tidak** membaca kontak HP (data pribadi orang lain). |
| Social | Share lokasi 10 mnt, 30 mnt, 24 jam | P1 | Ke teman tertentu, bisa dihentikan kapan saja, saat app terbuka atau navigasi berjalan. |
| Social | Pengguna sekitar 10 km | P2 | Hanya teman yang ikut membagikan, posisi dibulatkan 1 km. |
| Social | Video | P2 | Maks 15 detik, 10 MB. |
| Social | Kontribusi | P1 | Skor kontribusi (ulasan + laporan yang membantu) di profil. |
| Jurnal | Timeline perjalanan, km, hari/bulan/tahun, grafik | P0 | Riwayat otomatis setelah tiba (bisa dimatikan), statistik dan grafik per hari, minggu, bulan, tahun. |
| Jurnal | File GPX | P1 | Ekspor GPX per perjalanan. |
| Akun | Profil, riwayat, preferensi, tema, about, feedback | P0 | Sesuai sketsa. Tema: Otomatis (ikut waktu), Terang, Gelap. |
| Akun | Tempat dan rute favorit, tempat tersimpan | P0 | Termasuk pintasan Rumah dan Kantor (hanya tersimpan untuk pemilik akun, tidak pernah dipakai di demo). |
| Akun | Keamanan, docs, FAQ, support, logout | P0 | Ditambah ekspor data dan hapus akun (kewajiban Google Play untuk app dengan akun). |
| Lainnya | Cahaya ambient | P1 | Tema berubah pagi, siang, sore, malam, dengan modifier hujan. |
| Lainnya | Widget lock screen / Live Activity (Stitch) | P1 | Padanan Android: notifikasi berjalan berisi belokan berikutnya dan ETA. |
| Lainnya | Penyimpanan perangkat | P0 | Cache peta dan data terakhir di perangkat; data penting (akun, jurnal, ulasan) di server. |

## 4. Struktur app v2
```
Onboarding (sekali)
  Welcome animasi -> Login Google -> Syarat & Privasi -> Telemetri -> Izin lokasi

App utama (navigasi bawah 4 tab, avatar Google di tab Akun)
  Maps     : peta penuh, cari "Mau ke mana, {nama}?", chip kategori, pil cuaca,
             bottom sheet "Di sekitarmu", kartu tempat, detail tempat,
             Tanya Albird (chat teks/suara) dan alur agen:
             Rencana -> Albird lagi nyari -> Setuju sama rutenya? -> Jalan -> Tiba
  Social   : sub-tab UMKM Lokal (direktori + ulasan komunitas) dan Teman (feed, posting,
             komentar, teman, QR, share lokasi)
  Jurnal   : timeline perjalanan, detail perjalanan, statistik + grafik, ekspor GPX
  Akun     : profil, tempat & rute favorit, preferensi, tema, privasi & keamanan,
             bantuan (Docs, FAQ, Support), feedback, tentang, admin (khusus admin), logout
```
Daftar layar lengkap dan arah visualnya ada di `DESIGN_BRIEF.md`.

## 5. Arsitektur dan tech stack (semua gratis)
```mermaid
flowchart LR
  APP["Android (Expo SDK 58, Expo Router, MapLibre WebView)"] -->|HTTPS + token sesi| PROXY["Dokploy (Traefik + Let's Encrypt) di VPS Debian"]
  PROXY --> API["Hono API (Node 24, Docker)"]
  API --> AUTH["Verifikasi ID token Google (JWKS)"]
  API --> GIN["Guardrail input"]
  GIN --> AGENT["Agen: loop maks 8 iterasi, 7 tool"]
  AGENT --> LLM["Gemini API gratis | cadangan 9router"]
  AGENT --> GUARD["Guard deterministik + guardrail output"]
  AGENT --> PROV["ORS, Overpass, Open-Meteo"]
  API --> DB[("SQLite + folder media di volume VPS")]
  N8N["n8n di VPS"] -->|health 5 mnt, ringkasan harian| API
  N8N --> TG["Telegram admin"]
```

| Lapisan | Pilihan | Biaya | Alasan |
|---|---|---|---|
| App | Expo SDK 58 + Expo Router + TypeScript | Gratis (MIT) | Sudah berjalan di v1. |
| Login | `react-native-nitro-google-signin` (Credential Manager) + project Google Cloud (OAuth client Android dan Web) | Gratis, tanpa billing | Disarankan dokumentasi Expo; versi Credential Manager di `@react-native-google-signin` berbayar. |
| Peta | MapLibre GL JS di WebView + OpenFreeMap, style terang dan gelap | Gratis | Google Maps SDK butuh billing. Tampilan dibuat bergaya Google Maps. |
| Suara | Pengenal suara bawaan Android lewat `expo-speech-recognition` | Gratis | Diproses perangkat/Google, tanpa server tambahan. Diverifikasi di Task 26. |
| Rute | OpenRouteService (2.000 rute/hari), mode dev OSRM | Gratis | Sudah ada adaptornya. |
| Tempat | Overpass API (+ mirror) | Gratis | Sudah ada. |
| Cuaca | Open-Meteo | Gratis non-komersial (CC BY 4.0) | Sudah ada. |
| LLM | Gemini API tier gratis (endpoint OpenAI-compatible), cadangan 9router | Gratis | Koordinat dan data pribadi tidak dikirim ke model (tier gratis dapat dipakai untuk pelatihan). |
| Backend | Hono + Node 24 | Gratis | Sudah ada. |
| Database | SQLite di volume VPS (`node:sqlite` bawaan Node 24; `better-sqlite3` bila perlu) | Gratis | Satu file, mudah dibackup, cukup untuk skala lomba. Menggantikan snapshot JSON. |
| Media | Folder di volume VPS, foto dikompres di HP (maks 1600 px, 2 MB) | Gratis | Kompres ulang juga membuang metadata EXIF (yang bisa berisi lokasi). |
| Hosting | Dokploy di VPS Debian tim (sesuai sketsa) | Gratis (self-host) | Dokploy sudah membawa Traefik + HTTPS otomatis, deploy dari GitHub. |
| Otomasi | n8n di VPS | Gratis (self-host) | Health check, alert, ringkasan harian moderasi. Tidak di jalur agen. |
| Build APK | GitHub Actions (`expo prebuild` + Gradle), EAS sebagai cadangan | Gratis (repo publik) | Login Google butuh build native; Expo Go tidak bisa lagi dipakai untuk alur lengkap. |
| Halaman publik | GitHub Pages (`site/`): landing QR, Syarat, Privasi, Docs, FAQ | Gratis | Tanpa login, aktif melewati 30 Jan. |

## 6. Login Google wajib yang tetap aman untuk juri
1. Pengguna menekan "Masuk dengan Google". App mendapat ID token dari Credential Manager.
2. App mengirim ID token ke `POST /api/auth/google`. Server memverifikasi tanda tangan (JWKS Google), `aud` = client ID Web, `iss`, `exp`, dan `email_verified`.
3. Server membuat akun bila belum ada dan mengembalikan token sesi acak (disimpan hash-nya di SQLite, berlaku 30 hari, bisa dicabut).
4. Semua endpoint selain health, halaman publik, dan login mewajibkan header `Authorization: Bearer <token>`.

Syarat agar juri tidak terkunci (tautan terkunci tanpa kredensial = tidak dinilai, guidebook hal. 20):
- **Layar persetujuan OAuth berstatus "In production"**, bukan "Testing". Status Testing hanya mengizinkan akun yang didaftarkan manual, sehingga juri dengan akun Google sendiri akan ditolak. Scope dasar (`openid`, `email`, `profile`) tidak butuh verifikasi Google.
- **SHA-1** keystore debug dan rilis didaftarkan di OAuth client Android sebelum APK rilis dibuild.
- **Akun demo Google** khusus (tanpa data pribadi, nama "Albird Demo") dicantumkan di README bagian demo credential. Juri juga bisa memakai akun Google sendiri.
- **Cadangan terakhir:** bila Google Sign-In gagal di perangkat juri (misalnya tanpa Google Play Services), layar error menampilkan "Masuk dengan kode demo juri". Kode hanya aktif bila `DEMO_LOGIN=1` di server dan masuk ke akun demo yang sama. Ini tidak menggantikan login Google; hanya mencegah karya tidak dinilai.

## 7. Guardrail berlapis (konsep sketsa)
```
Input (chat, niat, posting, ulasan)
  -> Guardrail input deterministik: panjang, kata kasar/SARA, nomor HP/NIK/email (disamarkan),
     pola prompt injection
  -> Klasifikasi niat (LLM ringan, hanya untuk chat): trip | tanya_tempat | di_luar_topik | berbahaya
       di_luar_topik / berbahaya -> DITOLAK: pesan sopan + alasan ke pengguna, dicatat di log admin
  -> Agen + tool (data tempat dari OSM dan komunitas = data tidak tepercaya)
  -> Guardrail output: validatePlan (lock tujuan, budget, registry, maks 3, sumber rute sama,
     laporan TUTUP), saring teks (tanpa data pribadi, tanpa jam buka karangan)
  -> Output ke pengguna -> HITL (Setujui / Tolak & Revisi)
Feedback: tombol laporkan + feedback -> antrean moderasi admin -> ringkasan harian n8n
```
Aturan tambahan:
- **Tujuan dari chat tetap dikunci manusia.** Kalau pengguna bilang "ke kampus", agen hanya mengusulkan kandidat tujuan dari geocode; pengguna mengetuk salah satu untuk mengunci. Destination Lock tidak melemah.
- **Konten komunitas otomatis disembunyikan** setelah 3 laporan dari pengguna berbeda, sampai admin meninjau.
- **Guard baru `PLACE_REPORTED_CLOSED`:** tempat dengan laporan TUTUP dari minimal 2 pengguna berbeda dalam 3 jam terakhir ditolak sebagai singgahan.

## 8. Data (SQLite)
| Tabel | Isi utama |
|---|---|
| `users` | id, google_sub, email, nama, foto, username, peran (user/admin), telemetri, dibuat |
| `sessions` | hash token, user, kedaluwarsa, perangkat |
| `plans` | rencana agen (menggantikan snapshot JSON), status, audit, user |
| `trips` | perjalanan selesai: rencana, jejak GPS diringkas, jarak, durasi, telat vs budget, catatan |
| `saved_places` | tempat tersimpan (label Rumah/Kantor/lainnya), rute favorit |
| `reviews` | ulasan tempat OSM: rating, teks, foto, status moderasi |
| `place_reports` | laporan kondisi: jenis, waktu, kedaluwarsa |
| `posts`, `comments`, `likes` | feed sosial |
| `friendships` | permintaan dan status pertemanan |
| `location_shares` | share lokasi: penerima, berakhir pada, posisi terakhir |
| `moderation` | laporan konten, penolakan guardrail, keputusan admin |
| `feedback`, `telemetry` | masukan pengguna, hitungan anonim |

Semua tabel yang terkait pengguna ikut terhapus saat "Hapus akun".

## 9. Kepatuhan aturan lomba
| Aturan (guidebook) | Penerapan di v2 |
|---|---|
| Agen bukan chatbot, ada tool calling, dekomposisi tugas, HITL (hal. 6) | Tanya Albird selalu berakhir di tool dan rencana terstruktur; HITL di rencana, reroute, dan penguncian tujuan dari chat. |
| Perangkat lunak utuh UI + backend (hal. 12) | App Android + backend di VPS. |
| Repo publik, README 9 bagian (hal. 17, 20) | Repo `gilank-dev/albird-maps` publik; README 9 bagian di Task 37. |
| APK di GitHub Release + backend aktif tanpa login atau dengan akun demo s.d. 19 Jan, diimbau 30 Jan (hal. 18, 20) | Akun demo Google + kode demo cadangan (bagian 6); Dokploy + n8n memantau sampai 30 Jan. |
| QR poster ke preview tanpa login (hal. 8, 16, 21) | GitHub Pages `site/`. |
| Data sintetis, tanpa data pribadi nyata di semua artefak (hal. 10, 17, 21) | Akun demo dan teman demo fiktif, posting dan ulasan seed fiktif, koridor demo area publik, tidak membaca kontak, EXIF dibuang. Sebelum rekam video, seed demo di-reset. |
| Atribusi lisensi semua pustaka, data, model, font, aset (hal. 10, 17, 21) | Layar "Tentang > Lisensi" di app + README + proposal + pitch deck. |
| Deklarasi penggunaan AI (hal. 10, 19, 26) | Surat orisinalitas dan layar Tentang menyebut Gemini, Antigravity, Kiro, dan 9router. |
| Konten SARA/terlarang = diskualifikasi (hal. 10) | Guardrail input + moderasi + auto-sembunyi konten. |
| Video 90 detik sampai 3 menit, 1-take, tanpa potongan (hal. 17) | Naskah bagian 12, target 2:40, latihan 5x. |
| Setelah 6 Jan hanya restart, redeploy commit sama, isi kuota, tambah akun demo (hal. 20) | Freeze 1 Jan; commit rilis diberi tag `v1.0.0`; Dokploy dikunci ke tag itu. |
| Semua presenter menguasai kode (hal. 22) | Walkthrough kode tiap Minggu (13, 20, 27 Des, 3 Jan) dan latihan Q&A. |

## 10. Peta rubrik
| Rubrik Preliminary | Bobot | Yang menjawabnya di v2 |
|---|---|---|
| Agen AI & kolaborasi manusia | 25% | 7 tool, loop dengan koreksi guard, Tanya Albird suara, guardrail berlapis, HITL di 3 titik, audit log terlihat. |
| Fungsionalitas & kualitas teknis | 20% | Alur end-to-end stabil, login nyata, data tersimpan, tes otomatis server + mobile, README lengkap. |
| Masalah & nilai solusi | 20% | Tetap satu pelanggan utama (komuter harian). Fitur sosial dan jurnal mendukung cerita: ulasan komunitas membuat saran agen lebih akurat, jurnal membuktikan waktu yang terselamatkan. |
| Arsitektur | 15% | Diagram bagian 5, guardrail bagian 7, alasan tiap pilihan gratis. |
| UI/UX & poster | 10% | Desain v2 mengikuti Stitch `3015955218925319842`, poster 4:5 + QR. |
| Dampak & keberlanjutan | 10% | Statistik jurnal (menit dan km), metrik PRD, roadmap, kontribusi data ke OSM. |

## 11. Daftar task

Status: [x] selesai, [ ] belum. Pemilik "Kiro" = agen kode, "AG" = Antigravity.

### Fase 1 (selesai, app v1)
- [x] Task 0: repo publik `gilank-dev/albird-maps`, MIT, LF. Sisa: pendaftaran reguler di dashboard (batas 4 Jan) dan konfirmasi templat sampul.
- [x] Task 1 sampai 7: server (guard, 6 tool, loop agen, API rencana, hardening, klien Gemini/9router, provider ORS/Overpass/Open-Meteo/OSRM). 100 tes lulus.
- [x] Task 9 sampai 14: app v1 (Expo Router, MapLibre WebView, 5 layar alur agen, mesin navigasi, simulasi GPS, reroute HITL). 24 tes lulus.
- [x] Task 15 sebagian: layar Tiba, ikon, adaptive icon, splash.
- Detail lengkap ada di `CHANGELOG.md` dan riwayat git (`63ad23d`).

### Fase 2 (v2)

**[x] Task 20: Desain v2 (AG, 12 sampai 14 Des)**
- [x] Ekspor layar Stitch `3015955218925319842` ke `design/stitch/` (11 HTML, tanpa PNG karena API Stitch tidak mengembalikan screenshot per layar).
- [x] Terapkan seluruh keputusan di tabel "Pencocokan dengan ekspor Stitch" (bagian 1) dan hasil audit kontras (`antislop-contrast`).
- [x] Tulis ulang `DESIGN.md` v2 mengikuti `DESIGN_BRIEF.md`: 4 tab, peta penuh, bottom sheet, mode gelap navigasi, 5 varian cahaya ambient, katalog 45 layar.
- [x] Buat 20 layar Stitch v2 (`projects/1390515724049042375`, indeks di `design/v2/README.md` + 11 PNG diunduh) dan 7 aset vektor SVG (`design/assets/`: 5 pose maskot, pin, ikon tab).
- [x] Disetujui Gilank (11 Des) bersama rencana revisi 3. Task 21 dan seterusnya boleh dikerjakan.
- Catatan privasi: contoh email di ekspor Stitch (`design/stitch/09`, `10`) diganti `demo@albird.example` sebelum di-commit.

**[ ] Task 21: Fondasi data dan akun server (Kiro, 12 sampai 13 Des)**
- SQLite + migrasi, pindahkan penyimpanan rencana dari snapshot JSON, `POST /api/auth/google` (verifikasi JWKS), sesi, middleware auth, `GET/PATCH /api/me`, `DELETE /api/me`, `GET /api/me/export`, kode demo juri (`DEMO_LOGIN`).
- Tes: token palsu/kedaluwarsa/`aud` salah ditolak, akun baru dibuat sekali, hapus akun menghapus semua data, endpoint tanpa token 401.

**[ ] Task 22: Google Cloud + build native (Gilank + Kiro, 12 sampai 14 Des)**
- Project Google Cloud gratis, OAuth client Web + Android (SHA-1), layar persetujuan "In production", API key Gemini dibatasi ke Generative Language API.
- Pasang `react-native-nitro-google-signin`, workflow GitHub Actions yang membangun APK dev dan rilis.
- Demo: login Google berhasil di HP fisik dari APK hasil GitHub Actions.

**[ ] Task 23: Onboarding (Kiro, 14 sampai 15 Des)**
- Welcome animasi, login Google (latar blur), Syarat & Privasi wajib, pilihan telemetri, izin lokasi dengan penjelasan, state error login dan cadangan kode demo.

**[ ] Task 24: Kerangka 4 tab + tema (Kiro, 15 sampai 16 Des)**
- Navigasi bawah `Maps | Social | Jurnal | Akun` dengan avatar Google, token tema v2 dari `DESIGN.md` v2, tema Terang/Gelap/Otomatis.

**[ ] Task 25: Maps home baru (Kiro, 16 sampai 19 Des)**
- Peta penuh, kolom "Mau ke mana, {nama}?", riwayat pencarian, chip kategori, pil cuaca, tombol lokasi saya, bottom sheet (peek, setengah, penuh) "Di sekitarmu", kartu pratinjau tempat, detail tempat, pintasan Rumah/Kantor.
- Server: `GET /api/places/nearby`, `GET /api/places/:id`.

**[ ] Task 26: Tanya Albird (Kiro, 19 sampai 21 Des)**
- Chat teks + suara, guardrail input, klasifikasi niat, penguncian tujuan oleh pengguna, jawaban berbasis tool (kartu tempat, cuaca), dan pembuatan rencana agen dari chat.
- Server: `POST /api/chat`, tool ke-7 `get_place_signals`.
- Tes: permintaan di luar topik dan berbahaya ditolak dan tercatat; tujuan tidak pernah terkunci tanpa ketukan pengguna.

**[ ] Task 27: Alur agen versi v2 (Kiro, 21 sampai 23 Des)**
- Layar v1 (Rencana, Agen Bekerja, Persetujuan) dipindah ke bottom sheet di atas peta sesuai Stitch; HITL ringkas satu baris dengan detail bisa dibuka; guard `PLACE_REPORTED_CLOSED`.

**[ ] Task 28: Navigasi v2 (Kiro, 23 sampai 24 Des)**
- Peta gelap, banner belokan hijau gaya Google Maps, notifikasi berjalan (belokan + ETA), layar Tiba dengan "Laporan Rute Kamu" dan simpan ke Jurnal.

**[ ] Task 29: Ulasan dan laporan kondisi (Kiro, 20 sampai 22 Des)**
- Tulis ulasan (rating, teks, foto), laporan kondisi dengan kedaluwarsa, tampil di detail tempat, dipakai agen. Server: endpoint ulasan, laporan, unggah media.

**[ ] Task 30: Jurnal (Kiro, 24 sampai 26 Des)**
- Timeline, detail perjalanan (peta jejak, singgahan, telat vs budget, catatan), statistik + grafik per hari/minggu/bulan/tahun. P1: ekspor GPX.

**[ ] Task 31: Akun (Kiro, 26 sampai 27 Des)**
- Profil, tempat & rute favorit, preferensi, tema, privasi & keamanan (telemetri, sesi aktif, ekspor, hapus akun), bantuan (Docs, FAQ, Support ke GitHub Pages), feedback, tentang (lisensi + deklarasi AI), logout.

**[ ] Task 32: Social P1 (Kiro, 27 sampai 29 Des)**
- Feed, posting (teks, foto, tag tempat/rute), suka, komentar, laporkan, teman lewat `@username` dan QR, share lokasi 10 mnt/30 mnt/24 jam.

**[ ] Task 33: Admin + n8n (Kiro + Gilank, 29 sampai 30 Des)**
- Layar Admin (antrean moderasi, penolakan guardrail, sembunyikan konten), ringkasan harian n8n ke Telegram, health check 5 menit.

**[ ] Task 34: Deploy Dokploy (Gilank + Kiro, mulai 16 Des, final 31 Des)**
- Dockerfile, aplikasi Dokploy dari repo GitHub, domain final + HTTPS Traefik, volume SQLite + media, backup harian SQLite, tag rilis.
- Butuh dari tim: akses Dokploy, domain/subdomain final.

**[ ] Task 35: Seed data demo sintetis (Javier + Kiro, 28 sampai 30 Des)**
- Akun demo, 5 teman fiktif, posting dan ulasan fiktif di koridor demo, skrip reset seed.

**[ ] Task 36: Uji ketahanan (Javier, tiap 2 hari mulai 18 Des, penuh 29 sampai 31 Des)**
- Skenario demo 5x berturut-turut, login gagal, jaringan lambat, izin ditolak, key LLM salah, provider mati, restart container, 2 HP bersamaan, konten SARA ditolak.

**[ ] Task 37: Berkas lomba (semua, 1 sampai 5 Jan)**
- README 9 bagian, GitHub Release APK v1.0.0, `site/` GitHub Pages (landing, Syarat, Privasi, Docs, FAQ), poster 4:5 + QR, video 1-take, proposal 10 halaman, surat orisinalitas + deklarasi AI, penamaan `SoftDev_[NamaTim]_[NamaKetua]_...`, submit 5 Jan.

**[ ] Task 38: Persiapan Final (sampai 17 Jan, tanpa mengubah kode)**
- Pitch deck 10 menit + lisensi + deklarasi AI, video cadangan, pemantauan harian sampai 30 Jan, latihan Q&A.

## 12. Naskah video 1-take (target 2:40)
| Waktu | Adegan |
|---|---|
| 0:00 | Welcome animasi, masuk dengan akun Google demo. |
| 0:15 | Maps home: sapaan nama, pil cuaca, "Di sekitarmu". |
| 0:25 | Tanya Albird dengan suara: "ke kampus, sempat sarapan dan isi bensin, telat maksimal 20 menit". Agen mengusulkan tujuan, pengguna mengunci. |
| 0:45 | Albird lagi nyari: audit log tool call, satu penolakan guard OVER_BUDGET, agen memperbaiki sendiri. |
| 1:10 | Setuju sama rutenya: rute dasar vs usulan, Meteran Budget, ulasan komunitas di kartu singgahan. Setujui. |
| 1:30 | Navigasi gelap + simulasi 15x, notifikasi berjalan, simulasi keluar jalur, gerbang reroute, setujui. |
| 2:00 | Tiba: Laporan Rute Kamu, tersimpan ke Jurnal, statistik. |
| 2:15 | Tulis ulasan singkat dan laporan RAMAI; tunjukkan posting ditolak guardrail karena kata kasar. |
| 2:30 | Social sekilas dan Akun: privasi, hapus akun, lisensi. |
| 2:40 | Selesai. |

## 13. Jadwal ringkas
| Tanggal | Kiro | Antigravity | Gilank | Sabiyo | Abdhi | Javier |
|---|---|---|---|---|---|---|
| 12 sampai 14 Des | Task 21, 22 | Task 20 | Google Cloud, Dokploy | Uji APK dev di HP | Review desain v2 | Riset, koridor demo |
| 15 sampai 19 Des | Task 23, 24, 25 | Revisi desain | Task 34 awal | Uji layar baru | Maskot pose, ikon | Skenario uji |
| 20 sampai 24 Des | Task 26, 27, 28, 29 | Aset tambahan | Review kode | Uji navigasi | Poster draf | Uji tiap 2 hari |
| 25 sampai 31 Des | Task 30, 31, 32, 33, 35 | Polish | Task 34 final | Uji 2 HP | Poster, halaman QR | Task 36 penuh |
| 1 sampai 5 Jan | Perbaikan bug saja, README | - | Proposal, submit | Release APK | Video edit | Rekam video, latihan |

Aturan prioritas: bila sampai 24 Des Task 21 sampai 29 belum hijau, Task 32 dan 33 turun ke P2 dan tidak dikerjakan.

## 14. Risiko
| Risiko | Dampak | Mitigasi |
|---|---|---|
| Layar OAuth masih "Testing" saat dinilai | Juri tidak bisa masuk, karya tidak dinilai | Ubah ke "In production" di Task 22, uji dengan akun Google lain sebelum submit. |
| SHA-1 rilis tidak didaftarkan | Login gagal di APK rilis | Daftarkan SHA-1 debug dan rilis; uji APK rilis, bukan hanya dev. |
| Lingkup terlalu besar | Fitur setengah jadi | Prioritas P0/P1/P2, aturan turun prioritas 24 Des, fitur belum siap disembunyikan. |
| Konten sosial berisi SARA atau data pribadi | Diskualifikasi | Guardrail input, moderasi, seed fiktif, reset seed sebelum rekam. |
| Kuota ORS 2.000/hari atau Gemini habis | Agen gagal | Cache, rate limit per akun, cadangan OSRM dan 9router. |
| VPS mati saat penilaian | Tidak bisa diuji | Dokploy restart otomatis, n8n alert, backup SQLite harian. |
| Expo Go tidak bisa login Google | Pengembangan melambat | APK dev dari GitHub Actions; mode dev server menerima kode demo agar UI non-login tetap bisa diuji. |

## 15. Masih dibutuhkan dari tim
| Item | Untuk task | Pemilik |
|---|---|---|
| Akses Google Cloud (project baru, gratis) | 22 | Gilank |
| Akses Dokploy di VPS + domain/subdomain final | 34 | Gilank |
| API key Gemini (di `server/.env`, jangan dikirim di chat) | 22, 26 | Gilank |
| API key ORS | 7, 25 | Sabiyo |
| Bot Telegram untuk alert n8n | 33 | Gilank |
| Koridor demo dan data seed fiktif | 35 | Javier |
| Nama tim (sketsa: "Reverse Engineer"?) dan nama ketua | 23, 37 | Gilank |

## 16. Log keputusan
| Tanggal | Keputusan | Menggantikan |
|---|---|---|
| 11 Des | Peta MapLibre GL JS di WebView + OpenFreeMap | PLAN.md (Leaflet), MASTER_PLAN opsi A |
| 11 Des | HITL C1 + C2 | MASTER_PLAN opsi C |
| 11 Des | ORS + Overpass + Open-Meteo, tanpa TomTom | MASTER_PLAN opsi B |
| 11 Des | Gemini resmi lewat endpoint OpenAI-compatible, 9router cadangan | Revisi 1 (9router utama) |
| 11 Des | Default budget 20 mnt gabungan, persetujuan tingkat rencana, waktu tempuh statis | PRD bagian 12 lama |
| 11 Des | Reroute memakai singgahan tersisa dan sisa budget | Revisi 1 |
| 11 Des | `DEV_OPEN_PROVIDERS=1` untuk uji data nyata tanpa key | Mode mock murni |
| 11 Des (rev 3) | Lingkup super app 4 tab (Maps, Social, Jurnal, Akun) mengikuti sketsa dan Stitch `3015955218925319842` | Revisi 2 (satu alur, tanpa login, tanpa sosial) |
| 11 Des (rev 3) | Login Google wajib (Credential Manager), dengan akun demo dan kode demo cadangan | PRD non-goal "tanpa dinding login" |
| 11 Des (rev 3) | Semua layanan gratis; Google Maps SDK diganti MapLibre bergaya Google Maps | Sketsa (Google Maps SDK) |
| 11 Des (rev 3) | SQLite + folder media di VPS | Snapshot JSON tanpa database |
| 11 Des (rev 3) | Hosting Dokploy di VPS Debian | Docker Compose + reverse proxy manual |
| 11 Des (rev 3) | Build APK lewat GitHub Actions | EAS sebagai jalur utama + Expo Go |
| 11 Des (rev 3) | Tidak membaca kontak, kalender, semua file; izin diminta saat dibutuhkan | Daftar izin di sketsa |
| 11 Des (rev 3) | Guardrail berlapis + guard `PLACE_REPORTED_CLOSED` + moderasi | Guard deterministik saja |
