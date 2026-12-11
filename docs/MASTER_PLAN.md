> **Status (11 Des 2026).** Bagian 1 (matriks kepatuhan guidebook), bagian 2 sampai 3 (riset dan positioning), bagian 6 (growth), dan bagian 7 (referensi) tetap berlaku. Bagian 4 (opsi A sampai D dan hosting) dan jadwal bersyarat di bagian 5.2 sudah diputuskan di [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md): MapLibre di WebView, ORS + Overpass + Open-Meteo, HITL C1 + C2, GitHub Pages untuk QR, dan VPS tim untuk hosting. Label tombol yang berlaku: "Setujui & Mulai Navigasi" dan "Tolak & Revisi".

# MASTER PLAN: Albird Maps — Tech League 2026 (Software Development)

**Nama Proyek:** Albird Maps  
**Kompetisi:** Tech League 2026 — Cabang Software Development (GDG on Campus IPB University)  
**Tema Lomba:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*  
**Tanggal Baseline:** 11 Desember 2026 (**26 hari selisih kalender** menuju tenggat pengumpulan 6 Januari 2027 pukul 23.59 WIB, atau **27 hari kalender inklusif**: 21 hari Desember + 6 hari Januari; target kirim internal: **5 Januari 2027**)  
**Status Dokumen:** Master Plan & Analisis Multi-Aspek (Pra-Keputusan Opsi Teknis P0; tanpa modifikasi berkas lama maupun kode aplikasi)  
**Tim (4 Orang):** Gilank (Team Leader & Backend/Agent Engineer), Sabiyo (Android/Infra Engineer), Abdhi (UI/UX & Brand Designer), Javier (Presenter, Riset & QA)

---

## 1. Ringkasan Eksekutif & Matriks Kepatuhan Lomba (`software-development.pdf`)

### 1.1 Identitas Proyek & Konteks Kompresi Waktu
**Albird Maps** adalah aplikasi navigasi Android berbasis agen AI dengan cakupan peta global (OpenStreetMap) yang dirancang untuk membantu pengguna berpindah dari titik asal ke tujuan utama sambil menyisipkan singgahan urusan harian secara terkendali (*corridor errand chaining*) melalui mekanisme pengaman kode deterministik (*Destination Lock* dan *Detour Budget*) serta persetujuan manusia (*Human-in-the-Loop Approval Gate*).

Periode kerja resmi Preliminary dibuka 7 Desember 2026–6 Januari 2027 (30 hari selisih / **31 hari kalender inklusif**, `software-development.pdf` hal. 7, 14). Karena perencanaan final dimulai pada **11 Desember 2026**, tim memiliki sisa waktu **26 hari selisih kalender** (**27 hari kalender inklusif**, dengan target *submit* internal **5 Januari 2027** agar tersedia penyangga 1 hari sebelum penutupan otomatis server pada **6 Januari 2027 pukul 23.59 WIB**). Dari 4 anggota tim, **hanya 2 orang yang menulis kode produksi inti** (Gilank di backend/agen dan Sabiyo di aplikasi Android/CI-CD/hosting), sementara Abdhi fokus pada desain UI/UX, aset maskot, poster, dan penyuntingan video, dan Javier fokus pada riset data lapangan, skenario uji, naskah demo, serta presentasi.

### 1.2 Matriks Kepatuhan Lomba Lengkap (`software-development.pdf`)

Seluruh persyaratan di bawah ini dipetakan langsung dari dokumen panduan resmi `software-development.pdf` (27 halaman):

#### A. Kriteria Wajib Tema & Bentuk Produk (hal. 1, 3–4, 6, 12)
| Aspek | Ketentuan Resmi Guidebook | Sitasi Halaman | Implikasi Wajib bagi Albird Maps |
|---|---|---|---|
| **Tema Utama** | *"Agentic Era: Human-AI Collaboration in the Digital Economy"* | hal. 1, 3, 4, 6 | Solusi harus membuktikan kolaborasi manusia-AI dalam konteks ekonomi digital, bukan sekadar utilitas pasif. |
| **Kriteria 1: Beyond Text Generation** | Agen tidak boleh hanya berupa antarmuka tanya-jawab (*chatbot*/*prompt-response wrapper*); harus memicu komputasi atau aksi sistem lanjutan. | hal. 6 | Masukan pengguna memicu komputasi rute, pencarian POI, perhitungan selisih waktu/jarak, dan penyusunan rencana terstruktur. |
| **Kriteria 2: Tool Calling / Action Execution** | Agen berinteraksi secara terprogram dengan lingkungan (API internal/eksternal, kueri basis data, baca/tulis berkas, atau *webhook*). | hal. 6, 12 | Agen mengeksekusi *function calling* ke tool geocode, routing, Overpass POI, cuaca Open-Meteo, evaluator detour, dan generator proposal rencana. |
| **Kriteria 3: Reasoning & Task Decomposition** | Agen menerima instruksi tingkat tinggi, memecahnya menjadi sub-tugas, dan mengeksekusi secara sekuensial atau adaptif. | hal. 6 | Permintaan komuter dipecah menjadi: rute dasar -> cek cuaca -> pencarian kandidat koridor -> evaluasi budget -> validasi guard -> revisi jika ditolak guard. |
| **Kriteria 4: Human-in-the-Loop (HITL)** | Titik persetujuan (*approval gate*) wajib sebelum aksi kritis/permanen dieksekusi; manusia memegang kendali akhir. | hal. 6, 12 | Status `awaiting_approval` tidak mengubah rute navigasi aktif; perubahan rute hanya sah setelah pengguna menekan Setujui (`POST /approve`). |
| **Bentuk Produk** | Web, Mobile (Android/iOS), atau Desktop; harus berupa perangkat lunak interaktif utuh (UI + logika backend), bukan *raw CLI/prompt* atau *mockup* statis. *No-code* hanya boleh untuk komponen UI pendukung. | hal. 12 | Aplikasi Android utuh (Expo React Native + TypeScript) terhubung HTTPS ke backend agen (Hono + TypeScript). |

#### B. Lini Masa Resmi, Registrasi & Pengumpulan (hal. 4–5, 7–9, 11–12, 20–21, 27)
| Tahapan / Tonggak | Tanggal & Batas Waktu (WIB) | Ketentuan Kritis & Sitasi |
|---|---|---|
| **Pendaftaran Early Bird** | 7–9 Des 2026 | Rp69.000/tim (hal. 4, 11) — **sudah terlewati** per 11 Des 2026. |
| **Pendaftaran Reguler** | 10 Des 2026 – 4 Jan 2027 | Rp79.000/tim via *payment gateway* Dashboard Peserta (hal. 4, 11–12). Wajib: kartu mahasiswa/surat aktif, bukti *follow* `@gdgoc.ipb`, unggah Twibbon (`https://ipb.link/twibbon-tech-league`) tag `@gdgoc.ipb` (hal. 11). Anggota 2–4 orang terkunci setelah registrasi tutup (hal. 5, 9); biaya non-refundable (hal. 10). |
| **Masa Pengerjaan Preliminary** | 7 Des 2026 – 6 Jan 2027 | Total **30 hari selisih** (**31 hari inklusif**); per 11 Des 2026 tersisa **26 hari selisih** (**27 hari inklusif** hingga 6 Jan 2027) (hal. 7, 14). |
| **Deadline Pengumpulan Karya** | **6 Jan 2027, 23.59 WIB** | Timestamp server Dashboard Peserta yang berlaku; terlambat 1 menit ditolak/terkunci otomatis; kirim via Email/WA tidak sah (hal. 4–5, 7, 27). Karya dibekukan setelah deadline (hal. 7, 20, 27). |
| **Penilaian Preliminary** | 7–10 Jan 2027 | Evaluasi berkas + uji mandiri (*smoke test*) juri; memilih **5 finalis terbaik** (hal. 4, 7). |
| **Pengumuman & Konfirmasi Finalis** | **11 Jan 2027** (konfirmasi maks **23.59 WIB**) | Wajib konfirmasi kehadiran; tim yang mundur digantikan peringkat berikutnya (hal. 4, 7, 9). |
| **Voting Juara Favorit** | **11–19 Jan 2027, 23.59 WIB** | Poster finalis diunggah di IG `@gdgoc.ipb`; tautan QR preview wajib **tanpa login** & aktif min. s.d. **19 Jan 2027** (hal. 4, 8, 18, 21). |
| **Technical Meeting Finalis** | **12 Jan 2027** (Zoom) | Pengundian urutan presentasi & pengarahan teknis (hal. 4, 7). |
| **Deadline Pitch Deck Final** | **16 Jan 2027, 23.59 WIB** | Format PDF/PPTX diunggah ke Dashboard Peserta (hal. 4, 7, 21). |
| **Presentasi Final (Live)** | **17 Jan 2027** (Zoom) | Demo langsung sinkron + tanya jawab untuk 5 finalis (hal. 5, 7–8, 20, 22). |
| **Pengumuman Pemenang** | **20 Jan 2027** | Kanal resmi panitia; keputusan juri mutlak (hal. 5, 8). |
| **Awarding (Offline)** | **30 Jan 2027** | **Wajib hadir luring minimal 1 perwakilan tim**, bila tidak hadiah dinyatakan **hangus**; akomodasi mandiri; demo/eksibisi diimbau aktif s.d. 30 Jan (hal. 5, 8, 18, 21, 27). |

#### C. Spesifikasi Berkas Wajib, Tata Tulis & Penamaan (hal. 10, 13–21, 26)
1. **Proposal Teknis (PDF)** — Penamaan: `SoftDev_[NamaTim]_[NamaKetuaTim]_Proposal.pdf` (hal. 16):
   - **Batas Halaman & Tata Letak:** Maksimal **10 halaman isi** (tidak termasuk sampul, daftar pustaka, dan lampiran; halaman isi berlebih **tidak dinilai**, hal. 20), Bahasa Indonesia, kertas A4, margin **Kiri 4 cm, Atas 3 cm, Kanan 3 cm, Bawah 3 cm**, spasi **1,5**, jenis font konsisten terbaca, ukuran berkas maks. **10 MB** (hal. 13–15).
   - **6 Bagian Wajib Berurutan** (kurang satu bagian = tidak lengkap, hal. 13–14): (1) *Latar Belakang Masalah* (konteks ekonomi digital, **1 pelanggan utama**, bukti/data lapangan, batasan ruang lingkup), (2) *Solusi yang Ditawarkan* (platform, 3–5 fitur utama, diferensiasi vs solusi eksisting, pembagian peran AI vs HITL), (3) *Rancangan Teknis* (diagram arsitektur sistem, alur kerja pengguna & agen, spesifikasi integrasi AI/model/tool/API, *tech stack* beserta versi & pustaka utama), (4) *Rencana Pengerjaan* (pembagian tugas 4 peran & jadwal 7 Des 2026–6 Jan 2027), (5) *Dampak dan Keberlanjutan* (metrik terukur, potensi adopsi nyata, peta jalan pasca-lomba), (6) *Kesimpulan dan Saran* (ringkasan, keterbatasan teknis jujur, rencana pengembangan).
   - **Sampul (Unified Cover):** Tidak dihitung dalam 10 halaman; **dilarang** berisi abstrak/ringkasan/penjelasan; menggunakan templat resmi `[link cover proposal]`, judul Bahasa Indonesia, label `"Tech League - Software Development Competition"`, nama tim, nama lengkap + NIM/NISN seluruh anggota, asal instansi ketua, tahun pengumpulan, logo instansi opsional (hal. 15).
   - **Daftar Pustaka:** Maks. **1 halaman** di luar 10 halaman isi, format konsisten (**IEEE disarankan**, hal. 15).
   - **Lampiran:** Maks. **5 halaman** di luar batas isi (kelebihan tidak dinilai, hal. 20); wajib memuat **3–6 *screenshot*** aplikasi berjalan beserta keterangan 1 baris (memakai **data sintetis/fiktif murni** tanpa koordinat pribadi/PII, hal. 10, 17); potongan kode/pseudocode maks. **10 baris per blok** dengan font monospace (**Courier New**) **10 pt**; *screenshot* lingkungan dev, diagram/ERD tambahan, atau tabel perbandingan; **dilarang** menaruh narasi analisis isi utama di lampiran (bila ada, tidak dinilai, hal. 16).
2. **Poster Karya (PNG/JPG)** — Penamaan: `SoftDev_[NamaTim]_[NamaKetuaTim]_Poster.png` (atau `.jpg`, hal. 16):
   - Rasio vertikal **4:5**, resolusi minimal **1080 × 1350 px** (hal. 16).
   - Memuat identitas tim, judul karya, fitur/arsitektur inti, visual antarmuka, dan **QR Code** menuju tautan *preview* **tanpa login** yang aktif minimal hingga **19 Jan 2027** (hal. 8, 13, 16, 21).
3. **Repositori Kode Publik (GitHub/GitLab URL)** (hal. 13, 17, 20):
   - Wajib **publik** (repositori privat = tidak dinilai, hal. 20).
   - `README.md` wajib memuat **9 bagian persis** (hal. 17): `(i) project header`, `(ii) key feature`, `(iii) tech stack`, `(iv) system prerequisites`, `(v) variabel lingkungan`, `(vi) getting started`, `(vii) usage example`, `(viii) demo credential`, `(ix) license & acknowledgments`.
4. **Rilis Aplikasi Berjalan (GitHub Release APK + Backend URL)** (hal. 13, 18, 20–21):
   - Aplikasi Android wajib dikumpulkan sebagai **tautan GitHub Release berisi berkas APK** beserta instruksi instalasi pada `README.md` (hal. 18), serta URL backend aktif (tanpa penghalang login atau dengan akun demo tersedia) minimal hingga **19 Jan 2027** dan **diimbau hingga 30 Jan 2027** (hal. 18, 20–21).
   - **Batas Pemeliharaan Pasca-6 Jan (hal. 20):** Hanya diperbolehkan melakukan *restart* server, *redeploy* pada *commit* yang sama persis, perpanjangan hosting, isi ulang kuota/API key, reset/tambah akun demo dummy, atau merekam video cadangan dari versi yang dibekukan. Penambahan fitur baru atau perubahan perilaku inti pasca-6 Jan dilarang.
5. **Video Demo 1-Take (URL)** (hal. 13, 16–17):
   - Durasi **90 detik – 3 menit**, resolusi minimal **720p** (>3 menit hanya dinilai sampai menit 3:00; di luar rentang = penalti **-5 poin**, hal. 17).
   - Unggah ke **YouTube (Unlisted)** atau **Google Drive (Anyone with the link can view)**, dapat diakses min. s.d. **19 Jan 2027** (hal. 16–17).
   - Rekaman layar **1-take berkelanjutan** (tanpa potongan yang menyembunyikan galat, kegagalan, atau percobaan ulang; *voiceover* opsional atau teks di layar).
   - Menampilkan berurutan: alur *end-to-end* pengguna, eksekusi agen AI nyata (*tool calling*, pemanggilan API, kueri/log), dan titik persetujuan HITL sebelum eksekusi kritis, sesuai versi yang dibekukan dan hanya memakai data sintetis/dummy/terlisensi (hal. 17).
6. **Surat Pernyataan Orisinalitas (PDF)** — Penamaan: `SoftDev_[NamaTim]_[NamaKetuaTim]_Orisinalitas.pdf` (hal. 10, 13, 16, 19–20, 26):
   - Templat resmi, ditandatangani elektronik oleh ketua tim, mencantumkan nama lengkap, NIM/NISN, tanggal tiap penanda tangan, serta **deklarasi eksplisit penggunaan alat AI** (hal. 10, 13, 19, 26). Bila ada konsep/proyek terdahulu yang diadaptasi, wajib dideklarasikan di Proposal Teknis (hal. 19).
7. **Data Identitas Tim** (hal. 13): Diisi pada Dashboard Peserta.
8. **Pitch Deck Final (PDF/PPTX, khusus 5 Finalis)** (hal. 7, 21):
   - Tenggat **16 Jan 2027, 23.59 WIB**; dirancang untuk presentasi + live demo maks. **10 menit**; wajib mencantumkan daftar **pustaka/dependensi utama beserta lisensinya**, **deklarasi penggunaan alat AI**, dan hanya menggunakan data sintetis/dummy/publik berlisensi (hal. 21 butir 2–3).

#### D. Aturan Ketat Data Sintetis/Fiktif & Atribusi Lisensi Pihak Ketiga (hal. 10, 17, 21)
- **Larangan PII & Data Nyata Tanpa Izin (hal. 10 butir 9, hal. 17 butir 8, hal. 21 butir 3):** Seluruh artefak—UI aplikasi dan 3–6 *screenshot* lampiran proposal, video demo 1-take, repositori publik, sesi *live demo* Final, dan Pitch Deck—**wajib** menggunakan data sintetis/fiktif atau data terbuka berlisensi. Dilarang keras memakai koordinat rumah pribadi anggota tim, nomor telepon/identitas pribadi nyata, atau riwayat transaksi/lokasi pengguna nyata tanpa persetujuan tertulis.
- **Atribusi Lisensi Pihak Ketiga (hal. 10 butir 8, hal. 17 bagian ix, hal. 21 butir 2):** Seluruh pustaka kode (*dependencies*), penyedia data/tile peta (OSM/ORS/OpenFreeMap/CARTO/dll.), model AI, font, dan aset visual/maskot/ikon wajib dicantumkan lisensi serta atribusinya secara eksplisit di `README.md`, Proposal, dan Pitch Deck.

#### E. Syarat Gugur ("Tidak Dinilai") & Tingkatan Sanksi (hal. 10, 16–17, 20, 24–25)
| Kategori | Kondisi Pemicu | Konsekuensi Resmi | Sitasi |
|---|---|---|---|
| **Tidak Dinilai (Gugur Administratif)** | Berkas/URL wajib tidak lengkap saat deadline; berkas rusak (*corrupt*); tautan terkunci (*permission denied* / butuh login tanpa kredensial demo); repositori privat; surat orisinalitas salah templat atau tanpa tanda tangan. | Karya **tidak dinilai** oleh dewan juri. | hal. 20 |
| **Pelanggaran Ringan** | Kesalahan format/penamaan berkas (`SoftDev_[NamaTim]_[NamaKetuaTim]_...`); durasi video di luar rentang 90 detik–3 menit. | Pengurangan **-5 poin**. | hal. 16–17, 24 |
| **Pelanggaran Sedang** | Ketidakhadiran tanpa izin, ketidakpatuhan instruksi panitia, pelanggaran ketertiban. | Pengurangan **-15 poin**. | hal. 24 |
| **Pelanggaran Besar** | Plagiarisme, pemalsuan data/dokumen, penggunaan AI atau karya/aset pihak ketiga tanpa deklarasi/atribusi (hal. 10 butir 8), penggunaan data pribadi/PII tanpa izin (hal. 10 butir 9, hal. 21 butir 3), kecurangan, praktik *joki* (pihak luar menulis logika inti/UI/arsitektur, hal. 19), konten SARA/terlarang (hal. 10), mengganggu jalannya acara. | **Diskualifikasi seluruh tim** (meski dilakukan 1 anggota) + **pencabutan penghargaan secara retroaktif**; klarifikasi 1×24 jam. | hal. 10, 19, 24–25 |

#### F. Bobot Rubrik Penilaian & Aturan Eksekusi Final (hal. 8, 21–24)
| Tahap | Komponen Penilaian | Bobot | Fokus Pembuktian Kunci |
|---|---|---|---|
| **Preliminary** (hal. 23) | Implementasi Agen AI & Kolaborasi Manusia | **25%** | *Tool calling* nyata, otonomi pemecahan tugas, batas HITL jelas di video & *smoke test* juri. |
| | Fungsionalitas & Kualitas Teknis Produk | **20%** | Stabilitas APK, alur E2E di video, kualitas repo/`README`/dokumentasi, kelengkapan fitur inti. |
| | Identifikasi Masalah & Nilai Solusi | **20%** | Masalah ekonomi digital tajam, **1 pelanggan utama**, bukti data lapangan, diferensiasi vs kompetitor. |
| | Arsitektur Sistem & Rekayasa Teknis | **15%** | Diagram arsitektur logis, pilihan *tech stack* berdasar alasan kuat, efisiensi integrasi API/AI. |
| | Rancangan UI/UX & Visual Poster | **10%** | Kemudahan pakai, konsistensi UI, estetika poster 4:5, tautan QR *preview* aktif tanpa login. |
| | Potensi Dampak & Keberlanjutan | **10%** | Metrik dampak pengguna terukur, peta jalan pasca-kompetisi realistis. |
| **Final** (hal. 24) | Demonstrasi Live & Eksekusi Agen AI | **30%** | *Live demo* lancar, eksekusi otonom agen handal, HITL responsif. |
| | Penguasaan Teknis & Tanya Jawab | **25%** | Pemahaman mendalam arsitektur/algoritma, ***code ownership*** semua presenter, ketepatan Q&A. |
| | Fungsionalitas & Stabilitas Aplikasi | **20%** | Performa *live*, ketahanan penanganan galat (*error handling*), kelancaran E2E. |
| | Kualitas Presentasi & Pitch Deck | **15%** | Alur jelas, efektivitas visual, daftar lisensi & deklarasi AI, manajemen waktu 10 menit. |
| | UI/UX & Kesiapan Pengguna | **10%** | Kemudahan navigasi saat demo, kesiapan adopsi dunia nyata. |

**Aturan Sesi Live Final (hal. 8, 21–22):** Total durasi **20 menit** per finalis: **10 menit** presentasi + *live demo* sinkron via Zoom *screen share*, diikuti **10 menit** tanya jawab juri. Jika terjadi gangguan teknis saat *live demo*, tim diberi jendela pemulihan maksimal **2 menit** (**timer 10 menit tetap berjalan!**), setelah itu tim **wajib** beralih memutar video demo cadangan dari versi yang dibekukan. Seluruh anggota yang tampil presentasi **wajib mampu menjelaskan kode sumber, alur fitur, arsitektur sistem, dan logika agen AI** secara mendalam saat Q&A (hal. 22). Maksimal 1 mentor diperbolehkan membantu mengoperasikan *slide*/*screen share* saat presentasi, dilarang berbicara/menjawab/membisikkan jawaban, dan **wajib keluar dari *breakout room* Zoom ketika sesi Q&A dimulai** (hal. 21–22).

### 1.3 Audit Kesenjangan Guidebook & Pra-Kondisi Segera (Baseline 11 Des 2026)
1. **Early Bird Sudah Lewat (7–9 Des):** Tim wajib segera mendaftar pada jalur **Reguler (Rp79.000/tim, batas 4 Jan 2027)** di Dashboard Peserta tanpa menunggu aplikasi rampung (hal. 4, 11).
2. **Placeholder `[link cover proposal]` (hal. 15 & 27):** Tautan templat sampul resmi di PDF masih berupa teks merah literal `[link cover proposal]`. Tim wajib memantau `gdgocipb.com` / `@gdgoc.ipb` dan mengonfirmasi langsung ke Contact Person Software Development: **Cetta Ananta Maulana (kontak di guidebook hal. 27)**.
3. **Verifikasi Berkas Pendaftaran Lokal (`Downloads\foto twibbon`):** `docs/PLAN.md` bagian 12 mencatat folder `C:\Users\HYPE AMD\Downloads\foto twibbon` memiliki 4 sub-folder anggota (Abdhi, Gilank, Javier, Sabiyo) berisi masing-masing 3 berkas, tetapi isi dan kejelasannya belum diverifikasi secara visual. Harus dicek manual sebelum unggah.
4. **Pembersihan Artefak Legacy & Sinkronisasi Kontrak Workspace:**
   - `docs/PLAN.md` bagian 2 masih memuat diagram Mermaid lama (*invoice/receivables* `list_receivables`) serta bagian 11 & 18 mengunci opsi tunggal (WebView+Leaflet+OSM dan ORS 8.000+/hari) yang tidak akurat. Dokumen master plan ini mengganti seluruh rujukan *legacy* dan mempresentasikan opsi secara netral (Pro & Kontra).
   - `docs/SPEC.md` baris 60 tidak mencantumkan properti `legDurationsS: number[]` pada tipe `RouteSummary`, padahal `server/src/domain/types.ts` baris 30 sudah mendefinisikan `legDurationsS: number[]`. Saat implementasi P1 dimulai, `docs/SPEC.md` dan `mobile/src/api/types.ts` harus diselaraskan ke `server/src/domain/types.ts` sebagai sumber kebenaran tipe.

---

## 2. Analisis Kebutuhan, Fleksibilitas & Relevansi Kondisi Terkini (R2)

### 2.1 Analisis Kondisi Riil Proyek & Kapasitas Tim
| Dimensi | Kondisi Terobservasi di Workspace | Batasan & Fleksibilitas Operasional |
|---|---|---|
| **Sisa Waktu (26 Hari Selisih / 27 Hari Inklusif)** | 11 Des 2026 – 6 Jan 2027 (23.59 WIB), termasuk *feature freeze* 1 Jan dan target kirim 5 Jan. | Efektif **21 hari koding inklusif** (11–31 Des) dan **4 hari produksi berkas + rekaman 1-take** (1–4 Jan). Ruang untuk eksperimen berisiko atau *over-engineering* hampir nol. |
| **Beban 2 Engineer Inti** | Dari 4 anggota, hanya **Gilank** (backend/agen/proposal) dan **Sabiyo** (Android/peta/CI APK/deploy) yang menulis kode. | Setiap keputusan teknis pada Keputusan A–D harus meminimalkan *boilerplate* native yang rapuh, mendukung pengujian mock/deterministik sejak dini, dan membebaskan Gilank cukup waktu menulis Proposal 10 halaman + README 9 bagian. |
| **Baseline Kode Workspace** | `server/`: `hono@^5.0.1`, `zod@^4.6.7`, `@hono/node-server@^2.1.11`, `typescript@^7.0.2`, `vitest@^5.1.2`, `tsx@^4.23.15`; sudah ada `src/domain/types.ts` (lengkap dengan `legDurationsS`) dan `src/domain/geo.ts` (`haversineM`, `projectOnPolyline`, `samplePolyline`). `mobile/`: `expo@~58.1.2`, `react@19.3.0`, `react-native@0.88.2`, `typescript@~6.0.3` (masih templat bawaan Expo). | Backend domain tipe dan geometri dasar sudah siap dipakai; sebaliknya sisi Android dimulai dari templat kosong Expo SDK 58 (dirilis Okt 2026) dan `mobile/AGENTS.md` mewajibkan `npx expo install`, Expo Router (`src/app/`), dan CNG (*Continuous Native Generation*) tanpa sunting manual folder `android/`. |
| **Aset Visual Tersedia** | `assets/mascot/mascot-reference.jpg` & `app-icon-reference.jpg` tersedia. | Belum berbentuk SVG vektor siap pakai; Abdhi perlu mengekspor ke SVG dan *adaptive icon* Android (foreground/background/monochrome) pada fase awal. |
| **Kuota API & Hosting Gratis (s.d. 19/30 Jan)** | Mesin lokal belum menyimpan API key ORS maupun Gemini (`PLAN.md` hal. 324); estimasi awal `PLAN.md` menyebut ORS "8.000+ req/hari". | **Koreksi terverifikasi:** Kuota standar gratis ORS (sekarang pindah ke **`https://api.heigit.org/`**) hanya **2.000 req/hari** untuk Directions V2 (`40/menit`) dan **500/hari** untuk POIs/Matrix! [26] Gemini Free Tier juga memiliki batas RPD ketat dan tiap *loop tool calling* menghabiskan beberapa permintaan diskret sekaligus (serta data prompt dapat dipakai untuk melatih model) [43]. Selain itu, backend harus tetap hidup tanpa *cold start* ekstrem minimal sampai 19 Jan (dan 30 Jan untuk Awarding). |
| **Uji Navigasi & 1-Take Video** | Navigasi lapangan tidak mungkin direkam 1-take sambil mengendarai motor dengan aman dan stabil. | Aplikasi wajib menyediakan **Mode Simulasi GPS** di sepanjang *polyline* rute serta **Provider Mock/Cache Deterministik** sebagai jaring pengaman tes dan video cadangan. |

### 2.2 Relevansi Kondisi Terkini: Ekonomi Digital Indonesia & Era Agen AI (Riset Terverifikasi)
Mengapa aplikasi navigasi multi-singgahan berbasis agen AI relevan secara ekonomi dan teknologi pada akhir 2026–awal 2027?

1. **Ekonomi Digital Indonesia & Sektor Mobilitas Terbesar ASEAN:** Laporan *e-Conomy SEA 2026: Building the Intelligent Economy* (Google, Temasek, Bain, Okt 2026) mencatat GMV ekonomi digital Indonesia mencapai **$119 miliar** pada 2026 (+16% YoY, proyeksi **$227 miliar** pada 2030). Sektor **Online Transport & Food Delivery** Indonesia mencapai **$11 miliar** (+10% YoY)—menjadi pasar transportasi daring terbesar di Asia Tenggara [1], [2], [3].
2. **Kesiapan Konsumen terhadap Agen AI & Penetrasi Android:** Laporan yang sama mencatat terdapat **162 juta pengguna bulanan AI** di Indonesia (~54% populasi usia kerja memakai AI generatif) dan **>84%** konsumen menyatakan terbuka menggunakan agen AI untuk mencari harga terbaik maupun membantu transaksi digital [1], [2]. Di sisi perangkat keras, penetrasi internet Indonesia mencapai **235,26 juta jiwa (81,72%)** pada 2026 (APJII) [4], sementara pangsa sistem operasi ponsel didominasi **Android sebesar ~78,79%** (vs iOS ~21,18%, StatCounter Nov 2025–Nov 2026) [5]. Hal ini memvalidasi keputusan memfokuskan rilis awal pada Android.
3. **Skala Komuter Harian & Dominasi Sepeda Motor:** Survei Komuter Jabodetabek BPS (dirilis 28 Maret 2024) mencatat **4.414.974 komuter** (3,15 juta rumah tangga; ~3,6 juta pekerja dan ~800 ribu pelajar/mahasiswa), dengan pangsa penggunaan kendaraan pribadi mencapai **79,02%** saat berangkat dan **77,93%** saat pulang, serta **93,4%** rumah tangga komuter memiliki sepeda motor (vs 32,7% mobil) [6]. Secara nasional, data BPS/Korlantas tahun 2024 mencatat **139.450.013 unit sepeda motor** dari total 166.465.914 kendaraan bermotor, sementara total armada kendaraan nasional pada 2025 meningkat menjadi **~173,41 juta unit** (~145 juta unit di antaranya sepeda motor) [7], dengan penjualan motor baru mencapai 6,41 juta unit pada 2025 dan target AISI 2026 sebesar 6,4–6,7 juta unit [8].
4. **Fenomena *Trip Chaining* & Jembatan ke Ekonomi UMKM Lokal:** Studi FHWA/NHTS (McGuckin, Zmud, & Nakamoto) menunjukkan **~27% pekerja komuter hari kerja** (lebih dari 18 juta pekerja di AS pada NHTS 2001) menyisipkan singgahan berdurasi `<= 30 menit` di dalam perjalanan berangkat atau pulang kerja [9], sementara analisis data mobilitas U.S. DOT/BTS (DOE *Fact of the Week #1230*, 2022) mencatat **52% dari seluruh perjalanan harian** berjarak kurang dari 3 mil (~4,8 km) dan 28% kurang dari 1 mil [10]. *(Catatan jujur: survei komuter BPS belum mempublikasikan persentase longitudinal trip chaining Indonesia yang setara dengan NHTS AS; hal ini dicatat transparan di Bagian 8).* Di sisi suplai ekonomi digital, data SIDT-UMKM/Kementerian mencatat **~30,2 juta unit UMKM non-pertanian** (dari total ~59–65 juta UMKM) dan **>90% merchant QRIS** di Indonesia adalah UMKM [11]. Namun, jutaan warung makan, apotek independen, bengkel, dan toko kelontong di koridor komuter kerap kalah visibilitas dibanding toko rantai besar atau aplikasi pesan-antar berbiaya komisi tinggi. Agen navigasi yang menyisipkan singgahan relevan *di sepanjang rute yang sudah ditempuh* tanpa membuat pengguna terlambat menciptakan pertemuan langsung antara efisiensi waktu komuter dan penemuan UMKM hiper-lokal (*hyperlocal corridor discovery*).

### 2.3 Matriks Perbandingan Kompetitor (Berbasis Fitur Terverifikasi)

Agar positioning Albird Maps tidak naif di hadapan juri (rubrik Masalah & Nilai Solusi 20%), tabel berikut membandingkan kemampuan nyata kompetitor per Desember 2026:

| Dimensi | Google Maps + Gemini (*Ask Maps*, rilis ID Agt 2026) | Waze | GrabMaps / Gojek | Organic Maps / OsmAnd | **Albird Maps (Target Sistem)** |
|---|---|---|---|---|---|
| **Cakupan & Basis Data** | Global (data proprietary Google + UGC) [12] | Global (berbasis komunitas pengemudi) [13] | Asia Tenggara (fokus driver & merchant ekosistem tertutup) [14], [15] | Global (100% OpenStreetMap *offline*) [16], [17] | Global (OSM/Overpass + *route provider* terbuka + cuaca Open-Meteo) |
| **Perencanaan Multi-Singgahan AI** | **Ya** — *Ask Maps* mendukung pertanyaan konversasional & saran *"Add stops"* dengan lencana `+X mnt` [12] | **Terbatas** — Maksimal **1 singgahan antara** (*Add a stop*), tanpa perencana AI multi-titik [13] | Tidak dirancang untuk perencana *errand chaining* pribadi bebas-ekosistem [14] | **Tidak ada** — hanya pencarian kategori & *waypoint* manual tanpa penalaran AI [16], [17] | **Ya** — Pemecahan tugas agen multi-langkah (*route -> cuaca -> koridor -> evaluasi -> proposal*) |
| **Batas Keterlambatan Matematis (*Detour Budget*)** | Tidak ada batas numerik keras (`max_late_min`) yang dieksekusi ulang oleh validator deterministik | Tidak ada | Tidak ada untuk navigasi pribadi | Tidak ada | **Ya (Guard Deterministik)** — Dihitung ulang di kode server `(durasi baru − durasi dasar) + estimasi singgah <= budget` |
| **Kunci Tujuan (*Destination Lock*)** | Pengguna bisa tidak sengaja mengganti tujuan utama saat berinteraksi | Manual oleh pengguna | Terikat order/tujuan driver | Manual oleh pengguna | **Ya (Guard Deterministik)** — Tujuan terkunci di sesi server; tool agen tak punya parameter tujuan; jarak titik akhir `<= 200 m` |
| **Transparansi Audit & HITL Gate** | Jawaban AI berbentuk ringkasan/kartu; log pemanggilan tool & penolakan validator tidak diekspos | Tidak ada agen AI | Tertutup (optimasi internal sistem) | Tidak ada agen AI | **Ya (Native HITL + Audit Log)** — Panel jejak tool call, alasan penolakan guard, & tombol Setujui/Ubah/Tolak eksplisit sebelum rute berubah |
| **Di Mana Kompetitor Tetap Unggul (Pengakuan Jujur)** | Keakuratan trafik *real-time*, kelengkapan POI & jam buka komersial, serta navigasi suara tingkat produksi | Peringatan bahaya/polisi *crowdsourced* sangat cepat | Data gang/alamat mikro driver & integrasi transaksi langsung | Berfungsi penuh *offline* tanpa koneksi seluler & nol ketergantungan kuota API | **Celah Spesifik Albird:** Kepercayaan berbasis kendali (*bounded autonomy*), jaminan matematis tidak melenceng, dan transparansi keputusan agen AI. |

---

## 3. Penajaman Ide & Positioning Produk (R3)

### 3.1 Evaluasi & Penetapan 1 Pelanggan Utama (Syarat Rubrik 20%, hal. 23 & 26)
Guidebook menegaskan Proposal wajib menetapkan **satu pelanggan utama** secara tajam. Berikut evaluasi tiga kandidat segmen terhadap rubrik dan realitas 26 hari:

| Kandidat Pelanggan | Kesesuaian Data Lapangan (RI & Global) | Kecocokan Cakupan OSM Global | Kelayakan Eksekusi 26 Hari (2 Engineer) | Kekuatan Narasi Ekonomi Digital | Keputusan |
|---|---|---|---|---|---|
| **1. Pengendara Komuter Harian Urban** (pekerja & mahasiswa di koridor kota, khususnya roda dua / kendaraan pribadi) | **Sangat Kuat:** 4,41 juta komuter Jabodetabek (93,4% kepemilikan motor) + >139 juta motor nasional (BPS 2024) + ~27% pekerja komuter melakukan *trip chaining* (NHTS) [6], [7], [9]. | **Tinggi:** POI harian (SPBU, ATM, apotek, warung makan/kafe, minimarket) paling banyak tersedia di koridor jalan utama kota di OSM global. | **Sangat Layak:** Tidak butuh integrasi sistem logistik, manifest barang, atau *payment gateway* B2B. | **Tinggi:** Menghemat waktu produktif harian sekaligus mengarahkan belanja mikro komuter ke UMKM di sepanjang jalur koridor tanpa biaya perantara aplikasi *delivery*. | **DIPILIH SEBAGAI PELANGGAN UTAMA** |
| **2. Kurir / Logistik Mikro UMKM** | Kuat di Indonesia, tetapi metrik rute kurir lebih menuntut optimasi VRP (*Vehicle Routing Problem*) multi-titik (>5–20 titik) + *proof of delivery*. | Sedang: Butuh alamat spesifik gang/rumah presisi tinggi yang masih timpang di OSM SEA (kelengkapan bangunan ~7–17%) [18]. | **Berisiko Tinggi:** VRP multi-stop + manajemen status paket terlalu berat untuk 2 engineer dalam 21 hari koding. | Kuat di efisiensi logistik, namun berisiko bergeser dari identitas Albird Maps (*consumer navigation*). | Jalur Ekspansi Pasca-Lomba (B2B2C) |
| **3. Wisatawan / *Field Sales*** | Musiman/niche; sulit mengikat narasi produktivitas harian di ekonomi digital. | Baik di pusat wisata, lemah di area non-turis. | Layak, tetapi kurang tajam membedakan diri dari Google Maps *Ask Maps* untuk wisata. | Lemah dibanding produktivitas harian & UMKM koridor. | Segmen Sekunder Alami (fitur sama bekerja global) |

**Penetapan Tajam (R3):**
- **Pelanggan Utama:** **Pengendara Komuter Harian Urban** (pekerja dan mahasiswa berusia 18–40 tahun pengguna Android yang melakukan perjalanan pergi-pulang rutin di koridor perkotaan—dengan konteks validasi utama komuter roda dua/pribadi di kota-kota Indonesia, namun arsitektur rute tetap berjalan secara global untuk mode berkendara, bersepeda, dan berjalan kaki).
- **Sudut Pandang Ekonomi Digital (*Agentic Era*):** ***"Corridor Errand Chaining & Hyperlocal MSME Discovery Without Derailing Time"***. Selama ini, komuter yang kehabisan waktu memilih antara (a) tidak mampir sama sekali, (b) menebak-nebak tempat singgah dan berakhir terlambat ke kantor/kampus, atau (c) membayar biaya ekstra layanan *on-demand* untuk kebutuhan kecil yang sebenarnya berada di pinggir jalur komutenya. Albird Maps berkolaborasi dengan komuter untuk menemukan singgahan relevan (termasuk warung, kafe, apotek, dan toko lokal UMKM) *dalam batas keterlambatan yang disepakati*, tanpa mengambil alih kemudi keputusan manusia.

### 3.2 Bukti Keselarasan 4 Kriteria *Agentic Era* & Guard Deterministik
Arsitektur Albird Maps memisahkan secara tegas **kecerdasan penalaran probabilistik (LLM)** dari **kepastian matematis sistem (Kode Deterministik)**:

1. **Beyond Text Generation:** Agen menghasilkan struktur `Plan` lengkap berisi geometri *polyline* rute dasar, geometri rute baru, segmen durasi per leg (`legDurationsS`), daftar singgahan terurut, estimasi waktu tiba (`etaS`) & singgah (`dwellS`), selisih keterlambatan (`delayS`), serta peringatan (*warnings*).
2. **Tool Calling / Action Execution:** Enam tool backend nyata dieksekusi oleh server atas permintaan terstruktur model AI: `get_base_route`, `get_weather`, `search_places_along_route`, `geocode_place`, `evaluate_detour`, dan `propose_plan` (yang memicu state `awaiting_approval`).
3. **Reasoning & Task Decomposition:** Agen memecah niat bahasa alami (mis. *"ke kampus jam 09.00, sempat sarapan dan isi bensin, telat maksimal 10 menit"*) menjadi urutan sub-tugas: menghitung *baseline* -> memeriksa cuaca koridor (mis. hujan memprioritaskan tempat dekat jalur utama) -> menyaring kandidat POI -> mengevaluasi kombinasi -> mengoreksi pilihan secara otonom bila validator deterministik menolak rencana (*self-correction loop* maks. 8 iterasi).
4. **Human-in-the-Loop (HITL) Approval Gate:** Sebelum navigasi berubah, sistem berhenti pada status `awaiting_approval`. Pengguna melihat perbandingan jelas (*rute dasar vs rute usulan + tambahan menit + tambahan meter + alasan tiap singgahan + peringatan jam buka*) lalu memilih **Setujui**, **Ubah/Beri Masukan**, atau **Tolak**.
5. **Empat Guard Deterministik di Kode (Bukan Prompt):**
   - **Destination Lock (`<= 200 m`):** Titik akhir disimpan dari input pengguna di sesi server; tool agen tidak memiliki parameter tujuan; `validatePlan` memverifikasi titik akhir geometri rute baru berjarak `<= 200 m` dari tujuan terkunci (`DESTINATION_MISMATCH` jika melanggar).
   - **Detour Budget:** `validatePlan` menghitung ulang durasi rute lewat penyedia routing nyata (bukan angka LLM): `(durasi rute baru − durasi dasar) + estimasi singgah <= detourBudgetS`, serta kewajaran `durasi rute baru <= 2 × durasi dasar` (`OVER_BUDGET` / `ROUTE_TOO_LONG`).
   - **Registry-Only Stop IDs:** Setiap `stop_id` harus berasal dari kandidat resmi yang dikembalikan tool sesi berjalan (`UNKNOWN_STOP`, maks. 3 singgahan, tanpa duplikat, diurutkan oleh `projectOnPolyline` di `server/src/domain/geo.ts`).
   - **Audit Log Transparan:** Setiap langkah (`intent`, `tool_call`, `tool_result`, `guard`, `agent`, `gate`) tercatat terstruktur dan tampil di UI untuk membuktikan ke juri bahwa guard benar-benar bekerja.

### 3.3 Kohesi Brand, Maskot (`mascot-reference.jpg`) & Ikon (`app-icon-reference.jpg`)
Analisis langsung terhadap kedua berkas referensi visual di `assets/mascot/`:
- **Maskot (`mascot-reference.jpg`):** Karakter burung nuri/beo merah geometris datar dengan badan kapsul vertikal, **2 mata bulat besar**, paruh kuning-oranye, jambul 2 helai merah, sayap merah berujung hijau, ekor kuning-hijau, dan kaki kuning di atas latar putih gading.
- **Ikon Aplikasi (`app-icon-reference.jpg`):** Kepala burung merah bergaya **1 mata besar** yang menyatu menjadi **pin peta** berujung kuning-oranye di bawah, garis tepi putih tebal, jambul merah tua, berlatar langit biru muda dan bukit hijau diagonal. Teruji pada pratinjau `200 px`, `120 px`, `80 px`, dan `48 px` serta simulasi *dock* Android—bentuk pin dan mata tetap terbaca jelas hingga `48 px`, sedangkan detail jambul kecil menyatu aman pada ukuran mini.

**Fungsi Operasional Maskot di Aplikasi (Bukan Sekadar Hiasan):**
| State Aplikasi | Peran Visual & Informasi Albird |
|---|---|
| **Agen Berpikir / *Tool Calling*** | Pose Albird menoleh/mencari sambil menemani *live audit log* ringkas (*"Menghitung rute dasar..."*, *"Mengecek cuaca koridor..."*). |
| **HITL Approval Gate** | Pose Albird menunjuk/memegang kartu ringkasan usulan rute (`+X mnt · +Y m`) bersama tombol Setujui, Ubah, dan Tolak. |
| **Penolakan Guard / Koreksi Agen** | Pose Albird bingung/waspada saat menjelaskan penolakan deterministik (*"Opsi sebelumnya melampaui batas telat 10 menit, menyusun ulang alternatif lebih dekat..."*)—menjual nilai *Destination Lock* langsung ke juri. |
| **Tiba / Empty / Error State** | Pose Albird senang saat tiba di tujuan terkunci, serta ilustrasi informatif saat koneksi terputus atau tidak ada singgahan dalam budget. |

**Catatan Kritis Desain & Aksesibilitas (Tindak Lanjut P0–P1 Abdhi):**
1. **Keputusan Gaya 2-Mata vs 1-Mata:** Disarankan mempertahankan **ikon 1-mata pin** sebagai simbol *app icon* / *launcher* dan *marker* tujuan peta (karena siluetnya paling kuat pada 48 dp), serta **maskot 2-mata kapsul** sebagai pendamping ekspresif di layar aplikasi/poster—dengan menyamakan persis palet warna dan ketebalan *stroke* agar terasa satu keluarga.
2. **Audit Kontras WCAG AA pada Merah `#FF4F4A`:** Berdasarkan perhitungan luminansi relatif sRGB, teks putih murni (`#FFFFFF`) di atas latar merah maskot `#FF4F4A` menghasilkan rasio kontras sekitar **3,25 : 1**. Nilai ini lolos ambang batas komponen UI & teks besar (`>= 3,0 : 1`), **tetapi gagal pada syarat WCAG AA teks normal (`>= 4,5 : 1`)**. Oleh karena itu, `#FF4F4A` tidak boleh dipakai sebagai latar tombol berisi teks kecil putih; gunakan teks gelap `#3A2F3A` di atas latar putih gading `#F7F7F2` (rasio **~11,86 : 1**), atau gelapkan varian warna tombol CTA primer (mis. merah tua `#C92A25`, kontras `> 5,2 : 1` dengan putih) sambil menjaga `#FF4F4A` untuk ilustrasi maskot dan aksen grafis.
3. **Android Adaptive Icon:** Ikon JPEG saat ini tidak boleh dipakai langsung sebagai *launcher icon*; harus dipisah menjadi *foreground layer* (burung-pin dalam zona aman 66% tengah), *background layer* (langit + bukit diagonal), dan versi *monochrome* untuk Android 13+.

---

## 4. Perbandingan Opsi Implementasi Teknis — PROS & CONS ONLY (R4)

> **Prinsip Bagian Ini:** Sesuai kriteria perancangan R4, seluruh keputusan arsitektur kritis di bawah ini disajikan secara objektif dalam bentuk **perbandingan opsi (Pro, Kontra, Implikasi terhadap sisa 26 hari selisih / 27 hari inklusif & 2 engineer, serta Kondisi Memilih)** **tanpa memaksa satu keputusan tunggal** sebelum tim melakukan penandatanganan di gerbang P0 (11–12 Desember 2026).

### Keputusan A — Android Map SDK & Rendering (`mobile/` Expo SDK 58 / RN 0.88.2)

Konteks terverifikasi: `mobile/package.json` memakai `expo@~58.1.2` dan `react-native@0.88.2`. Selain itu, *public tile server* resmi `tile.openstreetmap.org` **melarang** penggunaan aplikasi seluler produksi yang mengambil *tile* dalam volume besar secara langsung; penggunaan alternatif seperti **OpenFreeMap** (vektor tak terbatas tanpa kunci, atribusi OSM+OpenMapTiles) [19], **CARTO** (5 juta req/bln non-komersial dengan kunci gratis) [20], atau **MapTiler** (100 ribu req/bln + 5 ribu sesi/bln non-komersial dengan logo) [21] wajib diperhatikan. Dari sisi *build* APK Android: **GitHub Actions** menyediakan menit *runner* gratis **tak terbatas** untuk repositori publik [22], sedangkan **Expo EAS Free** dibatasi **30 build/bulan (15 Android + 15 iOS)** dengan batas waktu *build* 45 menit dan antrean bersama [23].

| Opsi | Pro | Kontra | Implikasi 26 Hari & 2 Engineer (Sabiyo) | Kapan Memilih Opsi Ini |
|---|---|---|---|---|
| **A1: `react-native-webview` + Leaflet + Tile OpenFreeMap / CARTO** | - Bekerja di **Expo Go** bawaan tanpa konfigurasi modul native kompleks pada tahap awal UI.<br>- Kontrol penuh atas *polyline*, animasi *marker* Albird, dan *overlay* Leaflet lewat JS standar.<br>- Tidak memerlukan Google Cloud Billing atau API Key Google Maps.<br>- Bebas kuota EAS bila APK dikompilasi lokal/CI via `expo prebuild` + Gradle di GitHub Actions (unlimited public repo). | - *Rendering* berjalan di Chromium WebView DOM, sehingga *pan/zoom* 60 FPS terasa kurang mulus dibanding peta vektor GPU native pada Android kelas menengah-bawah.<br>- Komunikasi gestur sentuh antara *bottom sheet* React Native dan WebView butuh penanganan hati-hati.<br>- Tetap tidak boleh memakai `tile.openstreetmap.org` secara mentah untuk produksi; wajib mengarah ke penyedia tile ramah aplikasi (mis. CARTO raster/vector atau MapTiler free) dengan atribusi terlihat. | **Paling ringan di P1–P2:** Sabiyo bisa langsung mengiterasi peta dan simulasi GPS di perangkat nyata dengan cepat tanpa tersangkut error *native build* Gradle/CMake di minggu pertama, sehingga lebih banyak waktu tersisa untuk uji E2E & polish UI. | Pilih jika prioritas utama adalah **kecepatan iterasi stabil** dalam 21 hari koding efektif dan menghindari risiko tersendatnya *native linker/SDK* pada RN `0.88.2`. |
| **A2: `@maplibre/maplibre-react-native` + OpenFreeMap (Vector Tiles)** | - Rendering peta vektor native akselerasi GPU **60–120 FPS**; tampilan sangat profesional di video demo & uji juri.<br>- Cocok dipadukan dengan **OpenFreeMap** (vektor gratis tanpa API key & tanpa kartu kredit) [19].<br>- Tidak memerlukan Google Cloud Billing.<br>- Tetap selaras dengan identitas terbuka OSM. | - **Tidak berjalan di Expo Go**; wajib memakai **Expo Development Build + CNG** (`mobile/AGENTS.md`) sejak hari pertama.<br>- Risiko ketidakcocokan *plugin* / versi C++/Gradle pada **Expo SDK 58 / React Native 0.88.2** (arsitektur baru *New Architecture*) yang berpotensi memakan waktu *debugging* 2–4 hari.<br>- Iterasi APK memakan kuota EAS Free (maks 15 Android/bln) kecuali Sabiyo men-setup *workflow* Gradle di GitHub Actions sejak P1. | **Risiko *front-loaded* tinggi:** Jika *build* native MapLibre + SDK 58 mulus dalam 1–2 hari, hasil UX terbaik; jika macet di konfigurasi Gradle/NDK, jadwal P1 bisa bergeser dan menyita waktu Gilank/Sabiyo. | Pilih jika Sabiyo sudah teruji membuild APK MapLibre di RN New Architecture/Expo SDK 58 dalam **uji *spike* maks. 24 jam di P0**, dan tim menargetkan kualitas visual peta kelas produksi. |
| **A3: `react-native-maps` (Google Maps SDK via CNG)** | - Performa peta native stabil, familiar bagi penguji Android, dan mendukung *rendering* *polyline* serta *marker* bawaan secara halus.<br>- Dokumentasi Expo Config Plugin tersedia resmi [24]. | - Wajib memiliki **Google Maps API Key (Android)** yang dikunci SHA-1 **dan akun Google Cloud Billing aktif (kartu kredit/debit)** meski masuk kuota gratis bulanan (*$200 credit* resmi berakhir per 1 Maret 2025, diganti *cap* gratis per kategori SKU) [25].<br>- **Tidak berjalan di Expo Go** untuk SDK Android terbaru dengan konfigurasi produksi; butuh Development Build/APK.<br>- Ketergantungan penuh pada ekosistem Google berisiko saat audit biaya atau pembatasan kunci bila repo menjadi publik (kunci APK mudah diekstrak jika pembatasan SHA-1 lalai). | **Beban administrasi & keamanan ekstra:** Mengharuskan salah satu anggota memiliki kartu pembayaran terverifikasi Cloud Billing serta disiplin tinggi mengamankan SHA-1 *keystore* rilis sebelum *push* ke repo publik. | Pilih hanya jika tim sudah memiliki akun Google Cloud Billing aktif yang aman dan mengutamakan stabilitas peta Google native di atas prinsip tumpukan terbuka OSM. |

---

### Keputusan B — Strategi Data Routing, Trafik, Cuaca & POI Global Gratis

**Koreksi Fakta Penting terhadap `docs/PLAN.md`:** Asumsi awal `PLAN.md` bahwa OpenRouteService (ORS) memberi 8.000+ req/hari ternyata **tidak akurat**. Berdasarkan dokumentasi resmi terkini: (1) ORS telah memigrasikan *endpoint* ke `https://api.heigit.org/`, (2) kuota gratis standar Directions V2 adalah **2.000 req/hari (`40/menit`)**, Pelias Geocoding **3.000/hari (`100/menit`)**, dan POIs/Matrix **500/hari (`60` & `40/menit`)**, serta (3) ORS **tidak memiliki profil `motorcycle`** (hanya `driving-car`, `cycling-*`, `foot-walking`, `wheelchair`) [26]. Di sisi lain, kelengkapan POI & tag `opening_hours` OpenStreetMap sangat timpang antarwilayah (rata-rata bangunan urban Global South/Asia Tenggara ~7%–17% vs Eropa/Amerika Utara 50%–80%, dan `opening_hours` di luar pusat komersial Indonesia sangat jarang) [18].

| Opsi | Pro | Kontra | Implikasi 26 Hari & 2 Engineer (Gilank) | Kapan Memilih Opsi Ini |
|---|---|---|---|---|
| **B1: Managed Free Open Stack (ORS `api.heigit.org` + Overpass API + Open-Meteo + Fallback Haversine)** | - **Nol kartu kredit**, nol infrastruktur VM rute yang harus dirawat.<br>- Satu penyedia ORS mencakup routing 3 profil + Pelias geocoding global; Overpass API menyediakan POI koridor (<10.000 kueri/hari & <1 GB/hari gratis) [27]; Open-Meteo menyediakan cuaca global gratis non-komersial (**10.000 req/hari**, tanpa kunci, lisensi CC BY 4.0) [28].<br>- Cocok langsung dengan antarmuka `server/src/domain/types.ts` (`driving-car`, `cycling-regular`, `foot-walking`). | - **Tidak ada trafik *real-time*:** estimasi durasi bersifat statis berdasarkan kecepatan profil jalan OSM (motor memakai `driving-car`).<br>- Overpass publik bersifat sekuensial; antrean >15 detik memicu HTTP `429` [27], berisiko melambat saat *live demo*.<br>- Kuota Matrix/POIs ORS hanya 500/hari bila dipakai langsung; butuh *caching* agresif dan pemakaian Overpass untuk pencarian koridor. | **Tercepat diimplementasikan:** Gilank cukup menulis 3 adaptor HTTP + *in-memory cache* + *fallback* Haversine dalam 2–3 hari, menyisakan waktu besar untuk menguji loop agen dan guard `validatePlan`. | Pilih jika tim mengutamakan **kecepatan rilis & nol biaya/kartu**, serta jujur membingkai estimasi waktu berbasis kecepatan jaringan jalan statis + ketidakpastian *live traffic*. |
| **B2: Self-Hosted Routing & Geocode (OSRM / Valhalla + Photon/Nominatim) + Overpass** | - Tidak terikat batas 2.000 req/hari ORS; kontrol penuh atas *profile* Lua OSRM (bahkan secara teori bisa menyetel profil kecepatan motor kustom).<br>- Latensi *routing* sangat rendah jika berada di jaringan VPS yang sama dengan backend.<br>- Mematuhi larangan penggunaan server demo publik `router.project-osrm.org` untuk produksi [29]. | - **Kebutuhan RAM/disk besar:** Build PBF Indonesia saja butuh 4–8 GiB RAM (disarankan 8–16 GiB) di OSRM atau 16–32 GiB RAM build di Valhalla; cakupan **seluruh dunia (Planet)** membutuhkan **256–400+ GiB RAM build** (OSRM) atau 2–8 GiB runtime + ~100 GiB SSD (Valhalla) [30], [31].<br>- Server gratis tidak mampu menampung *instance* routing global; tetap butuh VPS berbayar atau cakupan terkunci 1 wilayah saja (bertentangan dengan mandat global). | **Beban DevOps tidak sebanding:** Mengurus Docker PBF build, memori OOM, dan server ekstra akan menyedot habis waktu Sabiyo & Gilank yang seharusnya dipakai menstabilkan fitur agen & aplikasi Android. | Pilih hanya jika tim sudah memiliki VPS berbayar berkapasitas besar yang siap pakai dan memang menuntut profil kecepatan motor kustom skala regional. |
| **B3: Hybrid Free Routing + Traffic-Aware API (mis. TomTom Freemium) + Curated Corridor Cache + Uncertainty UI** | - **TomTom Routing API** menawarkan paket pengembang *Freemium* **20.000 *routing*/bln & 2.500 *matrix*/bln** dengan data trafik historis & *real-time* **tanpa kartu kredit di tingkat awal** (cukup atribusi `© TomTom`) [32]—berbeda dengan Google Routes (10k/5k/1k, **wajib kartu kredit**) [25], Mapbox (pendaftaran awal bisa memakai token uji coba terbatas tanpa kartu kredit, namun **kartu kredit wajib** untuk membuka penuh tier gratis 100.000 Directions/bln) [33], atau HERE Base Plan (**wajib kartu kredit**) [34].<br>- Mengatasi celah utama B1 pada akurasi waktu tempuh di jam sibuk kota (nilai tambah besar di hadapan juri).<br>- Dipadukan *curated cache* koridor demo + *fallback* ORS/Haversine dan label UI jujur saat `opening_hours` OSM kosong. | - Menambah kompleksitas adaptor penyedia (TomTom memakai struktur JSON/polyline berbeda dari ORS) dan harus memetakan `driving-car` / `motorcycle` sesuai parameter API masing-masing.<br>- Risiko ketergantungan pada kebijakan *tier* gratis eksternal & batas 2.500 *matrix*/bln (cukup untuk demo dan juri, perlu *rate limit* agar tidak boros).<br>- Tetap bergantung pada Overpass/OSM untuk POI, sehingga masalah kelengkapan `opening_hours` di Indonesia tetap memerlukan *fallback* tampilan *"jam buka belum terverifikasi"*. | **Kompleksitas sedang (tambahan ±2 hari backend):** Gilank perlu menulis abstraksi `RouteProvider` yang rapi agar bisa memakai TomTom untuk rute *traffic-aware* (dengan *fallback* otomatis ke ORS atau Haversine jika kuota habis/gagal). | Pilih jika tim ingin menghadirkan **estimasi berbasis trafik nyata tanpa kartu kredit** sebagai pembeda kuat melawan solusi statis murni, sambil tetap memiliki *fallback* ORS/Haversine. |

---

### Keputusan C — Mekanisme *Human-in-the-Loop* (HITL) & Guard Deterministik

| Opsi | Pro | Kontra | Implikasi 26 Hari & 2 Engineer (Gilank & Sabiyo) | Kapan Memilih Opsi Ini |
|---|---|---|---|---|
| **C1: Upfront Plan-Level Approval Gate + `validatePlan` Deterministik** | - Sangat bersih, mudah dipahami juri dalam video 90 detik–3 menit, dan selaras langsung dengan kontrak `SPEC.md` (`awaiting_approval` -> `POST /approve` / `POST /reject`).<br>- Satu titik kendali tegas memastikan tidak ada perubahan rute di luar persetujuan pengguna.<br>- Risiko *race condition* antar status di aplikasi Android paling kecil. | - Interaksi manusia terjadi terutama **sebelum perjalanan dimulai**; jika terjadi kemacetan/hambatan di tengah jalan saat simulasi navigasi, pengguna harus memicu perencanaan ulang secara manual atau menolak dan meminta revisi teks. | **Paling aman untuk 21 hari koding:** Mengurangi jumlah layar dan state transisi di aplikasi Android serta menyederhanakan pengujian integrasi API & Vitest. | Pilih jika tim fokus menonjolkan ketangguhan guard deterministik (`Destination Lock`, `Detour Budget`, `Audit Log`) secara bebas bug pada fase *Preliminary* & *Final*. |
| **C2: Two-Stage HITL (Upfront Approval Gate + Mid-Navigation Off-Route / Trigger Proposal Gate)** | - Memperlihatkan kolaborasi manusia-AI **secara dinamis saat navigasi berjalan**: ketika simulasi GPS keluar jalur (*off-route*) atau kondisi rute berubah, agen otomatis menyusun *usulan reroute* menuju tujuan terkunci yang sama, tetapi **menahan eksekusinya** di *banner* HITL hingga pengguna menyetujui.<br>- Memberikan momen *"wow"* yang kuat pada kriteria Final *Live Demo & Eksekusi Agen* (30%). | - Membutuhkan state mesin ganda di layar Navigasi Android (`active_nav` vs `pending_reroute_gate`), penanganan pembatalan *polyline* lama vs baru, serta sinkronisasi dengan mode simulasi GPS.<br>- Menambah skenario tes edge-case yang harus divalidasi agar video 1-take tidak macet di tengah simulasi. | **Tambahan beban ±3–4 hari (Sabiyo + Gilank):** Membutuhkan koordinasi ketat pada P2 agar layar navigasi tetap responsif dan tombol pemulihan *reroute* mudah didemonstrasikan di Zoom 10 menit. | Pilih jika P1 selesai tepat waktu (17 Des) dan tim ingin memaksimalkan skor rubrik HITL (25% Preliminary, 30% Final) dengan skenario *off-route recovery* yang spektakuler namun tetap terkunci ke tujuan awal. |
| **C3: Interactive Stop-Swapper / Inline Budget-Slider HITL** | - Pengguna tidak hanya menekan Setujui/Tolak secara biner, melainkan dapat mencentang/menghapus kandidat singgahan atau menggeser *slider* budget waktu (mis. 10 -> 15 menit) dan melihat `validatePlan` menghitung ulang selisih keterlambatan secara instan sebelum mengunci rencana. | - Berpotensi memicu banyak permintaan API rute tambahan saat pengguna menggeser *slider* berulang kali (menguras kuota Gemini/ORS/TomTom jika tidak di-*debounce* atau dihitung lokal dari matriks awal).<br>- Antarmuka lebih padat di layar ponsel kecil dan memperlama alur presentasi 10 menit jika tidak diringkas. | **Beban UI & State sinkronisasi tinggi:** Abdhi & Sabiyo harus merancang komponen daftar kandidat interaktif + *debouncing* serta batas panggilan provider di server. | Pilih jika tim ingin menekankan kendali kolaboratif granular manusia atas kombinasi singgahan, dengan syarat matriks jarak antar kandidat dihitung di awal untuk menghemat kuota API. |

---

### Keputusan D — Solusi Tautan *Preview* Tanpa Login untuk QR Code Poster (Aktif min. s.d. 19 Jan 2027)

Panduan mewajibkan QR Code di poster 4:5 mengarah ke tautan *preview* yang dapat diakses **tanpa login** (hal. 8, 18, 21) dan tetap aktif minimal hingga berakhirnya Voting Juara Favorit (**19 Jan 2027**, serta diimbau s.d. **30 Jan 2027**).

| Opsi | Pro | Kontra | Implikasi 26 Hari & Beban Tim | Kapan Memilih Opsi Ini |
|---|---|---|---|---|
| **D1: GitHub Pages Interactive Microsite (Landing Statis + Link Langsung APK Release + Video 1-Take Tersemat)** | - **Nol login, nol biaya, SLA tinggi**, berada dalam satu repositori publik yang sama dengan kode proyek (batas situs 1 GB, *soft limit* bandwidth 100 GB/bln) [35].<br>- Pengunjung yang memindai QR poster dari ponsel saat Voting (11–19 Jan) langsung melihat halaman produk rapi dengan tombol **Unduh APK v1.0**, pemutar **Video Demo**, diagram **Cara Kerja Agentic Guard**, dan tautan **Repo Publik**—jauh lebih persuasif daripada halaman teks mentah. | - Membutuhkan pembuatan 1 halaman web statis HTML/CSS responsif ringan (dikerjakan di luar aplikasi inti, mis. di cabang/folder `docs-site/` atau `gh-pages`).<br>- Perlu kehati-hatian agar halaman microsite tidak disalahartikan sebagai bagian aplikasi web, melainkan halaman *showcase* informasi & distribusi APK. | **Beban ringan (±0,5–1 hari di P4):** Dapat disiapkan oleh Abdhi/Gilank bersamaan dengan penyusunan poster dan README tanpa menyentuh backend atau kode Android. | Pilih jika ingin memaksimalkan **konversi pemilih & impresi juri** ketika memindai QR Code dari Instagram/poster di ponsel. |
| **D2: Cloudflare Pages / Firebase Hosting Spark / Vercel Production Static Showcase** | - **Cloudflare Pages** menawarkan bandwidth & permintaan statis tak terbatas tanpa login [36]; UI responsif cepat melalui CDN global.<br>- Dapat di-deploy terpisah jika tim ingin memisahkan domain showcase dari URL GitHub. | - **Firebase Hosting Spark** memiliki batas transfer **10 GB/bln (~360 MB/hari hard cap)**—jika file APK (~25–40 MB) di-host langsung di Firebase dan diunduh >10–15 orang/hari, situs bisa terkena pembatasan kuota harian! [37]<br>- **Vercel Hobby** melarang penggunaan komersial, dan **URL Preview** (non-production) Vercel dapat mengaktifkan proteksi login secara default—berbahaya jika keliru menautkan URL preview [38]. | **Beban konfigurasi akun ekstra:** Menambah akun/proyek terpisah untuk dipantau hingga 30 Jan dibanding menjaga semuanya di satu ekosistem GitHub. | Pilih **Cloudflare Pages** jika ingin CDN statis tanpa batas kuota dan URL singkat kustom; **hindari** menaruh berkas APK di Firebase Spark atau menautkan URL preview Vercel. |
| **D3: Tautan Langsung GitHub Release + YouTube Unlisted / Google Drive** | - **Nol pekerjaan tambahan** membangun halaman microsite.<br>- GitHub Release publik & YouTube Unlisted dapat diakses tanpa login. | - **UX ponsel buruk untuk Voting IG:** Pengunjung awam yang memindai QR Code menuju GitHub Release langsung disuguhi halaman teknis berisi daftar aset `.apk` dan *Source code (zip)* tanpa penjelasan visual produk.<br>- Google Drive di peramban ponsel sering memunculkan banner ajakan login/aplikasi Drive atau galat pemutaran video pada peramban *in-app* Instagram. | **Hampir nol kerja tambahan**, tetapi melemahkan daya tarik konversi pada fase Voting 11–19 Jan dan rubrik Poster 10%. | Pilih hanya sebagai **opsi darurat** apabila waktu di P4 habis total untuk stabilisasi aplikasi & video 1-take. |

---

### Keputusan Tambahan (Pendukung Kritis): Hosting Backend Free-Tier (Anti-Sleep s.d. 19/30 Jan 2027)

Karena rubrik Preliminary melakukan *smoke test* juri (7–10 Jan) dan Final hanya memberi **2 menit pemulihan teknis** sebelum wajib beralih ke video cadangan (hal. 22), perilaku *sleep / cold start* dari penyedia hosting gratis adalah titik risiko fatal:

| Opsi Hosting Backend | Pro | Kontra | Implikasi ke Demo & Uji Juri |
|---|---|---|---|
| **Cloudflare Workers (Hono Edge-Native)** | - **100.000 req/hari gratis**, **nol *cold start*** (V8 isolate instan), dan framework **Hono** di `server/package.json` berjalan *native* di Workers [39].<br>- Mendukung `nodejs_compat`; ideal menjamin *smoke test* juri & *live demo* Final instan (<100 ms respons *health check*). | - Batas waktu CPU **10 ms/permintaan** pada tier gratis (waktu tunggu I/O jaringan ke Gemini/ORS tidak dihitung, hanya komputasi CPU sinkron) [39].<br>- Perlu penyesuaian: `@hono/node-server` tidak dipakai di Workers, dan *state in-memory* di Worker tidak bertahan lama antar *isolate* (butuh **Cloudflare KV / Upstash Redis gratis** untuk menyimpan `Plan` & `AuditEntry`). | Dipilih jika tim memprioritaskan 0 *cold start* pada endpoint Hono *edge-native*, siap memindahkan penyimpanan *state* ke KV/Redis eksternal, serta menjaga komputasi CPU sinkron <= 10 ms/permintaan. |
| **Render Free Web Service** | - Mendukung `Dockerfile` & Node.js standar (`@hono/node-server`) tanpa perubahan kode; kuota **750 jam/bulan** gratis tanpa kartu kredit [40]. | - **Tidur otomatis setelah 15 menit tidak aktif**, dengan **waktu bangun (*cold start*) ~1 menit** [40]—menghabiskan setengah jendela pemulihan 2 menit saat Final dan menyebabkannya terasa *hang* bagi juri saat *smoke test* jika belum dipanaskan!<br>- Memori in-memory terhapus setiap *spin-down*. | **Berisiko sedang-tinggi** kecuali dikombinasikan dengan cron *health-check ping* tiap 10 menit (catatan: 750 jam = 31 hari penuh untuk 1 layanan, jadi 1 layanan tidak akan habis kuota jam dalam 1 bulan, namun *state* tetap hilang bila server *restart*). |
| **Railway Free / Google Cloud Run** | - **Cloud Run:** 2 juta req/bln gratis, mendukung kontainer penuh [41].<br>- **Railway:** *Deploy* cepat dari GitHub dengan dukungan Docker/Node [42]. | - **Cloud Run wajib kartu kredit / Cloud Billing** dan memiliki *cold start* saat *scale-to-zero* [41].<br>- **Railway:** Setelah masa uji coba 30 hari ($5) berakhir, layanan berhenti sampai akun beralih ke paket berkelanjutan **`$0/bulan` Free Plan** (tanpa kartu kredit), dan paket Free ini **menidurkan (*sleep*) layanan setelah 5–10 menit tanpa trafik keluar** sehingga mengancam *state in-memory* & *cold start* [42]. | Railway tidak cocok tanpa mitigasi *sleep* & migrasi akun pasca-trial 30 hari (11 Des–30 Jan = 50 hari); Cloud Run layak hanya jika tim siap mengikat kartu kredit. |

---

## 5. Rencana Eksekusi 26 Hari, Pembagian 4 Peran & Kesiapan Final (R4)

### 5.1 Gerbang Keputusan Teknis P0 (11–12 Desember 2026 — Wajib Sebelum Koding P1)
Sebelum Sabiyo dan Gilank menulis kode fitur di `mobile/` dan `server/`, seluruh 4 anggota wajib menyepakati berita acara P0 berikut:
1. **Kunci Pilihan Arsitektur (A–D + Hosting):** Mengunci pilihan final untuk Keputusan A (Map SDK), Keputusan B (Routing/Traffic/POI + Hosting), Keputusan C (Desain HITL C1/C2/C3), dan Keputusan D (QR Preview D1/D2/D3).
2. **Verifikasi Pendaftaran Reguler & Dokumen:** Cek visual manual seluruh isi `C:\Users\HYPE AMD\Downloads\foto twibbon`, konfirmasi pembayaran Reguler Rp79.000 di Dashboard Peserta (jauh sebelum batas 4 Jan 2027), dan kirim pesan konfirmasi `[link cover proposal]` ke CP Cetta (kontak di guidebook hal. 27).
3. **Kunci Koridor Demo Sintetis (Non-PII):** Menetapkan 1 koridor perjalanan urban yang dikenal tim (mis. area koridor kampus/stasiun ke pusat kota/area publik—**dilarang keras** menggunakan koordinat rumah pribadi anggota) beserta 3 skenario uji deterministik dan daftar POI terverifikasi di OSM.
4. **Kunci Kepemilikan API Key & Akun Layanan:** Sabiyo/Gilank membuat API key Gemini (perhatikan syarat privasi *free tier* agar nol PII dikirim ke prompt!) serta API key penyedia rute (ORS `api.heigit.org` dan/atau TomTom) dan mengecek kuota aktual di dasbor masing-masing.

### 5.2 Jadwal Kerja 26 Hari (11 Des 2026 – 6 Jan 2027) s.d. Awarding (30 Jan 2027)
Jadwal berikut dirancang **option-neutral** dengan **cabang tugas kondisional** pada fase P1–P3 mengikuti opsi yang dipilih tim di P0:

| Fase & Tanggal | Fokus Utama & Gate Kelulusan | Tugas Inti & Cabang Kondisional Berdasarkan Pilihan Keputusan A–D |
|---|---|---|
| **P0: Fondasi & Pendaftaran**<br>*(11–13 Des 2026)* | - Kunci Keputusan A–D di P0.<br>- Daftar Reguler di Dashboard.<br>- Repositori publik GitHub + struktur `README.md` 9 bagian awal.<br>- *Spike* teknis 24 jam.<br>**Gate:** Keputusan terkunci, API key teruji, repo publik aktif. | - **Cabang A:** Jika memilih **A2/A3**, Sabiyo wajib mengetes *build* APK Dev Build/CNG (`expo prebuild` + MapLibre/Google Maps) pada 12 Des agar risiko Gradle/SDK 58 ketahuan dini. Jika memilih **A1**, uji rendering Leaflet + CARTO/OpenFreeMap di WebView Expo Go.<br>- **Cabang B:** Jika memilih **B3**, verifikasi kuota & format respons TomTom Developer account.<br>- **Hosting:** Uji deploy `GET /api/health` pada penyedia hosting terpilih. |
| **P1: Walking Skeleton E2E**<br>*(14–17 Des 2026)* | - Backend menyala dengan 1 rute + 1 tool + 1 HITL gate.<br>- Aplikasi Android menampilkan peta + form tujuan + 1 rencana usulan.<br>**Gate:** APK pertama terpasang di HP Android nyata & 1 alur E2E berjalan. | - **Cabang A:** **A1** (Leaflet WebView bridge + polyline + marker); **A2** (MapLibre `MapView` + `ShapeSource`/`LineLayer` + OpenFreeMap style); **A3** (Google Maps `MapView` + `Polyline` + SHA-1 restriction).<br>- **Cabang B:** **B1** (adaptor `ors.ts` `api.heigit.org` + `mock.ts`); **B2** (container OSRM regional); **B3** (adaptor `tomtom.ts` + fallback `ors.ts`).<br>- **Hosting:** Jika Workers, pasang KV/Upstash store; jika Render/Cloud Run, pasang cron/health check. |
| **P2: Inti Agen, Guard & Simulasi**<br>*(18–25 Des 2026)* | - 6 tool agen lengkap + loop penalaran Gemini maks 8 iterasi.<br>- Guard deterministik (`validatePlan`: Destination Lock `<=200m`, Detour Budget, Registry-Only, Audit Log).<br>- Navigasi + Mode Simulasi GPS.<br>**Gate:** 3 skenario demo lulus 5× berturut-turut via Vitest & HP fisik. | - **Cabang C (HITL):**<br>  • Jika **C1**: Implementasi kartu ringkasan `awaiting_approval` (Setujui/Ubah/Tolak) + daftar audit log.<br>  • Jika **C2**: Tambahkan deteksi *off-route* pada simulasi GPS yang memicu *banner* proposal reroute baru ke tujuan terkunci tanpa menimpa rute aktif sebelum disetujui.<br>  • Jika **C3**: Tambahkan kontrol centang kandidat/slider budget ber-*debounce* dengan pratinjau hitung ulang `evaluate_detour`. |
| **P3: UI Polish, Ketahanan & Uji Multi-Perangkat**<br>*(26–31 Des 2026)* | - Integrasi pose maskot Albird SVG (berpikir, gate, ditolak, tiba, error) + adaptive icon.<br>- *Cache* koridor demo + fallback Haversine + UI ketidakpastian jam buka.<br>- Uji pada ≥2 perangkat Android berbeda + koneksi lambat.<br>**Gate:** Zero crash, kontras WCAG AA lolos, akun & data sintetis 100% bersih. | - **Cabang A:** **A1** (pastikan atribut OSM/CARTO tampil rapi & gestur *bottom sheet* tidak bentrok); **A2/A3** (validasi ukuran APK rilis & rendering di GPU perangkat kelas menengah).<br>- **Cabang B:** Uji paksa skenario API gagal/limit 429 untuk memastikan *cache* + Haversine fallback tetap berjalan mulus tanpa *blank screen*.<br>- **Cabang D:** Siapkan draf aset/konten halaman preview QR tanpa login (microsite vs release). |
| **P4: Feature Freeze & Produksi Berkas**<br>*(1–4 Jan 2027)* | - **FEATURE FREEZE: 1 Jan 2027 pukul 23.59 WIB** (nol fitur baru sesudah tanggal ini).<br>- Produksi Release APK v1.0, Video 1-take (90 dtk–3 mnt), Poster 4:5 + QR, Proposal 10 hal (+1 hal Bib + 5 hal Lampiran), README 9 bagian, Surat Orisinalitas.<br>**Gate:** Semua berkas lolos audit kepatuhan & penamaan. | - **Cabang D (QR Preview):**<br>  • Jika **D1**: Publish GitHub Pages microsite (embedded video YouTube Unlisted + tombol unduh APK GitHub Release + diagram arsitektur) & uji scan QR dari 2 HP berbeda.<br>  • Jika **D2**: Deploy ke Cloudflare Pages & verifikasi nol login.<br>  • Jika **D3**: Pastikan link langsung GitHub Release & YouTube Unlisted bebas pembatasan. |
| **P5: Submit & Buffer**<br>*(5–6 Jan 2027)* | - **5 Jan:** Unggah seluruh berkas di Dashboard Peserta dari akun ketua; seluruh anggota cek tautan dari akun/perangkat *incognito* (tanpa login).<br>- **6 Jan:** Hari penyangga murni untuk perbaikan darurat apabila ada tautan gagal buka sebelum 23.59 WIB. | Pembekuan versi resmi per 6 Jan 23.59 WIB. Mulai 7 Jan berlaku **aturan batas pemeliharaan pasca-deadline** (hal. 20: hanya restart, redeploy commit sama, perpanjang hosting/kuota, tambah akun demo, atau rekam video cadangan). |
| **Penilaian Preliminary & Persiapan Final**<br>*(7–19 Jan 2027)* | - **7–10 Jan:** Monitoring uptime backend 24/7 selama *smoke test* juri.<br>- **11 Jan:** Pengumuman finalis + konfirmasi hadir s.d. **23.59 WIB**; **Mulai Voting Juara Favorit (11–19 Jan)**.<br>- **12 Jan:** Technical Meeting Finalis (Zoom).<br>- **16 Jan (23.59 WIB):** Submit Pitch Deck Final.<br>- **17 Jan:** **Presentasi Final Live (10 mnt + 10 mnt Q&A)**.<br>- **20 Jan:** Pengumuman Pemenang. | Pastikan selama 7–30 Jan backend tidak pernah *sleep*, kuota Gemini/ORS/TomTom selalu terpantau, dan microsite QR aktif tanpa gangguan hingga penutupan voting **19 Jan 23.59 WIB** dan Awarding **30 Jan 2027**. |
| **Awarding Offline**<br>*(30 Jan 2027)* | - **Minimal 1 perwakilan wajib hadir luring** (atau hadiah hangus, hal. 5, 27); siapkan demo siap pakai. | Bawa perangkat Android berisi APK versi beku + rekaman video cadangan lokal sebagai antisipasi sinyal lokasi acara. |

### 5.3 Matriks Tanggung Jawab 4 Anggota Tim
| Anggota | Peran | Tanggung Jawab Kode / Teknis | Tanggung Jawab Dokumen, Media & Kompetisi |
|---|---|---|---|
| **Gilank** | Team Leader & Backend/Agent Engineer | Arsitektur backend Hono, 6 tool agen, integrasi Gemini function calling, logika guard deterministik (`validatePlan`, `Destination Lock`, `Detour Budget`), cache & fallback, tes Vitest. | Koordinasi harian & P0 gate, penanggung jawab utama **Proposal Teknis (10 hal + Bib + Lampiran)**, **`README.md` 9 bagian**, **Surat Orisinalitas + deklarasi AI**, dan unggah Dashboard Peserta. |
| **Sabiyo** | Mobile & Infra Engineer | Setup Expo SDK 58 (`mobile/`), integrasi Map SDK (Keputusan A), form rencana, layar Approval Gate, navigasi & mode simulasi GPS, pipeline build APK (GitHub Actions / EAS), deploy backend & monitoring uptime 24/7 s.d. 30 Jan. | Mendampingi audit dependensi & lisensi pustaka untuk README/Proposal/Pitch Deck, serta menyiapkan *smoke test* perangkat ganda & video cadangan versi beku. |
| **Abdhi** | UI/UX & Brand Designer | Pembuatan SVG vektor maskot Albird (4–5 pose fungsional), pemisahan Android Adaptive Icon (foreground/background/monochrome), sistem token warna ramah kontras WCAG AA, penyempurnaan tata letak layar & *empty/error states*. | Pembuatan **Poster 4:5 (≥1080×1350 px) + QR Code**, desain halaman preview QR (jika D1/D2), penyuntingan **Video 1-Take** (tanpa memotong galat) & visual **Pitch Deck Final**, serta aset kampanye IG Voting. |
| **Javier** | Presenter, Riset & QA | Penulisan skenario uji deterministik, pengujian regresi manual pada 2 HP Android (termasuk kasus gagal guard & koneksi lambat), verifikasi keselarasan data sintetis non-PII. | Riset data lapangan/statistik terverifikasi, penyusunan Bab Masalah & Dampak Proposal, naskah **Video Demo 1-Take**, penyusunan alur **Pitch Deck 10 menit**, dan **Lead Presenter + Q&A** saat Final. |

### 5.4 Protokol Wajib *Weekly Code-Ownership Walkthrough* (Untuk Bobot Q&A 25% Final)
Guidebook (hal. 22) mewajibkan **seluruh anggota yang presentasi menguasai kode sumber, arsitektur, dan logika agen AI**, sedangkan mentor harus keluar dari *breakout room* saat sesi Q&A berlangsung. Agar Abdhi dan Javier tidak gagap menghadapi pertanyaan juri teknis:
- **Jadwal Tetap:** Setiap hari **Minggu malam (13 Des, 20 Des, 27 Des 2026, dan 3 Jan 2027, ditambah simulasi intensif 13–15 Jan 2027)** selama 60 menit.
- **Format Sesi:** Gilank dan Sabiyo mempresentasikan *diff* dan alur eksekusi nyata di `server/src/` dan `mobile/src/` (khususnya `geo.ts`, `guard.ts`, `loop.ts`, dan layar `Approval Gate`), lalu **Javier dan Abdhi wajib menjelaskan balik** tanpa membaca catatan: (1) bagaimana `Destination Lock <= 200 m` divalidasi di kode, (2) mengapa angka LLM tidak dipercaya pada `Detour Budget`, (3) apa yang terjadi jika Gemini memanggil ID tempat fiktif, dan (4) bagaimana aplikasi menangani galat provider/offline.

### 5.5 Checklist Kualitas Pengumpulan & Simulasi Kegagalan Final
1. **Audit Proposal & Lampiran:** Cek hitungan halaman isi `<= 10 hal`, margin `4/3/3/3 cm`, spasi `1,5`, ukuran `<= 10 MB`, 6 bab urut, sampul tanpa abstrak memakai templat resmi, daftar pustaka IEEE `<= 1 hal`, lampiran `<= 5 hal` berisi **3–6 *screenshot*** dengan keterangan 1 baris & potongan kode `<= 10 baris` **Courier New 10 pt** tanpa narasi isi utama.
2. **Audit Data Sintetis & Privasi Lokasi (Lintas Berkas):** Pastikan *screenshot*, video 1-take, repo GitHub, data seed demo, dan Pitch Deck **bebas 100% dari PII nyata**, nomor HP anggota, atau koordinat rumah pribadi anggota.
3. **Audit Atribusi & Lisensi Lengkap:** Cantumkan lisensi seluruh dependensi npm (`hono`, `zod`, `expo`, `react-native`, SDK peta terpilih), data peta (`© OpenStreetMap contributors`, ORS/TomTom/CARTO/OpenFreeMap), cuaca (`Open-Meteo`, CC BY 4.0), model AI (Gemini), serta catatan orisinalitas aset maskot/ikon Albird di `README.md`, Proposal, dan Pitch Deck.
4. **Protokol Rekam Video 1-Take (1–3 Jan):** Gunakan skrip tetap pada koridor sintetis teruji; rekam layar ponsel + panel *audit log* dari awal hingga akhir tanpa *cut*; cek durasi berada aman di **2 menit 15 detik – 2 menit 45 detik** (aman dari batas bawah 90 dtk dan batas atas 3 mnt); verifikasi resolusi `>= 720p` dan pengaturan `Unlisted` / `Anyone with the link`.
5. **Drill Pemulihan Kegagalan Final 2 Menit (13–16 Jan):**
   - Latihan skenario gangguan: (a) jaringan laptop/HP terputus saat demo -> langsung aktifkan tethering cadangan + mode `MOCK_PROVIDERS=1` jika API eksternal macet; (b) jika backend *hang* atau melebihi **90 detik** dari jendela pemulihan **2 menit** (ingat timer 10 menit tetap berjalan!), presenter tanpa ragu langsung mengklik **video demo cadangan lokal** yang sudah dibuka di tab/pemutar siap putar sehingga sisa waktu presentasi tidak habis sia-sia.

---

## 6. Strategi Growth Dua Fase (R5)

### 6.1 Fase 1 — Kampanye Voting Juara Favorit (11–19 Januari 2027)
Berdasarkan `software-development.pdf` hal. 8, poster 5 finalis akan dipublikasikan di akun Instagram resmi **`@gdgoc.ipb`** pada **11 Januari 2027** hingga penutupan **19 Januari 2027 pukul 23.59 WIB**.

- **Kejujuran Metrik (Pemisahan Benchmark Publik vs Target Operasional Tim):** Riset kami tidak menemukan tolok ukur industri publik yang seragam untuk rasio konversi kontes voting Instagram maupun klik stiker tautan organik. Benchmark acuan terdekat menunjukkan rata-rata *engagement rate* pengikut Instagram berada di kisaran **0,45%–0,48%** (carousel ~0,50%–0,55%, Reels ~0,52%; engagement berbasis *reach* ~3,20%) menurut Socialinsider [44], sementara median klik tautan bio akun kecil hanya ~8/bulan (Databox) [45] dan algoritma IG 2025–2026 memprioritaskan *Views* serta *DM Sends (Shares)* (Sprout Social) [46]. Karena itu, angka target di bawah ini ditetapkan secara eksplisit sebagai **Target Operasional Internal Tim**, bukan klaim garansi industri:

| Kanal Eksekusi Konkret (11–19 Jan) | Aksi & Aset Kampanye | Target Operasional Terukur Tim | Penanggung Jawab |
|---|---|---|---|
| **1. IG `@gdgoc.ipb` + IG Collab / Reels Anggota** | Publikasi poster 4:5 resmi + 2 konten *Reels* singkat (<30 dtk) bertema *"Anti-Telat Berkat AI yang Dikunci Kode"* dengan CTA **Share/Send via DM** ke teman komuter dan ajakan vote di pos `@gdgoc.ipb`. | **1.500+ total tayangan/jangkau** dari jaringan lintas anggota; **>= 150 *DM shares/saves***; **>= 300 interaksi/vote** terakumulasi s.d. 19 Jan. | Abdhi + Javier |
| **2. Jaringan Kampus, Kelas & Komunitas Tech/GDGoC** | Distribusi pesan terstruktur (WA/Discord himpunan, kelas, komunitas kampus) berisi tautan langsung pos voting `@gdgoc.ipb` + instruksi 1-klik yang jujur (tanpa spam bot/akun palsu). | **>= 250 partisipan terverifikasi** dari lingkaran terdekat kampus dan komunitas teknologi dalam 48 jam pertama (11–13 Jan). | Gilank + Seluruh Tim |
| **3. Tautan QR Preview Tanpa Login (Keputusan D)** | Pengunjung yang memindai QR poster masuk ke halaman showcase (APK + Video 1-take + penjelasan 10 detik) dengan pelacakan klik (*privacy-safe* hit counter atau parameter UTM pada halaman GitHub Pages/Cloudflare). | **>= 100 kunjungan unik halaman preview QR**; **>= 25 unduhan APK / tayangan video penuh** selama periode 11–19 Jan. | Sabiyo + Abdhi |

- **Kontingensi Mekanisme Voting 11 Januari 2027:** Karena aturan pasti penghitungan suara (apakah *likes*, komentar, polling *Story*, atau formulir Google) baru diumumkan bersamaan dengan unggahan poster pada 11 Jan (hal. 8), seluruh materi kampanye dibuat modular sebelum 10 Jan dan baru ditempeli CTA spesifik (*"Like pos ini"* vs *"Isi form vote di bio"*) pada siang hari 11 Jan setelah pengumuman resmi terbit.

### 6.2 Fase 2 — Adopsi, Keberlanjutan & Dampak Pasca-Kompetisi (Pasca-30 Januari 2027)

1. **Kanal Distribusi & Akuisisi Pengguna Nyata:**
   - **Jalur Uji Tertutup Google Play Store (Wajib Kebijakan Akun Pribadi Baru):** Mengacu kebijakan Google Play Console terbaru, akun pengembang pribadi yang dibuat setelah November 2023 wajib menyelesaikan **Closed Testing dengan minimal 12 tester tergabung terus-menerus selama 14 hari berturut-turut** sebelum dapat mengajukan akses Produksi [47]. Tim dapat merekrut 15–20 komuter mahasiswa/pekerja dari jaringan kampus (termasuk komunitas GDGoC [48]) sebagai kohort penguji awal pada Februari 2027.
   - **Jalur Cepat Open-Source Android (IzzyOnDroid + GitHub Releases):** Sambil menjalani antrean Play Store (atau F-Droid resmi yang memakan waktu berbulan-bulan karena kompilasi dari sumber penuh [49]), tim dapat merilis APK bertanda tangan pengembang di **GitHub Releases** dan mendaftar ke repositori **IzzyOnDroid** (yang menerima rilis APK FLOSS dengan *turnaround* pembaruan ~24 jam [50]). **Dua syarat wajib IzzyOnDroid yang harus diperhatikan:** (a) **batas lunak ukuran berkas APK ~30 MB** (sedangkan APK RN/Expo universal lazimnya ~25–40 MB, sehingga wajib mengaktifkan *ABI splitting* per arsitektur `arm64-v8a`/`armeabi-v7a` atau pemangkasan aset), dan (b) **kebijakan ketat 100% FLOSS tanpa SDK proprietary** (tidak kompatibel bila tim memilih Opsi A3 Google Maps SDK).
   - **Kemitraan Pengayaan Data Lokal (OSM Indonesia / HOT):** Untuk mengatasi celah kelengkapan POI & `opening_hours` UMKM Indonesia, tim dapat menginisiasi *mapathon* mikro bersama komunitas **OpenStreetMap Indonesia / Perkumpulan OSM** dan **HOT** [51], [52] untuk melabeli UMKM warung/apotek/bengkel di koridor komuter percontohan langsung ke OSM—sehingga data memberi manfaat balik ke ekosistem publik terbuka, bukan terkunci di aplikasi tertutup.

2. **Target Operasional Internal Tim — Keberhasilan Produk & Dampak (90 Hari Pasca-Awarding):**
   *(Catatan transparansi: seluruh angka target WAU dan rasio persetujuan di bawah ini merupakan **target operasional internal tim**, bukan tolok ukur industri yang teraudit).*
   - **Adopsi & Aktivasi:** Memenuhi syarat resmi Google Play **12+ tester selama 14 hari berturut-turut** di Closed Testing [47]; target operasional tim mencapai **>= 100 pengguna aktif mingguan (WAU)** pada akhir Bulan ke-3 pasca-rilis publik.
   - **Kualitas Kolaborasi Manusia-AI:** Target operasional tim menjaga rasio persetujuan rencana pada *Approval Gate* (**Approval Rate `>= 70%`** dari total sesi `awaiting_approval` yang berhasil mencapai titik navigasi) dan rata-rata keterlambatan aktual tetap berada `<= budget` yang dipilih pengguna.
   - **Dampak Ekonomi Digital UMKM:** Jumlah klik/kunjungan navigasi menuju kategori POI non-rantai/UMKM lokal di sepanjang koridor komuter serta jumlah pembaruan data POI UMKM terverifikasi di OSM.

3. **Model Keberlanjutan Teknis & Finansial (Agar Tidak Mati Saat Kuota Gratis Habis):**
   - **Model 1 — *Bring Your Own Key (BYOK)* / Paket Komunitas Terbuka (Fase Awal):** Pengguna lanjutan atau pengadopsi *open-source* dapat memasukkan API key Gemini/routing pribadi atau memakai *tier* gratis dasar dengan batas kuota harian per pengguna.
   - **Model 2 — Freemium Komuter:** Fitur inti *Destination Lock* + 1–2 singgahan harian gratis untuk pengguna umum; paket langganan mikro bulanan membiayai panggilan API trafik *real-time* (TomTom/Mapbox) dan LLM tanpa iklan yang mengganggu saat berkendara.
   - **Model 3 — Kemitraan B2B2C Koridor / UMKM Terverifikasi:** UMKM lokal atau pengelola kawasan kampus/transit dapat memverifikasi jam buka, status antrean, atau promo jam sepi (*off-peak corridor offer*) secara resmi agar muncul akurat di usulan agen tanpa mengorbankan aturan *Detour Budget* pengguna (agen tetap menolak tempat yang membuat pengguna telat, berapapun insentif merchant).

### 6.3 Matriks Risiko & Mitigasi Growth (Fase 1 & Fase 2)
| Fase | Risiko Spesifik | Dampak | Strategi Mitigasi Konkret |
|---|---|---|---|
| **Fase 1 (Voting)** | Mekanisme voting 11 Jan berbeda dari perkiraan (mis. pakai form khusus atau batasan 1 akun/vote). | Kampanye awal salah sasaran CTA. | Siapkan templat aset Story/Reels modular; kunci CTA final baru setelah `@gdgoc.ipb` mengunggah poster resmi 11 Jan. |
| **Fase 1 (Voting)** | Tautan QR poster lambat/terkena batas bandwidth atau salah mengarah ke URL berlogin. | Suara pemilih potensial gugur; penalti rubrik QR. | Gunakan GitHub Pages / Cloudflare Pages tanpa login (nol Firebase Spark untuk APK); uji scan dari jaringan seluler non-WiFi sebelum cetak poster. |
| **Fase 1 (Voting)** | Upaya *spam* atau ajakan tidak etis melanggar aturan tata tertib lomba. | Pengurangan poin Sedang (-15) hingga diskualifikasi (hal. 24). | Fokus murni pada konten organik informatif (*value demo* & jejaring nyata kampus/komunitas), nol *bot* atau *vote buying*. |
| **Fase 2 (Adopsi)** | Gagal memenuhi syarat 12 tester 14 hari berturut-turut di Google Play Console. | Aplikasi tertahan dari Play Store Production. | Rekrut cadangan 18–20 tester (bukan pas 12) dari mahasiswa/GDGoC agar jika ada yang *opt-out* sebelum hari ke-14 syarat tetap terpenuhi; paralelkan rilis via GitHub Releases & IzzyOnDroid. |
| **Fase 2 (Adopsi)** | Kuota API gratis (ORS 2.000/hari, Gemini RPD) habis begitu pengguna publik melonjak. | Aplikasi lumpuh (*error 429*) bagi pengguna baru. | Terapkan *caching* rute koridor populer berbasis geohash, *rate limiting* per pengguna, mode BYOK, dan rencana migrasi bertahap ke model monetisasi freemium. |
| **Fase 2 (Adopsi)** | Data `opening_hours` & POI UMKM OSM yang tidak lengkap menurunkan kepercayaan pengguna di luar kota besar. | Pengguna kecewa datang ke toko yang ternyata tutup. | Pertahankan label UI jujur *"jam buka belum terverifikasi"*, tambahkan tombol umpan balik status toko di aplikasi, dan kolaborasi pemetaan dengan komunitas OSM Indonesia. |

---

## 7. Daftar Referensi Terverifikasi (Format IEEE)

Seluruh tautan dan angka di bawah ini diverifikasi langsung melalui dokumen resmi proyek dan penelusuran sumber primer pada tanggal akses **11 Desember 2026**:

[1] Google, Temasek, dan Bain & Company, *"e-Conomy SEA 2026: Building the Intelligent Economy (Indonesia Report),"* Google, Okt. 2026. [Daring]. Tersedia: https://services.google.com/fh/files/misc/indonesia_e_conomy_sea_2026_report.pdf [Diakses: 11 Des. 2026].

[2] Bain & Company, *"e-Conomy SEA 2026 Press Release,"* Bain & Company, Okt. 2026. [Daring]. Tersedia: https://www.bain.com/about/media-center/press-releases/sea/e-conomy-sea-2026/ [Diakses: 11 Des. 2026].

[3] Katadata Databoks, *"Indonesia, the Largest Online Transportation Market in Southeast Asia in 2026,"* Katadata, 2026. [Daring]. Tersedia: https://databoks.katadata.co.id/en/transportation-logistics/statistics/6af6a97b23b05/indonesia-the-largest-online-transportation-market-in-southeast-asia-in-2026 [Diakses: 11 Des. 2026].

[4] GoodStats / APJII, *"Penetrasi Internet Indonesia Naik Capai 81% dengan 235 Juta Pengguna pada 2026,"* GoodStats, 2026. [Daring]. Tersedia: https://data.goodstats.id/statistic/penetrasi-internet-indonesia-naik-capai-81-dengan-235-juta-pengguna-pada-2026-OMHOq [Diakses: 11 Des. 2026].

[5] StatCounter Global Stats, *"Mobile Operating System Market Share Indonesia (Nov 2025 – Nov 2026),"* StatCounter, 2026. [Daring]. Tersedia: https://gs.statcounter.com/os-market-share/mobile/indonesia [Diakses: 11 Des. 2026].

[6] Badan Pusat Statistik (BPS), *"Statistik Komuter Jabodetabek Hasil Survei Komuter Jabodetabek 2023,"* BPS RI, 28 Mar. 2024. [Daring]. Tersedia: https://www.bps.go.id/en/publication/2024/03/28/33b6bef825944e576e7ea3ba [Diakses: 11 Des. 2026].

[7] Badan Pusat Statistik (BPS), *"Perkembangan Jumlah Kendaraan Bermotor Menurut Jenis (Unit),"* BPS RI, 2025. [Daring]. Tersedia: https://www.bps.go.id/indicator/17/57/1/perkembangan-jumlah-kendaraan-bermotor-menurutjenis.html [Diakses: 11 Des. 2026].

[8] Asosiasi Industri Sepeda Motor Indonesia (AISI) & ANTARA News, *"AISI Ungkap Pasar Sepeda Motor 2025 dan Prediksi Tahun 2026,"* AISI / ANTARA, 2026. [Daring]. Tersedia: https://www.aisi.or.id/aisi-ungkap-pasar-sepeda-motor-2025-dan-prediksi-tahun-2026/ dan https://www.antaranews.com/berita/5867843/aisi-optimistis-penjualan-motor-capai-67-juta-unit-sepanjang-2026 [Diakses: 11 Des. 2026].

[9] N. McGuckin, J. Zmud, dan Y. Nakamoto, *"Trip Chaining Trends in the US—Understanding Travel Behavior for Policy Making"* / *"Trips, Chains, and Tours—Using an Operational Definition,"* Federal Highway Administration (FHWA) / National Household Travel Survey (NHTS), U.S. DOT, 2005. [Daring]. Tersedia: https://nhts.ornl.gov/media/2001/download/TripChaining.pdf [Diakses: 11 Des. 2026].

[10] U.S. Department of Energy (Vehicle Technologies Office) / Bureau of Transportation Statistics (BTS), *"Fact of the Week #1230: More than Half of all Daily Trips Were Less than Three Miles in 2021,"* U.S. DOE, 21 Mar. 2022. [Daring]. Tersedia: https://www.energy.gov/eere/vehicles/fact-week [Diakses: 11 Des. 2026].

[11] Kementerian PANRB / Kemenkominfo RI, *"Kominfo Targetkan 30 Juta UMKM Adopsi Teknologi Digital,"* KemenPANRB, 2024. [Daring]. Tersedia: https://menpan.go.id/posts/kominfo-targetkan-30-juta-umkm-adopsi-teknologi-digital-pada-2024 [Diakses: 11 Des. 2026].

[12] Google Indonesia Blog, *"Ask Maps Kini Hadir di Indonesia"* dan *"Gemini in Google Maps Navigation Updates,"* Google, 2024–Agt. 2026. [Daring]. Tersedia: https://blog.google/intl/id-id/products/explore-get-answers/ask-maps-kini-hadir-di-indonesia/ dan https://blog.google/products-and-platforms/products/maps/gemini-google-maps-navigation-updates/ [Diakses: 11 Des. 2026].

[13] Google / Waze Support, *"Plan a drive with a stop (Android),"* Waze Help Center. [Daring]. Tersedia: https://support.google.com/waze/answer/6262564?hl=en&co=GENIE.Platform=Android [Diakses: 11 Des. 2026].

[14] Grab, *"GrabMaps at Geo Connect Asia 2025: Mapping a Safer Tomorrow for Businesses and Governments,"* GrabMaps, 2025. [Daring]. Tersedia: https://grabmaps.grab.com/customer-stories/grabmaps-at-geo-connect-asia-2025-mapping-a-safer-tomorrow-for-businesses-and-governments [Diakses: 11 Des. 2026].

[15] Google Maps Platform, *"Gojek: Helping drivers reach their pickup points 20% more quickly,"* Google Cloud. [Daring]. Tersedia: https://mapsplatform.google.com/resources/blog/gojek-helping-drivers-reach-their-pickup-points-20-more-quickly-google-maps-platform/ [Diakses: 11 Des. 2026].

[16] Organic Maps, *"Fast, detailed, offline maps for travelers, tourists, drivers, hikers and cyclists,"* Organic Maps. [Daring]. Tersedia: https://organicmaps.app/ [Diakses: 11 Des. 2026].

[17] OsmAnd, *"Offline Mobile Maps & Navigation,"* OsmAnd. [Daring]. Tersedia: https://osmand.net/ [Diakses: 11 Des. 2026].

[18] B. Herfort dkk., *"A spatio-temporal analysis investigating completeness and inequalities of global urban building data in OpenStreetMap,"* *Nature Communications*, vol. 14, 2023. [Daring]. Tersedia: https://www.nature.com/articles/s41467-023-39698-6 [Diakses: 11 Des. 2026].

[19] OpenFreeMap, *"Free and open-source map hosting with custom styles,"* OpenFreeMap. [Daring]. Tersedia: https://openfreemap.org/ [Diakses: 11 Des. 2026].

[20] CARTO, *"CARTO Pricing & Basemaps Terms,"* CARTO. [Daring]. Tersedia: https://carto.com/ [Diakses: 11 Des. 2026].

[21] MapTiler, *"MapTiler Cloud Pricing,"* MapTiler. [Daring]. Tersedia: https://www.maptiler.com/cloud/pricing/ [Diakses: 11 Des. 2026].

[22] GitHub Docs, *"About billing for GitHub Actions,"* GitHub. [Daring]. Tersedia: https://docs.github.com/en/billing/concepts/product-billing/github-actions [Diakses: 11 Des. 2026].

[23] Expo, *"Expo Application Services (EAS) Pricing,"* Expo. [Daring]. Tersedia: https://expo.dev/pricing [Diakses: 11 Des. 2026].

[24] Expo Documentation, *"MapView (`react-native-maps`) & Expo SDK Changelog,"* Expo, Okt. 2026. [Daring]. Tersedia: https://docs.expo.dev/versions/latest/sdk/map-view/ dan https://expo.dev/changelog [Diakses: 11 Des. 2026].

[25] Google Maps Platform, *"Billing and Pricing Changes (Effective March 1, 2025),"* Google for Developers. [Daring]. Tersedia: https://developers.google.com/maps/billing-and-pricing/pricing [Diakses: 11 Des. 2026].

[26] HeiGIT / OpenRouteService, *"API Restrictions, Quotas & Endpoint Policy (`api.heigit.org`),"* OpenRouteService. [Daring]. Tersedia: https://openrouteservice.org/restrictions/ [Diakses: 11 Des. 2026].

[27] OpenStreetMap Wiki, *"Overpass API — Public Server Usage & Rate Limits,"* OSM Foundation. [Daring]. Tersedia: https://wiki.openstreetmap.org/wiki/Overpass_API [Diakses: 11 Des. 2026].

[28] Open-Meteo, *"Terms of Use (Free Non-Commercial API & CC BY 4.0),"* Open-Meteo. [Daring]. Tersedia: https://open-meteo.com/en/terms [Diakses: 11 Des. 2026].

[29] Project OSRM, *"Open Source Routing Machine & Public Demo Server Policy,"* OSRM. [Daring]. Tersedia: https://project-osrm.org/ [Diakses: 11 Des. 2026].

[30] OpenStreetMap Wiki, *"OSRM Hardware & Memory Requirements,"* OSM Foundation. [Daring]. Tersedia: https://wiki.openstreetmap.org/wiki/OSRM [Diakses: 11 Des. 2026].

[31] Valhalla, *"Valhalla Open Source Routing Engine Documentation,"* GitHub. [Daring]. Tersedia: https://valhalla.github.io/valhalla/ [Diakses: 11 Des. 2026].

[32] TomTom for Developers, *"TomTom Maps APIs Pricing (Freemium 20,000 Routing/Month),"* TomTom. [Daring]. Tersedia: https://developer.tomtom.com/pricing [Diakses: 11 Des. 2026].

[33] Mapbox, *"Mapbox Pricing,"* Mapbox. [Daring]. Tersedia: https://www.mapbox.com/pricing [Diakses: 11 Des. 2026].

[34] HERE Technologies, *"HERE Location Platform Pricing (Base Plan),"* HERE. [Daring]. Tersedia: https://www.here.com/get-started/pricing [Diakses: 11 Des. 2026].

[35] GitHub Docs, *"GitHub Pages Limits,"* GitHub. [Daring]. Tersedia: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits [Diakses: 11 Des. 2026].

[36] Cloudflare Docs, *"Cloudflare Pages Limits,"* Cloudflare. [Daring]. Tersedia: https://developers.cloudflare.com/pages/platform/limits/ [Diakses: 11 Des. 2026].

[37] Google Firebase, *"Firebase Pricing (Spark Plan Limits),"* Google. [Daring]. Tersedia: https://firebase.google.com/pricing [Diakses: 11 Des. 2026].

[38] Vercel Docs, *"Vercel Hobby Plan Limits & Deployment Protection,"* Vercel. [Daring]. Tersedia: https://vercel.com/docs/limits [Diakses: 11 Des. 2026].

[39] Cloudflare Docs, *"Cloudflare Workers Platform Limits,"* Cloudflare. [Daring]. Tersedia: https://developers.cloudflare.com/workers/platform/limits/ [Diakses: 11 Des. 2026].

[40] Render Docs, *"Free Cloud Services (Spin-down & Monthly Hours),"* Render. [Daring]. Tersedia: https://render.com/docs/free [Diakses: 11 Des. 2026].

[41] Google Cloud, *"Cloud Run Pricing,"* Google Cloud. [Daring]. Tersedia: https://cloud.google.com/run/pricing [Diakses: 11 Des. 2026].

[42] Railway Docs, *"Pricing Plans & Trial Limits,"* Railway. [Daring]. Tersedia: https://docs.railway.com/reference/pricing/plans [Diakses: 11 Des. 2026].

[43] Google AI for Developers, *"Gemini API Rate Limits, Function Calling, and Terms of Service,"* Google. [Daring]. Tersedia: https://ai.google.dev/gemini-api/docs/rate-limits, https://ai.google.dev/gemini-api/docs/function-calling, dan https://ai.google.dev/gemini-api/terms [Diakses: 11 Des. 2026].

[44] Socialinsider, *"Instagram Benchmarks Study,"* Socialinsider, 2025–2026. [Daring]. Tersedia: https://www.socialinsider.io/social-media-benchmarks/instagram [Diakses: 11 Des. 2026].

[45] Databox, *"Instagram Marketing Benchmarks,"* Databox. [Daring]. Tersedia: https://databox.com/benchmarks/instagram-benchmarks [Diakses: 11 Des. 2026].

[46] Sprout Social, *"How the Instagram Algorithm Works,"* Sprout Social, 2025–2026. [Daring]. Tersedia: https://sproutsocial.com/insights/instagram-algorithm/ [Diakses: 11 Des. 2026].

[47] Google Play Console Help, *"App testing requirements for new personal developer accounts (12 testers for 14 consecutive days),"* Google Support. [Daring]. Tersedia: https://support.google.com/googleplay/android-developer/answer/14151465?hl=en [Diakses: 11 Des. 2026].

[48] GDG on Campus IPB University, *"Tech League 2026 — Guidebook Software Development Competition (`software-development.pdf`, 27 halaman),"* GDGoC IPB University, 2026. [Daring]. Tersedia: https://www.gdgocipb.com/ [Diakses: 11 Des. 2026].

[49] F-Droid, *"Inclusion Policy,"* F-Droid. [Daring]. Tersedia: https://f-droid.org/en/docs/Inclusion_Policy/ [Diakses: 11 Des. 2026].

[50] IzzyOnDroid, *"App Inclusion Policy,"* IzzyOnDroid. [Daring]. Tersedia: https://izzyondroid.org/docs/general/AppInclusionPolicy/ [Diakses: 11 Des. 2026].

[51] Perkumpulan OpenStreetMap Indonesia, *"OpenStreetMap Indonesia Portal,"* OSM Indonesia. [Daring]. Tersedia: https://openstreetmap.or.id/ [Diakses: 11 Des. 2026].

[52] Humanitarian OpenStreetMap Team (HOT), *"Open Mapping Community,"* HOTOSM. [Daring]. Tersedia: https://www.hotosm.org/ [Diakses: 11 Des. 2026].

---

## 8. Register Batasan Jujur & Ketidakpastian

Sebagai bagian dari integritas rekayasa (*evidence-first*) dan komponen kesimpulan/keterbatasan yang dituntut pada Proposal Teknis (hal. 14) serta Pitch Deck, berikut daftar transparan batasan teknis dan hal eksternal yang masih belum terverifikasi:

1. **Koreksi Asumsi Kuota & Profil ORS di `docs/PLAN.md`:** Angka lama "8.000+ req/hari" tidak benar; kuota gratis aktual di `api.heigit.org` adalah **2.000/hari** (Directions) dan **500/hari** (POIs/Matrix). Selain itu, ORS tidak menyediakan profil khusus `motorcycle`, sehingga navigasi sepeda motor memakai profil `driving-car` dan tidak memodelkan jalur sempit khusus motor atau pemotongan kemacetan. Hal ini wajib diakui eksplisit kepada juri.
2. **Ketimpangan Data `opening_hours` & Kelengkapan POI OSM Global:** Meskipun cakupan routing bersifat global, ketersediaan tag `opening_hours` di OpenStreetMap—terutama di Indonesia dan wilayah Global South—sangat tidak merata [18]. Aplikasi dilarang mengarang jam buka; bila kosong, antarmuka wajib menampilkan label *"jam buka belum terverifikasi"* dan peringatan di kartu Approval Gate.
3. **Ketiadaan Data Trafik *Real-Time* pada Opsi Gratis Non-Komersial Murni (Opsi B1):** Jika tim memilih Opsi B1, estimasi waktu tempuh bersifat statis berbasis kecepatan jalan dan tidak menangkap kemacetan mendadak. Bila menginginkan trafik nyata tanpa kartu kredit, tim harus memilih Opsi B3 (TomTom Freemium 20.000/bln) dengan konsekuensi batas 2.500 matrix/bln dan syarat atribusi.
4. **Batasan Privasi & Kuota Gemini Free Tier:** Pada tingkat gratis Google AI Studio, satu pertanyaan pengguna yang memicu 4–6 langkah *function calling* mengonsumsi **beberapa permintaan diskret** dari kuota harian (RPD), dan Google menyatakan data prompt/keluaran tingkat gratis dapat ditinjau serta digunakan untuk melatih model [43]. Oleh karena itu, **nol data pribadi/PII atau kunci rahasia** boleh masuk ke dalam prompt Gemini.
5. **Penyimpanan Rencana In-Memory vs Stateless Hosting:** `docs/SPEC.md` mengasumsikan *plan store in-memory* di Node.js. Bila backend di-*deploy* ke Render (yang tidur setelah 15 menit) atau Cloudflare Workers (yang *stateless*), rencana berjalan bisa hilang saat *restart/cold start* kecuali dipasangkan ke penyimpanan KV/Redis/DB ringan.
6. **Estimasi Lama Singgah (*Dwell Time*) Kategorikal:** Nilai lama singgah per kategori (mis. SPBU 5 mnt, kafe 15 mnt, apotek 6 mnt) adalah asumsi heuristik yang dilabeli sebagai perkiraan sistem, bukan data antrean nyata di lokasi.
7. **Kesenjangan Benchmark Statistik & Variabel Eksternal yang Belum Terverifikasi Tim:**
   - **Persentase *Trip Chaining* Nasional Indonesia:** Tidak tersedia angka persentase survei longitudinal *trip chaining* resmi dari BPS yang setara dengan data FHWA/NHTS AS; angka NHTS dikutip sebagai referensi perilaku komuter urban disertai catatan keterbatasan konteks wilayah.
   - **Tidak Ada Benchmark Konversi Voting IG maupun Adopsi Fase 2 yang Teraudit:** Seluruh target kuantitatif pada Fase 1 (suara/klik QR pada Bagian 6.1) dan Fase 2 (`>= 100 WAU` akhir Bulan ke-3, `Approval Rate >= 70%` pada Bagian 6.2) adalah **target operasional internal tim** sebagai acuan evaluasi, bukan klaim jaminan hasil atau benchmark industri teraudit.
   - **Tiga Item Administratif Menunggu Verifikasi Langsung Tim di P0:** (a) URL resmi `[link cover proposal]` pada hal. 15 & 27 `software-development.pdf` (wajib ditanyakan ke CP Cetta Ananta Maulana (kontak di guidebook hal. 27)), (b) aturan teknis penghitungan Voting Juara Favorit yang baru diumumkan panitia pada **11 Januari 2027**, dan (c) kelengkapan visual serta kejelasan gambar pada folder lokal `C:\Users\HYPE AMD\Downloads\foto twibbon` sebelum diunggah untuk pendaftaran Reguler.
