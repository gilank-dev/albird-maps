# Changelog Albird Maps

Semua perubahan proyek dicatat di sini, terbaru di atas. Setiap entri menyebut apa yang berubah, di file mana, dan alasannya. Aturan pencatatan ada di [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) bagian 0.

Repo: https://github.com/gilank-dev/albird-maps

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

### Belum dikerjakan (lihat IMPLEMENTATION_PLAN bagian 6)
- Task 5b sampai 18. Task 6 butuh API key Gemini resmi, Task 7 butuh key ORS, Task 8 butuh detail VPS.
