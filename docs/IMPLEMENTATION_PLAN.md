# Rencana Implementasi Albird Maps v1.0

Dokumen terkait: [PRD.md](./PRD.md) (kebutuhan produk), [SPEC.md](./SPEC.md) (kontrak API dan tipe), [CHANGELOG.md](./CHANGELOG.md) (riwayat perubahan).
Arsip: [PLAN.md](./PLAN.md) dan bagian opsi di [MASTER_PLAN.md](./MASTER_PLAN.md) sudah digantikan dokumen ini. Matriks kepatuhan guidebook (MASTER_PLAN bagian 1) dan daftar referensinya (bagian 7) tetap berlaku sebagai rujukan.

- Disusun 11 Des 2026, revisi 2 (11 Des 2026) setelah audit rencana dan kode.
- Deadline submit 6 Jan 2027 23.59 WIB, target kirim 5 Jan. Feature freeze 1 Jan.

## 0. Aturan sumber kebenaran
| Hal | Satu-satunya tempat |
|---|---|
| Keputusan teknis, task, jadwal | Dokumen ini |
| Kontrak API, tipe, kode error | `SPEC.md` (tipe kode: `server/src/domain/types.ts`) |
| Visual: warna, tipografi, komponen, gerak | `DESIGN.md` (dibuat lewat Google Antigravity; layar di Task 10 sampai 15 mengikutinya) |
| Kebutuhan produk, user story, metrik | `PRD.md` |
| Aturan lomba | `software-development.pdf`, diringkas di MASTER_PLAN bagian 1 |

Kalau dua dokumen bertentangan, urutan di atas yang menang. Setiap perubahan keputusan dicatat di bagian 9 (Log keputusan).

### Aturan pencatatan perubahan
Setiap perubahan, sekecil apa pun, wajib melewati empat langkah ini sebelum dianggap selesai:
1. **Dokumen relevan diperbarui.** Keputusan dan status task di dokumen ini, kontrak di `SPEC.md`, kebutuhan di `PRD.md`, cara pakai di `README.md`.
2. **`docs/CHANGELOG.md` diisi.** Entri di bawah tanggal hari itu: apa yang berubah, di file mana, dan alasannya.
3. **Commit dan push ke GitHub** dengan pesan format `tipe(area): ringkasan` (contoh: `feat(server): reroute uses remaining budget`, `docs: close PRD open questions`). Tipe: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`. Tes dan typecheck harus lulus sebelum commit kode.
4. **Catatan Obsidian proyek diperbarui** (`04 - Projects Knowledge Base/Tech League 2026 - ReRoute.md`, berisi status dan ringkasan perubahan) dan satu baris ditambahkan ke `07 - Timeline & Project History/Changelog & Activity History.md`. Langkah ini dilakukan di mesin Gilank karena vault-nya lokal.

## 1. Masalah yang diselesaikan
Albird Maps membantu komuter menyisipkan 0 sampai 3 singgahan di perjalanan A ke B tanpa melewati batas telat yang ia tentukan. Agen AI menyusun usulan, guard di kode memeriksanya, dan rute baru hanya aktif setelah pengguna setuju.

Kondisi per 11 Des: server Task 1 sampai 5 selesai (86 tes lulus, mode mock), dan mobile Task 9 sampai 12 selesai (kerangka Expo Router + `<AlbirdMap>`, Layar Rencana, Agen Bekerja, dan Persetujuan HITL + Tolak & Revisi; 18 tes lulus, `tsc` & `expo lint` hijau).

Catatan jujur: rencana ini tidak menjamin juara. Rencana ini mengejar nilai di tiap baris rubrik (Agen + HITL 25%, Fungsionalitas 20%, Masalah 20%, Arsitektur 15%, UI/UX + Poster 10%, Dampak 10%) dan menutup semua celah gugur.

## 2. Keputusan teknis (final)
| Topik | Keputusan | Alasan |
|---|---|---|
| Repo | **Satu repo publik di root** (`server/`, `mobile/`, `docs/`, `site/`). `mobile/.git` bawaan templat dihapus (menunggu izin tim, Task 0). | Lomba menilai satu repo publik. Repo bersarang membuat `mobile/` tidak terbaca di GitHub. |
| Peta | MapLibre GL JS di dalam `react-native-webview`, style OpenFreeMap. JS MapLibre dibundel lokal sebagai string modul (bukan CDN). | Peta vektor mulus, tetap jalan di Expo Go, tanpa build native. |
| HITL | C1 + C2: gerbang persetujuan sebelum berangkat, dan gerbang reroute saat keluar jalur. Tombol "Setujui & Mulai Navigasi" dan "Tolak & Revisi" (chip catatan cepat + teks). | C2 diminta FR-06 dan jadi momen terkuat live demo. C3 terlalu berat untuk waktu yang ada. |
| Rute, POI, cuaca | OpenRouteService (`api.heigit.org`) untuk rute dan geocode, Overpass untuk POI koridor, Open-Meteo untuk cuaca. Cache, timeout, dan fallback garis lurus yang selalu diberi label. | Gratis, tanpa kartu kredit, cocok dengan tipe yang ada. |
| LLM | **Satu klien `OpenAiCompatibleLlm`.** Utama: endpoint OpenAI-compatible resmi Gemini (`https://generativelanguage.googleapis.com/v1beta/openai/`) dengan API key resmi. Cadangan opsional: 9router tim, lewat env `LLM_FALLBACK_*`, dipakai hanya setelah lolos spike. Klien wajib mengembalikan `extra_content` (thought signature) apa adanya. | Satu kode untuk dua endpoint. Endpoint resmi bisa direproduksi juri dari README dan jelas status lisensinya. 9router menerjemahkan format dan bisa menghilangkan thought signature. |
| Perencana kata kunci (`HeuristicLlm`) | Hanya boleh aktif bila `MOCK_PROVIDERS=1` dan `LLM_API_KEY` kosong. Mode live menolak start tanpa key. Health dan audit log selalu menyebut LLM yang dipakai. | Supaya app bisa dibangun sebelum key ada, tanpa risiko juri melihat perencana palsu yang diklaim AI. |
| Hosting | VPS tim, Docker Compose, di belakang reverse proxy HTTPS yang sudah ada (atau Caddy bila belum ada). Subdomain dikunci sebelum APK pertama dibuild dan tidak pernah diganti. | Tanpa sleep/cold start. URL backend tertanam permanen di APK. |
| Penyimpanan rencana | In-memory + snapshot JSON atomik di volume Docker (`DATA_DIR`). Saat start, rencana yang masih `planning` ditandai `failed`. | Redeploy atau restart tidak menghapus rencana yang sudah disetujui, jadi reroute tetap jalan saat smoke test juri. Tanpa database tambahan. |
| Identitas klien | Header `X-Device-Id` (UUID acak dibuat app sekali, disimpan lokal) untuk batas 1 rencana berjalan. Rate limit per IP dengan `TRUSTED_PROXY_HOPS`. | Beberapa juri di jaringan atau proxy yang sama tidak saling memblokir. |
| Monitoring | n8n tim: cron 5 menit memanggil `GET /api/health`, alert bila gagal 2x berturut-turut. n8n tidak dipakai di jalur agen. | Memakai infrastruktur yang sudah ada. |
| Update app | Polling `GET /api/plans/:id` tiap 700 ms selama `planning`, dengan `?since=<n>` agar hanya audit baru yang dikirim. | Sederhana dan tahan jaringan jelek. |
| Build APK | EAS Build profil `preview` (`buildType: apk`), diunggah ke GitHub Release. Dev harian pakai Expo Go. | Sesuai `mobile/AGENTS.md`. Kuota 15 build Android per bulan cukup. |
| Halaman QR | GitHub Pages dari folder `site/`: unduh APK, video, cara kerja guard, link repo. | Gratis, tanpa login, aktif melewati 30 Jan. |
| Berbagi tipe | `server/src/domain/types.ts` adalah sumber. Skrip `npm run sync-types` menyalin ke `mobile/src/api/types.ts`, dan satu tes gagal bila isinya berbeda. | Mencegah kontrak app dan server bergeser diam-diam. |

### Catatan keamanan dan privasi
- Server hanya diekspos lewat reverse proxy HTTPS. Port container hanya terikat ke `127.0.0.1` atau network proxy.
- Panel n8n dan 9router tidak diekspos lewat domain demo. Bila harus publik, wajib auth.
- Secret hanya di `.env` VPS. Tidak di repo, tidak di log, tidak di APK.
- Koordinat pengguna tidak pernah dikirim ke LLM. LLM hanya menerima niat, nama tujuan, moda, budget, dan data tempat dari OSM. Ini dijelaskan di proposal sebagai keputusan privasi.
- Body request divalidasi zod, ukuran body dibatasi 16 KB, CORS tidak dibuka karena klien utama adalah app native.

## 3. Prinsip UX: sederhana dan mudah diingat
- Empat langkah: "Mau ke mana?" -> "Albird lagi nyari..." -> "Setuju sama rutenya?" -> "Jalan".
- Tagline: "Mampir tanpa telat."
- Elemen khas: chip gembok **Tujuan Terkunci** dan **Meteran Budget** (satu batang: tambahan rute + waktu mampir + sisa budget).
- Chip budget 10 / 15 / 20 / 30 / 45 menit, default 20. Label: "Sudah termasuk waktu mampir".
- Chip niat "Sarapan", "Isi bensin", "ATM", "Apotek", "Ngopi", ditambah teks bebas.
- Saat rencana ditolak karena budget, layar menampilkan saran angka nyata dari server, misalnya "Naikkan ke 30 mnt agar restoran muat".
- Satu tombol utama per layar. Maskot Albird hanya muncul di momen yang memberi informasi.
- Bahasa Indonesia lugas, tanpa em dash, tanpa emoji. Tombol utama `#C92A25` teks putih, teks `#3A2F3A` di atas `#F7F7F2`, area sentuh minimal 48 dp.

## 4. Arsitektur
```mermaid
flowchart LR
  APP["Android (Expo Router + WebView MapLibre)"] -->|HTTPS, polling 700ms, X-Device-Id| RP["Reverse proxy HTTPS (VPS)"]
  RP --> API["Hono API (Docker)"]
  API --> LOOP["Agent loop (maks 8 iterasi)"]
  LOOP --> LLM["Gemini (endpoint OpenAI-compatible) | cadangan 9router | LLM skrip (tes)"]
  LOOP --> TOOLS["6 tool"]
  TOOLS --> P["ORS, Overpass, Open-Meteo | Mock"]
  TOOLS --> GUARD["validatePlan: lock 200 m, budget, registry, maks 3, sumber rute sama"]
  GUARD --> STORE["Plan store + snapshot JSON + audit log"]
  N8N["n8n cron 5 mnt"] -->|GET /api/health| RP
```

## 5. Hasil audit 11 Des dan solusinya
Temuan diurutkan dari yang paling berbahaya. Kolom "Task" menunjukkan di mana solusinya dikerjakan.

| # | Temuan | Dampak | Solusi terpilih | Task |
|---|---|---|---|---|
| 1 | `mobile/` punya `.git` sendiri, root belum repo. | Kode app tidak terbaca di repo publik, karya bisa tidak dinilai. | Satu repo di root, hapus `mobile/.git` setelah izin tim. | 0 |
| 2 | 9router menerjemahkan format dan bisa menghilangkan thought signature Gemini. Penggunaan akun langganan alat coding untuk app publik berisiko melanggar syarat layanan provider. Juri tidak bisa mereproduksinya. | Tool calling gagal di tengah loop, masalah deklarasi AI. | Gemini resmi sebagai utama, 9router cadangan opsional. Fallback hanya di awal satu run, tidak di tengah percakapan, karena signature tidak bisa dipindah antar provider. | 6 |
| 3 | Batas 1 rencana berjalan dihitung per IP dari entri paling kanan `X-Forwarded-For`. Di belakang lebih dari satu proxy, semua pengguna terhitung satu. | Juri kedua kena 429 saat mencoba bersamaan. | `X-Device-Id` untuk batas rencana berjalan, `TRUSTED_PROXY_HOPS` untuk IP, fallback ke alamat socket. | 5b |
| 4 | URL backend tertanam di APK saat build. | APK rusak bila domain berubah setelah freeze. | Kunci subdomain sebelum build APK pertama. | 8 |
| 5 | Bila rute dasar dari ORS tetapi rute usulan jatuh ke garis lurus yang lebih pendek, selisih durasi negatif dan dipotong 0. | Singgahan terlihat gratis, angka di layar persetujuan palsu. | `RouteSummary.source`. Guard menolak `ROUTE_SOURCE_MISMATCH` bila sumber berbeda. Rencana dengan sumber `fallback` selalu diberi peringatan. | 5b |
| 6 | Reroute membawa niat lama dan budget penuh. | Agen bisa mengusulkan singgahan yang sudah dilewati, waktu yang terpakai tidak dihitung. | Reroute hanya boleh memakai singgahan yang belum dikunjungi, dengan sisa budget yang dihitung server (rumus di SPEC). Rencana lama menjadi `superseded` saat reroute disetujui. | 5b |
| 7 | Restart server menghapus semua rencana. | Reroute 404 setelah redeploy. | Snapshot JSON atomik. Lapis kedua di app: bila reroute 404, buat rencana baru ke tujuan yang sama dan tampilkan pesan jujur. | 5b, 14 |
| 8 | Audit log dikirim ulang penuh di setiap polling. Catatan: objek `plan` sendiri belum ada selama `planning`, jadi dampaknya kecil. | Sedikit boros data. | `?since=<n>`. Prioritas rendah. | 5b |
| 9 | Skema tool memuat `additionalProperties: false` dan mungkin ditolak Gemini. | Panggilan LLM gagal. | Diuji di spike Task 6, dibuang dari skema bila ditolak. | 6 |
| 10 | Restoran diperkirakan 25 menit, lebih dari default budget 20. | "Makan siang" selalu ditolak, pengguna mengira app rusak. | Prompt: bila budget di bawah 30, utamakan `fast_food` atau `cafe` untuk niat makan. Respons OVER_BUDGET memuat `suggestedBudgetMin`. Chip 30 dan 45 tersedia. | 5b, 6, 12 |
| 11 | Akurasi GPS kota 10 sampai 30 m, ambang keluar jalur 60 m. | Banner keluar jalur muncul padahal tidak salah belok. | Abaikan posisi dengan akurasi lebih buruk dari 50 m. Keluar jalur setelah 3 posisi berturut-turut di atas 60 m. Kembali normal di bawah 40 m. | 13a |
| 12 | AI asli tidak selalu memberi hasil sama, padahal video 1-take dan wajib menampilkan AI asli. | Rekaman gagal di tengah. | Rekam dengan provider live di koridor demo dengan cache yang sudah dipanaskan, plus Gemini asli. Latih 5x. Siapkan video cadangan dengan provider mock. | 16, 17 |
| 13 | `app.json` masih bernama `mobile` dan belum punya `android.package`. | EAS Build menolak. | Diisi di Task 9 (`id.albird.maps`). | 9 |
| 14 | Tipe ada di dua tempat. | Kontrak app dan server bergeser. | Skrip sync + tes kesamaan. | 9 |
| 15 | Beban kerja timpang: Gilank selesai lebih cepat, Sabiyo memegang Task 8 sampai 15. | Task 13 sampai 15 menumpuk di akhir Desember. | Gilank mengambil deploy VPS dan fungsi murni navigasi. Sabiyo fokus layar dan peta. Uji ketahanan kecil tiap 2 hari. | Jadwal |
| 16 | Dokumen saling bertentangan (peta, hosting, LLM, database, kuota ORS, label tombol, pertanyaan terbuka PRD yang sudah diputuskan). | Tim dan juri bingung, jawaban Q&A tidak konsisten. | Aturan sumber kebenaran (bagian 0). PLAN.md dan opsi MASTER_PLAN diberi tanda arsip. PRD bagian 12 ditutup. SPEC diperbarui. | Selesai 11 Des |

## 6. Daftar Task

Status: [x] selesai, [ ] belum.

**[ ] Task 0: Repo dan administrasi (Gilank, 12 Des)**
- [x] Repo publik https://github.com/gilank-dev/albird-maps (branch `main`, lisensi MIT, akhiran baris LF via `.gitattributes`). `mobile/.git` templat sudah dihapus. Commit memakai `gilankdev@gmail.com`.
- [x] PDF guidebook tidak ikut repo. Nomor HP contact person panitia dihapus dari dokumen publik.
- Daftar reguler di dashboard (batas 4 Jan), konfirmasi templat sampul ke CP.
- Demo: repo publik terbuka dari browser incognito, `server/` dan `mobile/` terlihat.

**[x] Task 1: Fondasi server**
- ESM, TypeScript strict, Vitest, `createApp(deps)`, `GET /api/health`, `.env.example`, `legDurationsS` di SPEC.

**[x] Task 2: Guard deterministik**
- `validatePlan` dan `dwell.ts`. Semua 6 kode kegagalan dites.

**[x] Task 3: Provider mock + `GET /api/geocode`**
- Provider sintetis deterministik, validasi query zod.

**[x] Task 4: Enam tool + loop agen**
- Registry tool dengan skema zod sebagai sumber JSON Schema, loop maks 8 iterasi, `ScriptedLlm`, 9 skenario tes.

**[x] Task 5: API rencana + plan store**
- Create, poll, approve, reject, cancel, timeout 60 detik, reroute dasar, rate limit, `HeuristicLlm` untuk dev.

- **[x] Task 5b: Hardening server dari audit (Gilank, 12 Des)**
- Tujuan: menutup temuan 3, 5, 6, 7, 8, 10.
- Panduan:
  - `X-Device-Id` (UUID v4 tervalidasi) untuk batas 1 rencana berjalan dan rate limit per perangkat (10 per 10 menit). Rate limit IP 60 per 10 menit dengan IP dari `TRUSTED_PROXY_HOPS` (default 1), fallback alamat socket lewat `getConnInfo`.
  - `RouteSummary.source: "ors" | "osrm" | "fallback" | "mock"`, kode guard `ROUTE_SOURCE_MISMATCH`, peringatan otomatis untuk sumber `fallback`.
  - OVER_BUDGET memuat `suggestedBudgetMin` (dibulatkan ke atas ke kelipatan 5, maks 60).
  - Reroute sesuai SPEC bagian 5: `visitedStopIds`, `elapsedS`, sisa budget dihitung server, registry hanya berisi singgahan yang belum dikunjungi, tool pencarian menolak menambah tempat, status `superseded`.
  - Snapshot JSON atomik (tulis file sementara lalu rename, debounce 500 ms) di `DATA_DIR`, dimuat saat start.
  - `GET /api/plans/:id?since=<n>` dan field `auditTotal`.
  - Perencana kata kunci hanya aktif bila mock dan tanpa key.
- Tes: lulus di `tests/hardening.test.ts` (dua perangkat di IP sama tidak saling memblokir; spoof `X-Forwarded-For` ditolak; `ROUTE_SOURCE_MISMATCH` ditolak; `suggestedBudgetMin`; reroute sisa singgahan/sisa budget/`superseded`; snapshot atomik restart recovery; `?since=`).

**[x] Task 6: Klien LLM (Gilank, 13 Des)**
- Tujuan: `OpenAiCompatibleLlm` untuk Gemini resmi dan 9router.
- Panduan:
  - Env: `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, opsional `LLM_FALLBACK_BASE_URL`, `LLM_FALLBACK_API_KEY`, `LLM_FALLBACK_MODEL`.
  - `ToolCall` diberi field opaque `providerMeta` untuk menyimpan `extra_content` (thought signature) dan mengirimnya kembali tanpa diubah.
  - Fallback hanya dipilih di awal run bila endpoint utama gagal (5xx, timeout, 429). Setelah run memakai satu endpoint, endpoint itu dipakai sampai selesai.
  - Timeout 20 detik per panggilan, retry 1x untuk error jaringan dan 5xx.
  - System prompt: tambahan aturan niat makan saat budget di bawah 30 (`HeuristicLlm` dan prompt utama).
- Tes: lulus di `tests/providers-live.test.ts` (round-trip `extra_content` + initial-call endpoint fallback lock + sanitasi `$schema`). Spike multi-turn live menanti `LLM_API_KEY` resmi Gemini.

**[x] Task 7: Provider nyata (Gilank, 14 sampai 16 Des)**
- Tujuan: adaptor ORS (rute 3 profil + geocode), Overpass (koridor ±400 m + mirror fallback `maps.mail.ru` + `overpass.kumi.systems`), Open-Meteo (titik tengah rute), plus mode dev data terbuka tanpa API key (`DEV_OPEN_PROVIDERS=1` memakai OSRM + Photon/Nominatim).
- Panduan: cache TTL 15 menit / cuaca 5 menit; timeout 8–14 detik; fallback garis lurus berlabel `source: "fallback"`.
- Tes: lulus di `tests/providers-live.test.ts` (kontrak JSON ORS, OSRM, Photon, Overpass mirror fallback, Open-Meteo, dan fallback garis lurus) + smoke test koridor Stasiun Bogor -> Koin IPB.
- Sisa opsional: jalankan dengan `ORS_API_KEY` + skrip `warm-cache` setelah key ORS diisi tim.

**[ ] Task 8: Deploy VPS + monitoring n8n (Gilank, 16 sampai 17 Des)**
- Tujuan: URL publik HTTPS stabil.
- Panduan: Dockerfile multi-stage (node slim, user non-root); `docker-compose.yml` dengan `restart: unless-stopped`, volume `DATA_DIR`, port hanya ke `127.0.0.1`; daftarkan subdomain final di reverse proxy; `.env` di VPS; workflow n8n health 5 menit + alert; GitHub Actions typecheck + test tiap push; `deploy.sh` (git pull, compose up --build).
- Butuh dari tim: OS VPS, status Docker, jenis reverse proxy, subdomain final, kanal alert.
- Demo: `https://api.<domain>/api/health` dari HP; alert n8n terkirim saat container dimatikan.

**[x] Task 9: Kerangka mobile + peta (Sabiyo, 12 sampai 16 Des)**
- Tujuan: Expo Router di `src/app/`, token tema, klien API, `<AlbirdMap>`.
- Panduan: cek docs Expo v58; pasang paket lewat `npx expo install`; `app.json`: nama "Albird Maps", slug `albird-maps`, `android.package` `id.albird.maps`; `<AlbirdMap>` memuat HTML MapLibre lokal dengan API `setRoutes`, `setPins`, `setUserPosition` via `postMessage`; atribusi OSM + OpenFreeMap selalu tampil; `EXPO_PUBLIC_API_URL`; `X-Device-Id` dibuat sekali dan disimpan; `npm run sync-types` + tes kesamaan tipe.
- Tes: `npx tsc --noEmit`, `npx expo lint`.
- Demo: di Expo Go, peta tampil dan banner status server.

**[x] Task 10: Layar Rencana "Mau ke mana?" (Sabiyo + desain Abdhi, 17 sampai 19 Des)**
- FR-01, FR-02. Pencarian tujuan debounce 400 ms menjadi chip gembok; asal GPS atau titik peta; moda; chip budget; chip niat + teks bebas; tombol "Susun Rute Singgah" nonaktif sampai valid; catatan revisi terlampir saat kembali dari Tolak.
- Tes: validasi form. Demo: kirim form, dapat `planId`.

**[x] Task 11: Layar Agen Bekerja (Sabiyo, 20 sampai 21 Des)**
- FR-03. Polling dengan `since`; ikon per jenis langkah; tanda berhasil/ditolak; kalimat ramah per tool; pose maskot mencari; timer; tombol batal setelah 30 detik; error Bahasa Indonesia dengan "Coba Lagi" / "Ubah Rencana".
- Tes: pemetaan AuditEntry ke teks UI. Demo: audit log mengalir, penolakan guard terlihat.

**[x] Task 12: Layar Persetujuan "Setuju sama rutenya?" (Sabiyo + Abdhi, 22 sampai 24 Des)**
- FR-04. Rute dasar abu-abu putus-putus vs usulan solid, pin bernomor; Meteran Budget; kartu singgahan; "Setujui & Mulai Navigasi"; "Tolak & Revisi" dengan chip catatan; empty state 0 singgahan dengan saran `suggestedBudgetMin` atau lanjut rute dasar; peringatan sumber cadangan.
- Tes: format durasi/jarak, perhitungan meteran. Demo: setujui satu rencana, tolak dan revisi satu rencana.

**[x] Task 13a: Logika navigasi murni (Gilank, 18 sampai 20 Des)**
- Modul TypeScript tanpa UI di `mobile/src/nav/` (`geo.ts`, `engine.ts`): interpolasi posisi simulasi sepanjang geometri, pemisahan jalur selesai/sisa, langkah berikutnya (`getCurrentStep`), sisa jarak dan ETA, progres singgahan, auto-tandai singgahan dalam 50 m, tiba dalam 50 m, dan detektor keluar jalur (`evaluateOffRoute` aturan temuan 11).
- Tes: lulus di `mobile/tests/nav-engine.test.ts`.

**[x] Task 13b: Layar Navigasi + simulasi GPS (Sabiyo, 25 sampai 27 Des)**
- FR-05. `mobile/src/app/navigate/[planId].tsx`: banner instruksi belok gelap Charcoal Plum, kontrol peta ikuti posisi & sakelar Simulasi/GPS Asli, sisa jarak/waktu/jam tiba, stepper singgahan, sakelar simulasi 1x / 5x / 15x memakai Task 13a.

**[x] Task 14: Gerbang reroute (Sabiyo + Gilank, 27 sampai 28 Des)**
- FR-06. Banner keluar jalur non-destruktif, rute aktif tidak berubah diam-diam; "Susun Rute Ulang ke [tujuan]" mengirim `rerouteFromPlanId`, `visitedStopIds`, `elapsedS`; "Abaikan & Tetap di Rute Ini"; tombol uji "Simulasikan Keluar Jalur"; fallback 404 membuat rencana baru ke tujuan yang sama dengan pesan jujur (`rerouteNotice`).

**[ ] Task 15: Tiba, aset, polish (Abdhi + Sabiyo, 26 sampai 31 Des)**
- [x] Layar Tiba + ringkasan (`mobile/src/app/arrived/[planId].tsx`), ikon vektor SVG (`src/components/Icons.tsx`), aset PNG + adaptive icon + splash (`expo-splash-screen`), kontras WCAG AA, >= 48 dp, nol warning lint, 20/20 `expo-doctor`.
- [ ] Build APK EAS `preview` dan uji di 2 HP Android fisik.

**[ ] Task 16: Uji ketahanan (Javier memimpin, mulai 18 Des tiap 2 hari, sesi penuh 29 sampai 31 Des)**
- 3 skenario demo 5x berturut-turut; koneksi lambat; GPS ditolak; key LLM salah; Gemini, 9router, ORS, atau Overpass mati; restart container saat rencana berjalan; dua HP di WiFi yang sama merencanakan bersamaan. Semua harus memberi pesan jelas tanpa crash.
- Demo: checklist QA hijau.

**[ ] Task 17: Berkas lomba (semua, 1 sampai 5 Jan)**
- README 9 bagian persis (header, key feature, tech stack, prerequisites, env var, getting started, usage example, demo credential: "tidak perlu akun", license & acknowledgments dengan atribusi OSM, OpenFreeMap, ORS, Overpass, Open-Meteo, Gemini, MapLibre, Expo, Hono); GitHub Release APK v1.0; halaman `site/` di GitHub Pages; poster 4:5 1080x1350 + QR; video 1-take 2:30 sampai 2:50, 720p+ (alur, audit log, gerbang persetujuan, reroute); proposal 10 halaman; surat orisinalitas dengan deklarasi AI; nama file `SoftDev_[Tim]_[Ketua]_...`; submit 5 Jan dan cek semua tautan dari browser incognito.
- Butuh dari tim: nama tim, nama ketua, koridor demo.

**[ ] Task 18: Persiapan Final (sampai 17 Jan, tanpa mengubah kode)**
- Pitch deck 10 menit dengan daftar lisensi dan deklarasi AI; video cadangan; VPS dan n8n dipantau harian sampai 30 Jan (hanya restart dan redeploy commit yang sama); walkthrough kode tiap Minggu sejak 13 Des; latihan Q&A ("kenapa guard tidak di prompt?", "bagaimana kalau LLM mengarang tempat?", "kenapa self-host?", "kenapa koordinat tidak dikirim ke AI?").

## 7. Jadwal ringkas
| Tanggal | Gilank | Sabiyo | Abdhi | Javier |
|---|---|---|---|---|
| 12 sampai 13 Des | Task 0, 5b, 6 | Task 9 | Design system, maskot SVG | Riset data, pilih koridor demo |
| 14 sampai 17 Des | Task 7, 8 | Task 9 selesai, Task 10 mulai | Layar Rencana dan Persetujuan | Skenario uji, naskah video draf |
| 18 sampai 24 Des | Task 13a, bantu integrasi API | Task 10, 11, 12 | Pose maskot, ikon adaptive | Uji kecil tiap 2 hari |
| 25 sampai 31 Des | Task 14 (server), hardening | Task 13b, 14, 15 | Task 15 polish | Task 16 sesi penuh |
| 1 sampai 5 Jan | Proposal, README | Release APK, deploy final | Poster, halaman QR, edit | Rekam video, latihan |

## 8. Hal yang masih dibutuhkan dari tim
| Item | Untuk task | Pemilik |
|---|---|---|
| API key Gemini resmi (disimpan di `server/.env`, tidak dikirim di chat) | 6 | Gilank |
| Base URL 9router dan nama model (opsional) | 6 | Gilank |
| OS VPS, Docker, jenis reverse proxy, subdomain final | 8 | Gilank |
| Kanal alert n8n (Telegram, WhatsApp, atau email) | 8 | Gilank |
| API key ORS | 7 | Sabiyo |
| Koridor demo (area publik) | 7, 16, 17 | Javier |
| Nama tim dan nama ketua | 17 | Gilank |

## 9. Log keputusan
| Tanggal | Keputusan | Menggantikan |
|---|---|---|
| 11 Des | Peta MapLibre GL JS di WebView + OpenFreeMap | PLAN.md (Leaflet), MASTER_PLAN opsi A |
| 11 Des | HITL C1 + C2 | MASTER_PLAN opsi C |
| 11 Des | ORS + Overpass + Open-Meteo, tanpa TomTom | MASTER_PLAN opsi B, PRD bagian 11 (TomTom/Pelias) |
| 11 Des | Hosting VPS tim + n8n monitoring | MASTER_PLAN opsi hosting (Render, Workers, Railway) |
| 11 Des | Gemini resmi lewat endpoint OpenAI-compatible, 9router cadangan | IMPLEMENTATION_PLAN revisi 1 (9router utama) |
| 11 Des | Snapshot JSON, tanpa database | PLAN.md (Supabase) |
| 11 Des | Default budget 20 mnt gabungan (rute + mampir), persetujuan tingkat rencana, waktu tempuh statis | PRD bagian 12 pertanyaan 1 sampai 3 |
| 11 Des | Tombol "Setujui & Mulai Navigasi" dan "Tolak & Revisi" | PLAN.md dan MASTER_PLAN (Setujui / Ubah / Tolak) |
| 11 Des | Reroute memakai singgahan tersisa dan sisa budget | IMPLEMENTATION_PLAN revisi 1 (budget penuh) |
| 11 Des | `DEV_OPEN_PROVIDERS=1` (OSRM + Photon/Nominatim + Overpass + Open-Meteo) untuk demo nyata tanpa key sebelum `MOCK_PROVIDERS=0` (ORS + Gemini) | Mode mock murni saat key ORS/Gemini belum diisi |
