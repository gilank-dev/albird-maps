# Product Requirements Document (PRD): Albird Maps v1.0

- **Nama Produk:** Albird Maps
- **Platform Utama:** Android ( cakupan peta global berbasis data terbuka )
- **Versi Dokumen:** 2.0 (11 Desember 2026). Versi 1.0 hanya mencakup alur agen singgahan; versi 2.0 menambah login Google, Maps lengkap, Tanya Albird, komunitas, Jurnal, dan Akun sesuai skema awal tim (sketsa `scratch.png` dan Stitch `3015955218925319842`).
- **Status:** Draft v2, menunggu review tim
- **Dokumen Terkait:** [SPEC.md](./SPEC.md) (Kontrak API & Tipe), [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) (Keputusan Teknis, Task & Jadwal), [DESIGN_BRIEF.md](./DESIGN_BRIEF.md) (Arah Visual v2), [MASTER_PLAN.md](./MASTER_PLAN.md) (Riset & Kepatuhan Lomba)

---

## 1. Ringkasan Produk

**Albird Maps** adalah aplikasi navigasi Android berbasis agen AI untuk perjalanan harian dari titik A ke titik B yang membutuhkan singgahan urusan singkat di sepanjang jalur (*corridor errand chaining*).

Berbeda dari aplikasi peta konvensional yang hanya mencari rute tercepat satu titik atau asisten percakapan bebas yang rawan mengubah tujuan, Albird Maps menggabungkan penalaran agen AI (*task decomposition* dan *tool calling*) dengan pengaman matematis di tingkat kode (*Destination Lock* dan *Detour Budget*) serta gerbang persetujuan manusia (*Human-in-the-Loop Approval Gate*). Pengguna memegang kendali penuh: tujuan utama tidak pernah berubah, batas waktu keterlambatan dihitung ulang secara deterministik, dan rute navigasi hanya aktif setelah disetujui pengguna.

Di versi 2.0, inti agen tersebut dibungkus dalam app peta harian dengan 4 tab (**Maps, Social, Jurnal, Akun**) dan login Google. Fitur pendukung tidak mengubah pelanggan utama (komuter harian); fitur itu memperkuat inti agen:
- **Ulasan dan laporan kondisi komunitas** menjadi sinyal bagi agen, sehingga tempat yang dilaporkan tutup tidak diusulkan.
- **Tanya Albird** (teks dan suara) memudahkan memberi niat perjalanan sambil tetap melewati guardrail dan penguncian tujuan oleh manusia.
- **Jurnal** membuktikan manfaat: jarak, jumlah perjalanan, dan seberapa sering perjalanan tetap dalam batas telat.

---

## 2. Pernyataan Masalah & Bukti Pendukung

### Masalah Utama
Pengendara komuter harian sering memiliki 1 sampai 3 kebutuhan singkat di tengah perjalanan rutin (seperti mengisi bensin, menarik tunai di ATM, membeli obat di apotek, atau membeli sarapan di warung lokal), tetapi tetap terikat jam tiba di tujuan utama (kantor, kampus, atau lokasi pertemuan).

Saat ini, menyisipkan singgahan di tengah perjalanan memaksa pengguna melakukan pekerjaan manual yang berisiko: mencari kandidat tempat satu per satu, menebak apakah lokasi tersebut searah atau memutar balik, memperkirakan sendiri tambahan waktu tempuh dan lama mampir, serta menanggung risiko terlambat karena rute berubah tanpa batas keterlambatan yang terukur. Akibatnya, pengguna memilih menunda kebutuhan, terlambat tiba di tujuan, atau membayar biaya tambahan layanan pesan-antar untuk barang yang sebenarnya mereka lewati di koridor perjalanan.

### Bukti Data Terverifikasi
1. **Volume Komuter Harian & Dominasi Kendaraan Pribadi:** Survei Komuter Jabodetabek BPS (2024) mencatat **4.414.974 komuter** harian, dengan **79,02%** menggunakan kendaraan pribadi saat berangkat dan **93,4%** rumah tangga komuter memiliki sepeda motor. Secara nasional, data BPS/Korlantas mencatat lebih dari **139,45 juta sepeda motor** terdaftar.
2. **Perilaku *Trip Chaining* pada Perjalanan Harian:** Studi perilaku perjalanan komuter FHWA/NHTS (McGuckin, Zmud, & Nakamoto) menunjukkan sekitar **27% pekerja komuter hari kerja** menyisipkan singgahan singkat berdurasi `<= 30 menit` dalam perjalanan berangkat atau pulang kerja, sementara data mobilitas U.S. DOT/BTS menunjukkan **52% perjalanan harian** berjarak di bawah 4,8 km.
3. **Kesiapan Adopsi Agen AI & Potensi UMKM Koridor:** Laporan *e-Conomy SEA 2026* (Google, Temasek, Bain, Oktober 2026) mencatat **162 juta pengguna bulanan AI** di Indonesia dan lebih dari **84% konsumen** terbuka memakai agen AI untuk membantu keputusan belanja dan transaksi harian. Di sisi suplai, terdapat sekitar **30,2 juta UMKM non-pertanian** (SIDT-UMKM) yang berada di koridor jalan kota namun sering tidak terekspos oleh pencarian peta biasa yang mengutamakan popularitas global dibanding efisiensi koridor rute pengguna.

---

## 3. Pengguna Sasaran & Segmen Utama

### Segmen Utama (Primary Persona)
**Pengendara Komuter Harian Urban (Usia 18 sampai 40 Tahun, Pengguna Android)**
- **Profil:** Pekerja kantoran, pekerja lapangan terjadwal, dan mahasiswa yang menempuh perjalanan rutin A ke B hampir setiap hari menggunakan sepeda motor, mobil pribadi, sepeda, atau berjalan kaki antar titik transit.
- **Frekuensi Masalah:** 3 sampai 5 kali per minggu saat berangkat pagi atau pulang sore dengan jendela waktu sempit (toleransi keterlambatan hanya 5 sampai 20 menit).
- **Kebutuhan Inti:**
  1. Tujuan akhir dan kepastian waktu tiba tidak boleh terganggu.
  2. Rekomendasi tempat singgah harus benar-benar berada di koridor rute yang sedang dilewati, bukan memutar jauh.
  3. Transparansi angka keterlambatan sebelum memutuskan mampir.

### Segmen Sekunder (Didukung Arsitektur Global yang Sama, Bukan Fokus Optimasi v1.0)
- Pelancong urban di kota asing yang ingin menyisipkan kebutuhan praktis (apotek, ATM, minimarket, kafe lokal) saat berjalan kaki atau bersepeda menuju titik tujuan tanpa tersesat dari rute utama.

---

## 4. Alternatif Saat Ini & Baseline Tanpa Produk

| Alternatif Saat Ini | Cara Pengguna Memakainya Hari Ini | Mengapa Belum Memadai untuk Kasus Ini |
|---|---|---|
| **Baseline "Do Nothing" (Tebak Manual / Tunda)** | Berhenti mendadak saat melihat toko di pinggir jalan, atau membatalkan mampir dan memesan layanan antar sesampainya di tujuan. | Berhenti mendadak sering berada di sisi jalan berlawanan atau menyebabkan keterlambatan tak terduga; layanan antar menambah biaya komisi dan ongkos kirim. |
| **Google Maps (+ fitur *Add Stop* / *Ask Maps*)** | Mencari satu kategori di sepanjang rute atau bertanya secara konversasional, lalu menambah titik singgah manual. | Tidak memiliki **batas keterlambatan matematis keras (`detourBudget`)** untuk merangkai multi-urusan sekaligus, tidak mengunci tujuan utama secara deterministik di sisi sesi, dan tidak membuka log validasi/alasan penolakan kandidat kepada pengguna. |
| **Waze** | Navigasi harian berbasis laporan lalu lintas komunitas dengan fitur tambah singgahan. | Dibatasi maksimal **1 titik singgahan antara** dan tidak memiliki perencana agen multi-kebutuhan berbasis bahasa alami maupun cuaca koridor. |
| **Organic Maps / OsmAnd** | Peta OpenStreetMap global yang ringan dan terbuka. | Hanya menyediakan pencarian kategori dan penambahan *waypoint* manual tanpa dekomposisi niat pengguna, estimasi kombinasi waktu singgah, maupun evaluasi cuaca. |

---

## 5. Sasaran Produk (Goals) & Non-Sasaran Eksplisit (Non-Goals v1.0)

### Sasaran Produk v1.0 (Goals)
1. **Perencanaan Multi-Singgahan Terkendali:** Mengubah satu instruksi bahasa alami (contoh: *"ke kampus, sempat sarapan dan isi bensin, telat maksimal 15 menit"*) menjadi rencana rute berurutan maksimal 3 singgahan yang valid secara geografis.
2. **Jaminan Tidak Melenceng (Deterministic Safety):** Memastikan 100% rencana yang ditampilkan ke pengguna berakhir di tujuan awal yang dikunci dan tidak melampaui batas anggaran waktu pengguna berdasarkan perhitungan ulang penyedia rute.
3. **Kolaborasi Manusia-AI yang Transparan (HITL):** Menyajikan proses kerja agen (*audit log*), perbandingan rute dasar vs rute usulan, rincian tambahan waktu, dan peringatan ketidakpastian data sebelum pengguna menekan persetujuan.
4. **Navigasi Aktif & Pemulihan Keluar Jalur yang Aman:** Mendukung panduan langkah perjalanan (*step-by-step*), mode simulasi pergerakan GPS untuk pengujian tanpa berkendara fisik, serta usulan hitung ulang rute saat keluar jalur yang tetap mempertahankan tujuan awal dan wajib melewati persetujuan manusia.
5. **Kesiapan Cakupan Global yang Jujur:** Berfungsi di seluruh dunia di atas jaringan jalan terbuka, sambil menyatakan secara jujur ketika atribut lokal (seperti jam buka toko) belum tersedia di basis data peta.

### Sasaran Tambahan v2.0
6. **Satu Akun Google untuk Semua Data:** Login Google wajib, sehingga jurnal, tempat favorit, ulasan, dan teman tersimpan aman di server dan bisa dihapus pengguna kapan saja.
7. **App Peta Harian yang Hidup:** Peta penuh layar dengan pencarian, tempat sekitar, kartu dan detail tempat, cuaca, dan rute alternatif, sehingga app berguna setiap hari, bukan hanya saat butuh singgahan.
8. **Komunitas yang Membuat Agen Lebih Akurat:** Ulasan, foto, dan laporan kondisi tempat yang dimoderasi, dipakai agen sebagai sinyal saat memilih singgahan.

### Non-Sasaran Eksplisit (Non-Goals)
1. **Bukan Jejaring Sosial Umum:** Fitur sosial terbatas pada teman, posting perjalanan/tempat, ulasan, dan share lokasi sementara. Tidak ada pesan langsung, iklan, atau algoritma feed berbayar. *(Diubah di v2.0: v1.0 melarang semua fitur sosial dan jurnal.)*
2. **Bukan Sistem Dispatch Logistik Multi-Drop B2B (>3 Titik):** Tidak mencakup optimasi *Vehicle Routing Problem* puluhan paket kurir, pemindaian resi, atau bukti foto pengiriman (*proof of delivery*).
3. **Tanpa Login Selain Google:** Tidak ada daftar email/kata sandi atau login media sosial lain. Kode demo juri hanya cadangan saat Google Sign-In gagal di perangkat penilai. *(Diubah di v2.0: v1.0 tidak mewajibkan login.)*
4. **Tanpa Pemrosesan Pembayaran di Dalam Aplikasi:** Tidak memproses pembayaran makanan, bahan bakar, atau reservasi berbayar.
5. **Tanpa Sintesis Suara Turn-by-Turn Penuh & Aplikasi Native iOS:** Panduan perjalanan berfokus pada banner belokan visual, peta, dan notifikasi berjalan di Android. Input suara tersedia lewat Tanya Albird.
6. **Tanpa Akses Kontak, Kalender, atau Semua File:** Teman ditambahkan lewat `@username` atau kode QR. Izin hanya diminta saat fiturnya dipakai.
7. **Tanpa Layanan Berbayar:** Semua layanan pihak ketiga memakai tier gratis tanpa kartu kredit atau self-host di VPS tim; Google Maps SDK tidak dipakai karena mewajibkan billing.

---

## 6. Prinsip Inti Produk: *Bounded Autonomy* & 4 Guard Deterministik

Albird Maps memisahkan peran **penalaran fleksibel (Agen AI)** dari **aturan keselamatan perjalanan (Kode Deterministik)**:

1. **Destination Lock (`<= 200 m`):** Tujuan utama ditetapkan langsung oleh pengguna melalui pemilihan hasil pencarian lokasi dan dikunci di sesi server. Tidak ada satu pun tool milik agen AI yang memiliki parameter untuk mengubah tujuan akhir. Validator kode menolak setiap rencana yang titik akhir geometrinya bergeser lebih dari `200 meter` dari koordinat tujuan terkunci (`DESTINATION_MISMATCH`).
2. **Deterministic Detour Budget:** Agen AI dilarang menghitung sendiri kelayakan waktu menggunakan tebakan teks. Validator kode menghitung ulang selisih durasi rute melalui penyedia rute (`durasi_rute_baru - durasi_rute_dasar`) ditambah estimasi waktu mampir per kategori, lalu menolak rencana yang melampaui anggaran keterlambatan pengguna (`OVER_BUDGET`) atau melampaui `2x` durasi rute dasar (`ROUTE_TOO_LONG`). Jika ditolak, alasan matematisnya dikembalikan ke agen agar agen mencari kandidat yang lebih dekat ke jalur.
3. **Registry-Only Stop Integrity:** Agen hanya boleh mengusulkan titik singgah dari daftar ID kandidat nyata yang dikembalikan oleh tool pencarian pada sesi tersebut (`UNKNOWN_STOP` jika mengarang lokasi), maksimal **3 singgahan**, tanpa duplikat, dan urutannya dirapikan otomatis mengikuti proyeksi posisi di sepanjang rute dasar.
4. **Mandatory Human-in-the-Loop (HITL) Gate:** Output akhir agen selalu berhenti di status `awaiting_approval`. Garis navigasi aktif tidak pernah berubah sendiri tanpa tindakan eksplisit pengguna (Setujui, Tolak, atau Revisi dengan catatan).

---

## 7. Alur Pengguna Utama (End-to-End User Flows)

```mermaid
flowchart TD
  U1["1. Input Perjalanan: Pilih Tujuan (Terkunci), Asal, Moda, Budget Waktu, & Niat Singgah"] --> U2["2. Agen Bekerja: Live Audit Log menampilkan pemanggilan tool & koreksi guard"]
  U2 --> G{"3. Approval Gate (HITL): Bandingkan Rute Dasar vs Usulan + Detail Singgahan"}
  G -->|Setujui| N1["4. Navigasi Aktif: Polyline disetujui, instruksi langkah, sisa ETA, & toggle Simulasi GPS"]
  G -->|Tolak + Catatan Revisi| U1
  N1 --> OR{"Keluar Jalur (> 60 m)?"}
  OR -->|Tidak| ARR["5. Tiba di Tujuan Terkunci: Ringkasan perjalanan & opsi buat rute baru"]
  OR -->|Ya| BAN["Banner Usulan Reroute menuju Tujuan Terkunci yang Sama"]
  BAN -->|Minta Rute Ulang| U2
  BAN -->|Abaikan| N1
```

---

## 8. Kebutuhan Fungsional & User Stories (beserta Acceptance Criteria)

### FR-01: Penetapan Asal, Tujuan Terkunci & Moda Transportasi
- **User Story:** Sebagai komuter, saya ingin mencari dan mengunci titik tujuan akhir serta memilih moda perjalanan agar agen merencanakan rute sesuai kendaraan saya tanpa risiko salah tujuan.
- **Acceptance Criteria:**
  - Kolom pencarian tujuan melakukan *geocoding* dengan *debounce* dan menampilkan daftar hasil beserta alamat ringkas.
  - Saat pengguna memilih satu hasil tujuan, tujuan ditampilkan sebagai *chip* bertanda **Tujuan Terkunci** dengan koordinat pasti.
  - Titik asal otomatis mengambil lokasi GPS perangkat (jika izin diberikan) dan menyediakan opsi pilih manual/titik peta bila izin lokasi ditolak atau saat menguji lokasi kota lain di dunia.
  - Pengguna dapat memilih tiga profil moda: **Motor / Mobil** (`driving-car`, dengan keterangan jujur bahwa sepeda motor menggunakan profil jalan kendaraan bermotor standar), **Sepeda** (`cycling-regular`), dan **Jalan Kaki** (`foot-walking`).

### FR-02: Input Anggaran Keterlambatan (*Detour Budget*) & Niat Bahasa Alami
- **User Story:** Sebagai komuter dengan jadwal ketat, saya ingin menentukan batas waktu tambahan (`1 sampai 60 menit`) dan menuliskan kebutuhan singgah dalam bahasa sehari-hari tanpa harus mencari tiap kategori satu per satu.
- **Acceptance Criteria:**
  - Tersedia pemilih anggaran keterlambatan berupa chip `10 / 15 / 20 / 30 / 45 menit` (API menerima `1..60`), nilai awal `20 menit`, dengan label jelas **"Sudah termasuk waktu mampir"** (anggaran = tambahan waktu berkendara + estimasi waktu singgah).
  - Tersedia kolom teks niat bebas (contoh: *"sarapan bubur atau roti dan mampir ATM"*), ditambah tombol contoh cepat (*quick chips*) untuk mempermudah pengujian satu ketukan.
  - Tombol aksi utama bertuliskan spesifik (**"Susun Rute Singgah"**) dan dinonaktifkan hingga asal, tujuan terkunci, serta niat terisi valid.

### FR-03: Loop Penalaran Agen Multi-Tool & Transparansi *Live Audit Log*
- **User Story:** Sebagai pengguna, saya ingin melihat langkah nyata yang sedang dikerjakan agen (menghitung rute dasar, memeriksa cuaca, mencari tempat di koridor, dan memvalidasi waktu) agar saya percaya rekomendasinya bukan karangan teks.
- **Acceptance Criteria:**
  - Agen mengeksekusi pemanggilan tool sesuai kebutuhan niat: `get_base_route`, `get_weather`, `search_places_along_route` (kategori standar OSM: `restaurant`, `cafe`, `fast_food`, `fuel`, `atm`, `pharmacy`, `convenience`, `charging_station`, `toilets`), `geocode_place`, `evaluate_detour`, dan `propose_plan`.
  - Konteks cuaca dari titik tengah rute dipertimbangkan dalam alasan pemilihan kandidat (misalnya saat hujan memprioritaskan kandidat dengan jarak simpang terpendek dari jalur utama).
  - Selama status `planning`, antarmuka menampilkan daftar *Audit Log* waktu nyata yang membedakan jenis langkah (`intent`, `tool_call`, `tool_result`, `guard`, `agent`, `gate`) beserta indikator berhasil/ditolak.
  - Jika sebuah kombinasi kandidat ditolak oleh guard `OVER_BUDGET`, penolakan tersebut tampil di *Audit Log* dan agen mencoba menyusun alternatif yang lebih hemat waktu (hingga batas maksimal 8 iterasi; termasuk diizinkan mengusulkan 0 singgahan dengan penjelasan jujur bila tidak ada satu pun tempat di koridor yang muat di dalam budget).

### FR-04: Layar *Human-in-the-Loop (HITL) Approval Gate*
- **User Story:** Sebagai pemegang keputusan akhir, saya ingin memeriksa perbandingan rute dasar dan rute usulan beserta rincian waktu tiap singgahan sebelum memutuskan menyetujui atau menolak perubahan rute.
- **Acceptance Criteria:**
  - Peta menampilkan dua garis secara kontras: **Rute Dasar** (garis abu-abu putus-putus) dan **Rute Usulan** (garis solid berwarna tegas) lengkap dengan pin asal, pin urut singgahan (1, 2, 3), dan pin tujuan terkunci.
  - Kartu ringkasan menampilkan secara terpisah dan jelas:
    1. **Tambahan waktu perjalanan/rute** dan **estimasi total waktu mampir** dibandingkan terhadap **Budget Keterlambatan** pengguna (contoh: `+4 mnt rute + ~11 mnt singgah = +15 mnt dari batas 20 mnt`).
    2. **Tambahan jarak** dalam meter atau kilometer (`extraDistanceM`).
    3. Daftar kartu singgahan berisi: nama tempat, kategori, perkiraan tiba (`etaS`), perkiraan durasi mampir (`dwellS`, dilabeli sebagai perkiraan), alasan pemilihan oleh agen, dan status jam buka (nilai asli `opening_hours` atau label peringatan **"Jam buka belum terverifikasi"** bila data kosong).
  - Tersedia tindakan eksplisit:
    - **"Setujui & Mulai Navigasi"** -> mengubah status menjadi `approved` dan masuk ke layar Navigasi Aktif.
    - **"Tolak & Revisi"** (dengan kolom masukan singkat opsional, contoh: *"ganti kafe dengan minimarket saja"*) -> mencatat status `rejected` dan mengembalikan pengguna ke form rencana dengan catatan revisi terlampir.

### FR-05: Navigasi Aktif & Mode Simulasi GPS
- **User Story:** Sebagai pengendara (dan penguji produk), saya ingin melihat panduan langkah belokan berikutnya, sisa jarak/waktu menuju singgahan dan tujuan akhir, serta dapat menjalankan simulasi pergerakan GPS di sepanjang rute.
- **Acceptance Criteria:**
  - Menampilkan kartu instruksi langkah berikutnya dari `route.steps`, sisa jarak total, dan sisa durasi perjalanan.
  - Menampilkan progres titik singgahan berikutnya hingga titik tujuan akhir.
  - Menyediakan sakelar **Mode Simulasi GPS** dengan pengatur kecepatan simulasi (misal `1x`, `5x`, `15x`) yang menginterpolasi posisi pengguna secara mulus di sepanjang `route.geometry`, ditambah tombol uji **"Simulasikan Keluar Jalur"** untuk memverifikasi perilaku *off-route* tanpa harus berjalan fisik keluar jalan.

### FR-06: Deteksi Keluar Jalur (*Off-Route*) dengan *Reroute Approval Gate*
- **User Story:** Sebagai pengendara yang salah belok di tengah jalan, saya ingin aplikasi mendeteksi bahwa saya keluar jalur dan menawarkan rencana rute ulang menuju tujuan awal yang sama tanpa mengubah rute secara sepihak.
- **Acceptance Criteria:**
  - Saat jarak proyeksi posisi GPS (atau posisi simulasi) ke `route.geometry` aktif melebihi `60 meter`, aplikasi menampilkan banner peringatan keluar jalur.
  - Banner **tidak** langsung mengubah rute diam-diam, melainkan menawarkan tombol **"Susun Rute Ulang ke [Nama Tujuan Terkunci]"**.
  - Jika ditekan, permintaan rute baru dikirim dari posisi terkini dengan tujuan akhir yang tetap terkunci sama dan kembali melewati *Approval Gate* sebelum aktif.
  - Rute ulang hanya memakai singgahan yang belum dikunjungi (tidak menambah tempat baru) dan memakai **sisa** anggaran terhadap batas tiba awal, bukan anggaran penuh. Bila sisa anggaran habis, usulan langsung ke tujuan dengan pesan "Sudah melewati batas tiba awal".
  - Untuk mencegah peringatan palsu akibat GPS kota, posisi dengan akurasi lebih buruk dari `50 m` diabaikan, banner muncul setelah `3` posisi berturut-turut di atas `60 m`, dan hilang kembali di bawah `40 m`.

### FR-07: Ketahanan Data Global & Pelabelan Ketidakpastian
- **User Story:** Sebagai pengguna di berbagai kota/negara dengan kelengkapan data peta terbuka yang beragam, saya ingin mendapatkan informasi yang jujur tanpa data toko atau jam buka palsu.
- **Acceptance Criteria:**
  - Aplikasi tidak pernah menebak atau mengarang jam operasional toko apabila tag `opening_hours` tidak tersedia.
  - Apabila penyedia rute utama mengalami gangguan atau batas kuota, sistem menampilkan pemberitahuan status yang jelas (atau menggunakan estimasi cadangan yang diberi label eksplisit **"Estimasi jarak garis lurus / cadangan"**), bukan layar kosong atau *crash*.
  - Rute dasar dan rute usulan selalu dihitung dengan sumber yang sama, sehingga tambahan waktu yang ditampilkan tidak pernah berasal dari perbandingan dua sumber berbeda.

### FR-08: Onboarding & Login Google Wajib (v2.0)
- **User Story:** Sebagai pengguna baru, saya ingin masuk sekali dengan akun Google dan memahami apa yang dilakukan app dengan data saya sebelum memakainya.
- **Acceptance Criteria:**
  - Welcome animasi, lalu tombol "Masuk dengan Google" sebagai satu-satunya cara masuk. Server memverifikasi ID token Google (tanda tangan, `aud`, `iss`, `exp`, `email_verified`) dan menerbitkan token sesi 30 hari.
  - Syarat Layanan dan Kebijakan Privasi wajib disetujui sebelum masuk app; versi web tersedia tanpa login di GitHub Pages.
  - Telemetri default mati dan bisa diubah di Akun.
  - Izin diminta saat dibutuhkan dengan penjelasan (lokasi, notifikasi, mikrofon, kamera/foto). Menolak izin tidak membuat app macet: ada alternatif (pilih lokasi di peta, ketik alih-alih suara).
  - Bila Google Sign-In gagal, layar error menampilkan "Coba lagi" dan cadangan "Masuk dengan kode demo juri" (hanya aktif bila server mengizinkan).

### FR-09: Maps Harian (v2.0)
- **User Story:** Sebagai komuter, saya ingin membuka app dan langsung melihat peta, cuaca, dan tempat di sekitar, lalu mencari tujuan dengan cepat.
- **Acceptance Criteria:**
  - Peta penuh layar dengan kolom "Mau ke mana, {nama}?", chip kategori, pil cuaca, tombol lokasi saya, dan bottom sheet bertingkat "Di sekitarmu" (tempat sekitar, riwayat, Rumah/Kantor).
  - Kartu pratinjau dan detail tempat menampilkan jam buka apa adanya atau "Jam buka belum terverifikasi", rating dan ulasan komunitas, laporan kondisi terbaru beserta waktunya, dan tindakan Rute ke sini, Jadikan singgahan, Simpan, Tulis ulasan, Laporkan kondisi.
  - Pilihan rute Tercepat dan Terpendek bila penyedia rute mengembalikan alternatif.

### FR-10: Tanya Albird (Teks & Suara) dengan Guardrail Berlapis (v2.0)
- **User Story:** Sebagai pengendara, saya ingin menyampaikan niat perjalanan dengan suara atau teks singkat tanpa mengisi form.
- **Acceptance Criteria:**
  - Input suara memakai pengenal suara bawaan Android; transkrip bisa diedit sebelum dikirim.
  - Setiap pesan melewati guardrail input (panjang, kata kasar/SARA, data pribadi disamarkan, pola prompt injection) dan klasifikasi niat. Permintaan di luar topik atau berbahaya ditolak dengan alasan yang sopan dan dicatat di log moderasi.
  - Jawaban selalu berasal dari tool (kartu tempat, cuaca, kandidat tujuan, rencana). Agen tidak pernah mengunci tujuan sendiri; pengguna mengetuk kandidat untuk menguncinya, lalu alur FR-02 sampai FR-06 berjalan.

### FR-11: Ulasan & Laporan Kondisi Komunitas (v2.0)
- **User Story:** Sebagai pengguna, saya ingin membagikan kondisi tempat (tutup, stok habis, ramai, info salah) dan ulasan supaya rekomendasi untuk komuter lain lebih akurat.
- **Acceptance Criteria:**
  - Ulasan berisi rating 1 sampai 5, teks maks 500 karakter, dan foto opsional (dikompres di HP, metadata lokasi foto dibuang).
  - Laporan kondisi kedaluwarsa otomatis (TUTUP 3 jam, STOK HABIS 2 jam, RAMAI 1 jam, INFO SALAH sampai ditinjau admin).
  - Agen menerima rating dan laporan sebagai sinyal; guard menolak singgahan dengan laporan TUTUP dari minimal 2 pengguna berbeda dalam 3 jam (`PLACE_REPORTED_CLOSED`).
  - Konten yang dilaporkan 3 pengguna berbeda disembunyikan sampai ditinjau admin.

### FR-12: Social (v2.0, P1)
- **User Story:** Sebagai pengguna, saya ingin berbagi perjalanan dan tempat dengan teman dan membagikan lokasi sementara saat dalam perjalanan.
- **Acceptance Criteria:**
  - Feed Teman dan Kota, posting teks + foto + tag tempat/rute, suka, komentar, laporkan.
  - Teman ditambah lewat `@username` atau kode QR, dengan permintaan yang harus diterima.
  - Share lokasi ke teman tertentu selama 10 menit, 30 menit, atau 24 jam, bisa dihentikan kapan saja, dengan indikator aktif yang selalu terlihat.

### FR-13: Jurnal Perjalanan (v2.0)
- **User Story:** Sebagai komuter, saya ingin melihat riwayat perjalanan dan statistik untuk tahu seberapa sering saya tiba tepat waktu.
- **Acceptance Criteria:**
  - Perjalanan yang tiba tersimpan otomatis (bisa dimatikan) dengan jejak yang diringkas, singgahan, jarak, durasi, telat vs budget, dan catatan.
  - Statistik dan grafik per hari, minggu, bulan, tahun.
  - Ekspor GPX per perjalanan (P1).

### FR-14: Akun, Privasi & Bantuan (v2.0)
- **User Story:** Sebagai pemilik data, saya ingin mengatur profil, preferensi, dan privasi saya, serta bisa menghapus akun.
- **Acceptance Criteria:**
  - Profil (nama dan foto Google, `@username`, skor kontribusi), tempat dan rute favorit, preferensi (moda, budget default, suara, satuan), tema (Otomatis, Terang, Gelap).
  - Privasi & keamanan: telemetri, pengaturan share lokasi, sesi aktif, ekspor data (JSON), hapus akun yang menghapus semua data terkait.
  - Bantuan (Docs, FAQ, Support), feedback, dan Tentang (versi, tim, lisensi pihak ketiga, deklarasi penggunaan AI). Logout.

### FR-15: Moderasi & Log Admin (v2.0, P1)
- **User Story:** Sebagai admin tim, saya ingin meninjau konten yang dilaporkan dan permintaan yang ditolak guardrail.
- **Acceptance Criteria:**
  - Layar Admin hanya untuk email yang terdaftar di server (`ADMIN_EMAILS`), berisi antrean laporan, penolakan guardrail, dan tindakan sembunyikan/pulihkan.
  - Ringkasan harian lewat n8n ke Telegram admin.

---

## 9. Pengalaman Pengguna (UX), State Antarmuka & Identitas Visual

### Wajib Memiliki State Lengkap di Setiap Layar Data
1. **Empty State:** Saat aplikasi baru dibuka sebelum tujuan dipilih, tampilkan peta bersih dengan ajakan ringkas memilih tujuan dan contoh skenario perjalanan cepat. Saat pencarian koridor tidak menemukan tempat yang muat dalam budget, tampilkan penjelasan spesifik alasan budget tidak mencukupi beserta opsi menaikkan budget atau tetap lanjut dengan rute dasar tanpa singgah.
2. **Loading / Agent Thinking State:** Menampilkan *live audit log* langkah demi langkah disertai pose maskot **Albird** sedang mencari/menoleh, waktu tunggu berjalan, dan tombol batalkan jika melewati ambang batas waktu (*timeout*).
3. **Error State:** Pesan bahasa manusia dalam Bahasa Indonesia untuk kegagalan jaringan, izin GPS ditolak, kuota layanan penuh, atau kegagalan batas iterasi agen, selalu disertai tombol **"Coba Lagi"** atau **"Ubah Rencana"**.

### Struktur Layar v2.0
Navigasi bawah 4 tab **Maps | Social | Jurnal | Akun** (avatar Google di tab Akun), peta penuh layar di tab Maps, bottom sheet bertingkat, navigasi bertema gelap, dan cahaya ambient yang mengikuti waktu dan cuaca. Daftar layar lengkap: [DESIGN_BRIEF.md](./DESIGN_BRIEF.md) bagian 4.

### Identitas Visual, Maskot & Standar Aksesibilitas
- **Bahasa Antarmuka:** Bahasa Indonesia yang lugas, alami, tanpa istilah pemasaran AI berlebihan, tanpa karakter *em dash*, dan tanpa emoji dekoratif.
- **Peran Fungsional Maskot Albird:** Maskot burung merah geometris **Albird** hanya muncul pada momen bernilai informasi (saat agen memproses tool, saat menjelaskan hasil di *Approval Gate*, saat memberi tahu penolakan *Detour Budget*, saat tiba di tujuan, dan pada *empty/error state*). Ikon peluncur aplikasi memakai siluet kepala Albird berbentuk **pin peta** dalam format *Android Adaptive Icon* (*foreground*, *background*, *monochrome*).
- **Palet Warna & Kepatuhan Kontras WCAG AA:**
  - Permukaan latar utama: Putih Gading (`#F7F7F2`) dengan teks utama Ungu-Arang Gelap (`#3A2F3A`, rasio kontras `~11,86 : 1`, lolos WCAG AAA).
  - Aksen karakter Albird: Merah Albird (`#FF4F4A`), Kuning Paruh (`#FFC81E`), Oranye (`#FF9F0F`), Hijau Sayap (`#5FC41A`).
  - **Aturan Ketat Kontras Tombol:** Karena teks putih di atas `#FF4F4A` hanya memiliki kontras `3,25 : 1` (gagal WCAG AA teks normal `4,5 : 1`), tombol aksi utama wajib memakai varian merah tua berkontras tinggi (seperti `#C92A25` dengan teks putih, kontras `> 5,2 : 1`) atau teks gelap `#3A2F3A` di atas permukaan terang/aksen kuning.
- **Ergonomi Mobile:** Seluruh elemen interaktif memiliki ukuran area sentuh minimal **48 x 48 dp**, tidak ada teks terpotong atau *overflow* horizontal di layar sempit, dan atribusi sumber data peta selalu terbaca di sudut peta.

---

## 10. Metrik Keberhasilan Produk

| Metrik | Definisi & Ambang Keberhasilan (Target v1.0) | Sumber Pengukuran |
|---|---|---|
| **Destination Drift Rate (Kepatuhan Tujuan)** | **0%** rencana berstatus `awaiting_approval` atau `approved` yang memiliki titik akhir rute `> 200 m` dari koordinat tujuan terkunci pengguna. | Pengujian otomatis unit/integrasi `validatePlan` & log audit server (`guard`). |
| **Budget Compliance Rate (Kepatuhan Waktu)** | **100%** rencana yang lolos ke layar *Approval Gate* memiliki `delayS <= detourBudgetS` hasil hitung ulang penyedia rute. | Validator deterministik `validatePlan` & telemetri objek `Plan`. |
| **Unapproved Route Mutation Rate** | **0%** perubahan rute navigasi aktif yang terjadi tanpa pemanggilan eksplisit `POST /api/plans/:id/approve`. | State store server & log transisi `gate`. |
| **Plan Approval Rate (Utilitas Rekomendasi)** | **>= 70%** dari sesi yang mencapai `awaiting_approval` berakhir disetujui pengguna (`approved`) pada uji pengguna kohort awal. | Rasio transisi status `approved / awaiting_approval` di penyimpanan rencana server. |
| **End-to-End Planning Latency** | Median waktu dari pengiriman niat (`POST /api/plans`) hingga rencana siap di `awaiting_approval` **<= 12 detik** pada koneksi normal. | Selisih *timestamp* `AuditEntry` pertama (`intent`) hingga `gate` (`awaiting_approval`). |

---

## 11. Ketergantungan Sistem, Ruang Lingkup Data & Asumsi Jujur

### Ketergantungan Eksternal
1. **Model Penalaran & Function Calling:** Gemini API (lewat endpoint OpenAI-compatible resmi) untuk menafsirkan niat bahasa alami, memilih urutan pemanggilan tool, dan merangkum alasan rekomendasi. Gateway 9router milik tim hanya menjadi cadangan opsional. Koordinat pengguna tidak dikirim ke model.
2. **Data Geokode, Rute & POI Global:** OpenRouteService untuk rute dan geokode, Overpass API (OpenStreetMap) untuk tempat di sepanjang koridor.
3. **Data Cuaca Koridor:** Open-Meteo API pada koordinat titik tengah perjalanan.
4. **Peta:** MapLibre GL JS dengan style OpenFreeMap (data © OpenStreetMap contributors), bergaya Google Maps tanpa memakai Google Maps SDK (yang mewajibkan billing).
5. **Infrastruktur:** VPS Debian milik tim dengan Dokploy (HTTPS otomatis), SQLite dan folder media di volume VPS, pemantauan dan ringkasan harian lewat n8n.
6. **Login:** Google Sign-In lewat Android Credential Manager dan project Google Cloud gratis (tanpa billing).
7. **Suara:** pengenal suara bawaan Android.

### Asumsi & Keterbatasan Produk v1.0 yang Diakui Secara Transparan
1. **Profil Sepeda Motor:** Penyedia rute terbuka global standar belum menyediakan profil khusus sepeda motor yang memodelkan selap-selip kemacetan atau jalan tikus mikro, sehingga opsi **Motor / Mobil** memakai profil `driving-car`.
2. **Heuristik Durasi Singgah (*Dwell Time*):** Lama waktu berhenti di tiap lokasi (contoh: SPBU 5 menit, ATM 3 menit, apotek/minimarket 6 menit, makanan cepat saji 12 menit, kafe 15 menit, restoran 25 menit) merupakan estimasi kategori standar, bukan waktu antrean waktu nyata di lokasi.
3. **Variasi Kelengkapan POI & Jam Buka Global:** Kelengkapan titik UMKM dan atribut `opening_hours` di OpenStreetMap bervariasi antarnegara dan antarkota; kualitas rekomendasi bergantung pada kepadatan data lokal di koridor tersebut.

---

## 12. Pertanyaan Produk Terbuka & Risiko Produk

### Keputusan Produk (Ditutup 11 Desember 2026)
Ketiga pertanyaan terbuka sebelumnya sudah diputuskan dan dicatat di `IMPLEMENTATION_PLAN.md` bagian 9:
1. **Default *Detour Budget*:** satu angka gabungan (tambahan berkendara + estimasi waktu mampir), default **20 menit**, chip `10 / 15 / 20 / 30 / 45`. Layar persetujuan tetap memisahkan rincian `waktu rute` dan `waktu singgah`.
2. **Kedalaman Kontrol di *Approval Gate*:** persetujuan tingkat rencana (**Setujui & Mulai Navigasi** vs **Tolak & Revisi** dengan chip catatan cepat dan teks). Melepas singgahan satu per satu di luar scope v1.0.
3. **Sumber Waktu Tempuh:** profil jalan statis OpenRouteService. Data lalu lintas waktu nyata di luar scope v1.0 dan diakui jujur sebagai keterbatasan.

### Risiko Produk & Mitigasi
| Risiko Produk | Dampak bagi Pengguna | Mitigasi Produk |
|---|---|---|
| Default budget terlalu kecil dibanding estimasi durasi makan/kafe (15 sampai 25 mnt) sehingga semua rencana ditolak guard. | Pengguna mengira aplikasi gagal menemukan tempat padahal tempatnya ada. | Default 20 mnt, agen mengutamakan `fast_food`/`cafe` untuk niat makan saat budget di bawah 30 mnt, rincian `waktu rute` vs `waktu singgah` dipisah di layar, dan server mengirim `suggestedBudgetMin` sehingga layar menampilkan saran angka nyata (contoh: "Naikkan ke 30 mnt agar restoran muat"). |
| Beberapa juri menguji bersamaan dari jaringan yang sama. | Juri kedua tertahan karena dianggap pengguna yang sama. | Batas satu rencana berjalan dihitung per perangkat (`X-Device-Id`), bukan per IP. |
| Server dimulai ulang saat penilaian. | Rute ulang gagal karena rencana yang disetujui hilang. | Rencana disimpan ke snapshot JSON dan dimuat ulang saat start. |
| Latensi pencarian POI koridor melambat pada rute antarkota yang sangat panjang. | Pengguna menunggu terlalu lama di layar *loading*. | Batasi pencuplikan titik koridor menggunakan `samplePolyline` dan terapkan batas waktu respons (*timeout*) beserta *cache* koridor. |
| Data nama/deskripsi tempat publik di peta terbuka berisi teks aneh yang memicu *prompt injection* ke agen AI. | Ringkasan agen terganggu atau menyimpang. | Perlakukan seluruh teks POI eksternal sebagai data tidak tepercaya di dalam prompt sistem, dan pastikan *Destination Lock* serta validasi ID kandidat berjalan murni di kode server. |

---

## 13. Checklist Kelengkapan PRD

- [x] Pernyataan masalah beserta bukti data terverifikasi (Bagian 2)
- [x] Pengguna sasaran dan segmen utama yang spesifik (Bagian 3)
- [x] Sasaran produk (*goals*) dan non-sasaran eksplisit (*non-goals*) v1.0 (Bagian 5)
- [x] *User stories* dengan *acceptance criteria* terukur (Bagian 8)
- [x] Metrik keberhasilan produk, ambang batas, dan sumber pengukuran (Bagian 10)
- [x] Alternatif yang dipertimbangkan dan *baseline* tanpa produk (Bagian 4)
- [x] Ruang lingkup, ketergantungan, dan asumsi produk yang jujur (Bagian 6 & 11)
- [x] Pertanyaan produk terbuka dan matriks risiko produk (Bagian 12)
