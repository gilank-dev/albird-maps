# Changelog Albird Maps

Semua perubahan proyek dicatat di sini, terbaru di atas. Setiap entri menyebut apa yang berubah, di file mana, dan alasannya. Aturan pencatatan ada di [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) bagian 0.

Repo: https://github.com/gilank-dev/albird-maps

## 2026-12-11 (Perencanaan ulang v2)

### Alasan
Gilank menilai app v1 fiturnya minim, tampilannya kurang menarik, dan tidak mirip skema awal (sketsa `scratch.png` dan Google Stitch project `3015955218925319842`). Syarat dari Gilank: semua gratis, berfungsi baik, login Google wajib, dan patuh aturan serta kriteria lomba.

### Checkpoint sebelum perencanaan ulang
- Commit `63ad23d`: hasil kerja Antigravity (server Task 5b, 6, 7 dan app v1 Task 9 sampai 15 sebagian) di-commit apa adanya sebagai titik awal. Server 100 tes lulus, mobile 24 tes lulus, typecheck keduanya bersih. Tidak ada secret di commit.

### Pencocokan dengan ekspor Stitch
- Antigravity mengekspor 11 layar Stitch `3015955218925319842` ke `design/stitch/` (belum di-commit, masih dikerjakan Antigravity). Struktur layarnya cocok dengan rencana v2.
- Tabel keputusan ditambahkan di `IMPLEMENTATION_PLAN.md` bagian 1: rating berlabel "Google Maps" diganti rating komunitas (data Google Places berbayar dan lisensinya tidak mengizinkan), klaim "Booking terkirim via n8n" dihapus (tidak ada integrasi nyata), harga dan total belanja hanya bila ada datanya, batas tetap dalam menit, moda Transit tidak dipakai, peta offline dan bahasa EN jadi P2. Diadopsi: sub-tab UMKM Lokal di Social (P0), lencana, gaya jelajah, prioritas berteduh, "Utamakan usaha lokal" (P1), pengingat 100 m (P1), tombol Ulangi di Jurnal (P0).
- `DESIGN_BRIEF.md`: rujukan Stitch diperbarui, larangan label Google Maps/booking/total belanja, layar S0 UMKM Lokal.

### Dokumen
- **`docs/IMPLEMENTATION_PLAN.md` revisi 3 (ditulis ulang):**
  - Alasan perencanaan ulang dan sumber skema awal (bagian 1).
  - Cara memenuhi 4 syarat mutlak Gilank (bagian 2).
  - Peta fitur dari sketsa dengan prioritas P0/P1/P2 dan keputusan per fitur (bagian 3), termasuk fitur yang diubah demi aturan lomba: tidak membaca kontak/kalender/semua file, izin diminta saat dibutuhkan, telemetri default mati.
  - Struktur app 4 tab `Maps | Social | Jurnal | Akun` (bagian 4).
  - Arsitektur dan tech stack yang semuanya gratis (bagian 5): Google Sign-In Credential Manager, MapLibre bergaya Google Maps (Google Maps SDK ditolak karena wajib billing), SQLite + media di VPS, Dokploy, n8n, GitHub Actions untuk APK.
  - Desain login Google wajib yang tetap aman untuk juri (bagian 6): OAuth "In production", SHA-1, akun demo Google, cadangan kode demo juri.
  - Guardrail berlapis sesuai konsep sketsa (bagian 7) dan guard baru `PLACE_REPORTED_CLOSED`.
  - Model data SQLite (bagian 8), matriks kepatuhan lomba (bagian 9), peta rubrik (bagian 10).
  - Task fase 2: Task 20 sampai 38 (bagian 11), naskah video 2:40 (bagian 12), jadwal (bagian 13), risiko (bagian 14), kebutuhan dari tim (bagian 15), log keputusan (bagian 16).
- **`docs/DESIGN_BRIEF.md` (baru):** brief desain v2 untuk Antigravity: rujukan wajib (Stitch `3015955218925319842`, sketsa, maskot, audit anti-slop), karakter visual, aturan wajib, daftar 46 layar (onboarding, Maps, Social, Jurnal, Akun), state wajib, dan keluaran yang diminta.
- **`docs/PRD.md` versi 2.0:** ringkasan produk diperluas (4 tab dan cara fitur pendukung memperkuat inti agen), sasaran tambahan 6 sampai 8, non-goals ditulis ulang (sosial terbatas, login hanya Google, tanpa akses kontak, tanpa layanan berbayar), FR-08 sampai FR-15 baru (onboarding dan login Google, Maps harian, Tanya Albird + guardrail, ulasan dan laporan kondisi, Social, Jurnal, Akun dan privasi, moderasi admin), struktur layar v2, dan dependensi baru.
- **`docs/SPEC.md`:** bagian 10 baru berisi kontrak API v2 yang direncanakan (auth Google, akun, tempat, chat, komunitas, jurnal, social, admin), tipe baru, kode guard `PLACE_REPORTED_CLOSED`, tool ke-7 `get_place_signals`, dan env var baru. Penanda task lama `(5b)`, `(6)`, `(7)` di bagian 1 sampai 9 dihapus karena sudah dikodekan. "Di luar scope" diselaraskan.
- **`README.md`:** tautan ke `DESIGN_BRIEF.md` dan status v2.

## 2026-12-11 (Lanjutan)

### Desain v2 & Kepatuhan Lomba (Task 20, Antigravity)
- **Ekspor rujukan Stitch `3015955218925319842`:** 11 file HTML ReRoute diekspor ke `design/stitch/` beserta indeks `design/stitch/README.md`.
- **`DESIGN.md` v2 (`DESIGN.md`):** Ditulis ulang sesuai `docs/DESIGN_BRIEF.md` dengan palet terang `#F5EFE6`/`#2C221E` (`13.56:1`), 5 varian cahaya ambient (`Pagi`, `Siang`, `Sore`, `Hujan`, `Malam`), mode gelap navigasi (`#181512` + banner `#2F5241`), 4 tab navigasi bawah (`Maps | Social | Jurnal | Akun`), aturan fokus ring, dan tabel alasan R-31. Seluruh pasangan warna diuji dengan `antislop-contrast`.
- **20 Layar Stitch v2 (`projects/1390515724049042375`):** Dibuat mencakup Onboarding & Google Sign-In blur (`O1`-`O7`), Maps Harian, Detail Tempat, Tanya Albird, Guardrail, Persetujuan HITL & 0-singgahan, Navigasi Gelap & Simulasi GPS, Keluar Jalur HITL, Tiba + Notifikasi Layar Kunci, Social & QR Teman, Jurnal & Statistik, Akun, Ambient, Privasi/Hapus Akun, Lisensi AI, dan Admin Moderasi; 11 sampel PNG diunduh & diinspeksi di `design/v2/`.
- **Aset Vektor SVG (`design/assets/`):** Dibuat 5 pose maskot Albird (`mascot-idle.svg`, `mascot-searching.svg`, `mascot-alert.svg`, `mascot-happy.svg`, `mascot-confused.svg`), `albird-pin.svg`, dan `tab-icons.svg`.
- **Dokumen (`docs/IMPLEMENTATION_PLAN.md`):** Task 20 ditandai selesai dan menunggu review Gilank sebelum memulai Task 21+.

### Server Hardening, LLM & Provider Terbuka Nyata (Task 5b, 6, 7; 99/99 tes lulus)
- **Task 5b (`src/domain/types.ts`, `src/domain/guard.ts`, `src/tools/`, `src/store/plans.ts`, `src/app.ts`):**
  - Menambahkan `RouteSource` (`"ors" | "osrm" | "fallback" | "mock"`), validasi `ROUTE_SOURCE_MISMATCH`, saran `suggestedBudgetMin` kelipatan 5 menit di `OVER_BUDGET`, serta peringatan otomatis untuk rute `fallback`.
  - Validasi UUID v4 `X-Device-Id`, ekstraksi IP berbasis `TRUSTED_PROXY_HOPS` (`getConnInfo` fallback), serta pembatasan 1 rencana aktif & rate limit terpisah per perangkat dan per IP.
  - Aturan reroute lengkap: hanya singgahan yang belum dikunjungi, pencarian baru ditolak (`reroute_locked`), sisa budget dihitung server (`deadlineS - elapsedS - baseDurationS`), rencana asal menjadi `superseded` saat reroute disetujui, plus `?since=<n>` & `auditTotal`.
  - Snapshot JSON atomik di `DATA_DIR` (`plans-snapshot.json`) dengan recovery saat start (rencana `planning` yang terputus ditandai `failed`).
- **Task 6 (`src/agent/llm.ts`, `src/agent/openai-llm.ts`, `src/agent/heuristic.ts`, `src/agent/prompt.ts`):**
  - Implementasi `OpenAiCompatibleLlm` untuk Gemini resmi / cadangan 9router dengan round-trip `extra_content` (thought signature), sanitasi `$schema`, serta lock endpoint setelah panggilan pertama sukses.
  - Upgrade `HeuristicLlm` dev agar memahami budget makan < 30 mnt (`fast_food`), nama tempat spesifik (`geocode_place`), `revisionNote`, dan `reroute`.
- **Task 7 (`src/providers/cache.ts`, `fallback.ts`, `weather.ts`, `overpass.ts`, `ors.ts`, `open-dev.ts`, `index.ts`):**
  - Adaptor OpenRouteService, Overpass API (dengan mirror fallback `maps.mail.ru` + `overpass.kumi.systems`), Open-Meteo, plus mode dev data terbuka (`DEV_OPEN_PROVIDERS=1`) memakai OSRM + Photon/Nominatim agar HP dapat menguji jalan nyata, POI OSM nyata, dan cuaca nyata tanpa key berbayar.

### Mobile Navigasi Penuh, Reroute HITL Gate, Layar Tiba & Polish (Task 13a, 13b, 14, 15; 24/24 tes lulus)
- **Task 13a (`mobile/src/nav/geo.ts`, `mobile/src/nav/engine.ts`):** Engine navigasi murni (interpolasi polilin, pembagian jalur selesai/sisa, pelacak instruksi belok `getCurrentStep`, auto-tandai singgahan <= 50 m, tiba <= 50 m, dan detektor keluar jalur Temuan 11: abaikan akurasi > 50 m, picu 3x > 60 m, pulih < 40 m).
- **Task 13b & 14 (`mobile/src/app/navigate/[planId].tsx`):** Banner manuver Charcoal Plum, peta aktif WebView (`setUserPosition` rotasi SVG chevron + status singgahan hijau), Simulasi GPS `1x / 5x / 15x`, sakelar GPS Asli/Simulasi, tombol uji `Simulasikan Keluar Jalur`, dan gerbang HITL reroute non-destruktif beserta fallback 404 jujur.
- **Task 15 & Polish (`mobile/src/app/arrived/[planId].tsx`, `mobile/src/components/Icons.tsx`, `app.json`, `index.tsx`, `planning/[planId].tsx`, `approval/[planId].tsx`):** Layar Tiba dengan status ketepatan budget dan ringkasan 3 baris, pustaka ikon vektor SVG, konfigurasi `expo-splash-screen` (`20/20 expo-doctor`), dan zero lint errors/warnings.

## 2026-12-11

### Proses kerja
- **Aturan baru:** setiap perubahan dicatat di dokumen `.md` yang relevan dan di changelog ini, di-commit ke GitHub dengan pesan yang jelas, dan diringkas ke catatan Obsidian proyek. Dicatat di `IMPLEMENTATION_PLAN.md` bagian 0.
- **Changelog dibuat:** file ini (`docs/CHANGELOG.md`), berisi riwayat lengkap sejak awal implementasi.
- **Steering lokal Kiro:** aturan yang sama disimpan di `.kiro/steering/change-recording.md` supaya setiap sesi agen di mesin Gilank mengikutinya. Folder `.kiro/` masuk `.gitignore` karena berisi path lokal (lokasi vault Obsidian).

### Repo dan administrasi (Task 0)
- **Repo publik dibuat:** https://github.com/gilank-dev/albird-maps, branch `main`. Commit memakai `gilankdev@gmail.com` dan tertaut ke akun `gilank-dev`.
- **Satu repo untuk semua:** `mobile/.git` bawaan templat Expo (satu commit, tanpa remote) dihapus supaya `mobile/` terbaca di repo publik, tidak menjadi submodule kosong.
- **Lisensi:** `LICENSE` MIT atas nama tim di root. `mobile/LICENSE` bawaan templat dihapus; kredit templat Expo (MIT, 650 Industries) dipindah ke `README.md`.
- **README awal:** ringkasan produk, struktur repo, cara menjalankan server mode mock. README 9 bagian lengkap tetap di Task 17.
- **`.gitattributes`:** semua file teks memakai akhiran baris LF, supaya skrip shell dan Docker berjalan di VPS Linux.
- **`.gitignore` root:** `node_modules/`, `dist/`, `.env*` (kecuali `.env.example`), `server/data/`, `scratch.png`, dan `software-development.pdf` (dokumen panitia, bukan kode proyek).
- **Privasi:** nomor HP contact person panitia dihapus dari `MASTER_PLAN.md` dan diganti rujukan "kontak di guidebook hal. 27", karena repo publik tidak boleh memuat data pribadi.

### Dokumen
- **`IMPLEMENTATION_PLAN.md` dibuat** (revisi 1), lalu direvisi (revisi 2) setelah audit rencana dan kode:
  - Aturan sumber kebenaran: keputusan di dokumen ini, kontrak di SPEC, kebutuhan di PRD.
  - Tabel 16 temuan audit dengan solusi dan nomor task.
  - Keputusan LLM diganti: Gemini resmi lewat endpoint OpenAI-compatible sebagai utama, 9router sebagai cadangan opsional.
  - Keputusan baru: snapshot JSON untuk rencana, `X-Device-Id`, berbagi tipe lewat skrip sync, satu repo.
  - Task baru: Task 0 (repo), Task 5b (hardening server), Task 13a (logika navigasi murni untuk Gilank).
  - Jadwal disusun ulang supaya beban Sabiyo berkurang. Daftar kebutuhan dari tim dan log keputusan ditambahkan.
- **`SPEC.md` ditulis ulang** sebagai satu-satunya sumber kontrak:
  - Header `X-Device-Id`, `TRUSTED_PROXY_HOPS`.
  - Aturan dan rumus reroute (singgahan tersisa, sisa budget terhadap batas tiba awal), status `superseded`.
  - `?since=` dan `auditTotal` untuk polling.
  - Tabel kode guard (termasuk `ROUTE_SOURCE_MISMATCH` dan `suggestedBudgetMin`) dan tabel error HTTP.
  - Endpoint yang sudah ada di kode tetapi belum tercatat: `/cancel`, `revisionNote`, `rerouteFromPlanId`, field `llm` di health.
  - Daftar env var, mode live wajib punya key, aturan privasi koordinat.
  - Bagian yang belum dikodekan ditandai **(5b)**, **(6)**, atau **(7)**.
  - Lebih awal hari ini: field `legDurationsS` ditambahkan ke tipe `RouteSummary` agar sama dengan kode.
- **`PRD.md`:**
  - Pertanyaan terbuka bagian 12 ditutup: default budget 20 mnt gabungan, persetujuan tingkat rencana, waktu tempuh statis.
  - FR-02: chip budget `10 / 15 / 20 / 30 / 45` dengan label "Sudah termasuk waktu mampir".
  - FR-06: reroute memakai singgahan tersisa dan sisa budget; aturan akurasi GPS dan histeresis keluar jalur.
  - FR-07: rute dasar dan usulan selalu dari sumber yang sama.
  - Bagian 11: dependensi diperbarui (TomTom dan Pelias dihapus; peta MapLibre/OpenFreeMap dan VPS + n8n ditambah).
  - Risiko baru: juri menguji bersamaan, server restart. Mitigasi risiko budget makan diperjelas.
- **`PLAN.md`:** diberi tanda arsip dan daftar isi yang sudah tidak berlaku.
- **`MASTER_PLAN.md`:** diberi catatan status (bagian yang tetap berlaku dan yang sudah diputuskan).

### Server (Task 1 sampai 5, 86 tes lulus, mode mock)
- **Task 1, fondasi:** ESM, TypeScript strict (`noUncheckedIndexedAccess`), Vitest, `createApp(deps)`, `GET /api/health`, `src/config.ts` dengan validasi env zod, `.env.example`. Perbaikan di `geo.ts`: akses array aman dan `samplePolyline` menolak `max < 2` (sebelumnya membagi nol).
- **Task 2, guard deterministik:** `src/domain/guard.ts` (`validatePlan`) dan `src/domain/dwell.ts`. Menghitung ulang rute lewat provider, mengurutkan singgahan sepanjang rute dasar, memeriksa 6 kode kegagalan, memberi peringatan jam buka kosong.
- **Task 3, provider mock:** `src/providers/types.ts` (interface rute, geocode, tempat, cuaca) dan `src/providers/mock.ts` (data sintetis deterministik, nama fiktif). Endpoint `GET /api/geocode` dengan validasi query.
- **Task 4, agen:** `src/tools/registry.ts` (6 tool, skema zod sekaligus menjadi JSON Schema untuk LLM), `src/tools/session.ts` (konteks sesi yang dibekukan), `src/agent/loop.ts` (maks 8 iterasi, audit log di setiap langkah), `src/agent/prompt.ts`, `src/agent/scripted.ts` (LLM skrip untuk tes). 9 skenario tes termasuk OVER_BUDGET lalu diperbaiki, ID karangan, percobaan mengganti tujuan, dan batas iterasi.
- **Task 5, API rencana:** `POST /api/plans`, `GET /api/plans/:id`, `/approve`, `/reject`, `/cancel`, timeout 60 detik, reroute dasar, rate limit, batas 1 rencana berjalan, batas body 16 KB. `src/store/plans.ts`, `src/store/rate-limit.ts`, dan `src/agent/heuristic.ts` (perencana kata kunci khusus pengembangan, ditandai `llm: "heuristic"` di health).

### Desain
- **`DESIGN.md` ditambahkan** (dibuat Gilank lewat Google Antigravity CLI, bukan oleh agen kode): design system "Warm Tactile Cartography" untuk Albird Maps. Isi: tema visual, palet warna dan peran, tipografi, gaya komponen, tata letak, gerak, dan daftar pantangan (misalnya teks putih di atas `#FF4F4A` dilarang, tombol utama memakai `#C92A25`). Menjadi acuan visual untuk Task 10, 11, 12, dan 15. Desain masih bisa berubah karena Antigravity masih bekerja; perubahan berikutnya dicatat di sini.
- **Pembagian kerja:** Antigravity memegang desain (`DESIGN.md`, aset visual), agen kode memegang implementasi di `server/` dan `mobile/`. Kalau implementasi bertabrakan dengan `DESIGN.md` (misalnya kontras atau ukuran sentuh), yang diubah adalah `DESIGN.md`, lewat Gilank.

### Mobile (Task 9, 9 tes lulus)
- **Konfigurasi Expo SDK 58 & Expo Router:** `mobile/package.json` (`main: "expo-router/entry"`, skrip `typecheck`, `lint`, `test`, `sync-types`, `bundle-maplibre`), `mobile/app.json` (`Albird Maps`, slug `albird-maps`, `android.package: "id.albird.maps"`, plugin `expo-router` & `expo-font`), `mobile/tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, alias `@/*`), `mobile/.env.example`, `mobile/eslint.config.js`, dan `mobile/vitest.config.ts`.
- **Sinkronisasi tipe & bundle MapLibre lokal:** `mobile/scripts/sync-types.mjs` menyalin `server/src/domain/types.ts` ke `mobile/src/api/types.ts` (diverifikasi oleh `mobile/tests/types-sync.test.ts`); `mobile/scripts/bundle-maplibre.mjs` membundel `maplibre-gl@4.7.1` JS & CSS secara lokal ke `mobile/src/map/maplibre-bundle.ts` tanpa CDN.
- **Tema & aset PNG asli Albird (`DESIGN.md` & `assets/mascot/`):** `mobile/src/theme/tokens.ts` (token palet WCAG AA, `Plus Jakarta Sans` + `JetBrains Mono`, radius, target sentuh 48 dp), ekstraksi aset PNG dari `assets/mascot/mascot-reference.jpg` & `app-icon-reference.jpg` ke `mobile/assets/` (`icon.png`, `splash-icon.png`, `android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`, `albird-mascot.png`, `albird-pin.png`, `favicon.png`), `mobile/src/components/AlbirdPinIcon.tsx`, dan `mobile/src/components/AlbirdMascot.tsx`.
- **Identitas perangkat & klien API:** `mobile/src/api/device-id.ts` (`X-Device-Id` UUID v4 persisten via `AsyncStorage`) dan `mobile/src/api/client.ts` (klien bertipe untuk `/api/health`, `/api/geocode`, `/api/plans`, `/approve`, `/reject`, `/cancel` dengan pesan error Bahasa Indonesia).
- **Peta `<AlbirdMap>` & layar Task 9:** `mobile/src/map/types.ts`, `mobile/src/map/html.ts` (OpenFreeMap Liberty, handler `setRoutes`/`setPins`/`setUserPosition` via `window.__albirdReceive`), `mobile/src/map/AlbirdMap.tsx` (atribusi `© OpenStreetMap · OpenFreeMap` selalu terlihat + fallback muat ulang peta), serta `mobile/src/app/_layout.tsx` dan `mobile/src/app/index.tsx` (peta + banner status server langsung).

### Mobile (Task 10 sampai 12, 18 tes lulus)
- **Logika murni & state sesi (`mobile/src/plan/`):** `form.ts` (validasi form, toggle chip niat, batas `revisionNote` 300 karakter), `audit.ts` (pemetaan 6 kind + 6 tool `SPEC.md`, `mergeAuditEntries` mendukung polling `?since=` dan daftar penuh), `format.ts` (format durasi/jarak, `computeBudgetMeter`, `extractSuggestedBudgetMin` untuk guard `OVER_BUDGET`), serta `session-store.ts`.
- **Task 10 (`src/app/index.tsx`):** Layar Rencana "Mau ke mana?" lengkap dengan GPS `expo-location` dan mode "Pilih di peta", pencarian tujuan debounce 400 ms menjadi chip gembok **Tujuan Terkunci**, 3 moda perjalanan, chip budget `10..45` berlabel "Sudah termasuk waktu mampir", chip niat + teks bebas, lampiran catatan revisi, serta CTA "Susun Rute Singgah".
- **Task 11 (`src/app/planning/[planId].tsx`):** Layar Agen Bekerja dengan polling `700 ms`, timer berjalan, live Audit Log (ikon lolos dan baris merah penolakan guard `OVER_BUDGET`), peringatan > 30 detik + "Batalkan Pencarian", serta error state Bahasa Indonesia ("Coba Lagi" / "Ubah Rencana").
- **Task 12 (`src/app/approval/[planId].tsx` & handoff `src/app/navigate/[planId].tsx`):** Peta perbandingan Rute Dasar (abu-abu putus-putus) vs Rute Usulan (merah solid + pin bernomor), **Meteran Budget** bersegmen, kartu singgahan (status `openingHours` verbatim atau "Jam buka belum terverifikasi"), modal jejak audit, state 0 singgahan dengan saran `suggestedBudgetMin` atau lanjut rute dasar, modal **Tolak & Revisi** dengan 4 chip cepat, serta tombol **"Setujui & Mulai Navigasi"** menuju layar awal navigasi.

### Belum dikerjakan (lihat IMPLEMENTATION_PLAN bagian 6)
- Task 5b sampai 8, serta Task 13a sampai 18. Task 6 butuh API key Gemini resmi, Task 7 butuh key ORS, Task 8 butuh detail VPS.
