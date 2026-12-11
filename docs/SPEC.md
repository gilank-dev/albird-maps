# Albird Maps: Spesifikasi Kontrak

Tech League 2026, Software Development. Tema: *Agentic Era: Human-AI Collaboration in the Digital Economy*.
Tim: Gilank (leader), Sabiyo (engineer), Abdhi (designer), Javier (presenter).

Dokumen ini adalah satu-satunya sumber kontrak API, tipe, dan kode error. Keputusan teknis dan jadwal ada di [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md), kebutuhan produk di [PRD.md](./PRD.md).

Status implementasi per 11 Des 2026: bagian yang ditandai **(5b)** atau **(6)** sudah disepakati tetapi belum dikodekan; dikerjakan di task dengan nomor tersebut.

## 1. Masalah dan pelanggan
- **Pelanggan utama:** komuter harian di kota yang berpindah dari A ke B dan sering perlu menyelesaikan urusan kecil di jalan (makan, bensin, ATM, apotek).
- **Masalah:** navigasi biasa hanya memberi rute tercepat. Untuk mampir, pengguna mencari tempat sendiri, menebak berapa telatnya, dan rute berubah tanpa kendali.
- **Solusi:** agen AI menyusun rute dengan singgahan yang masuk akal dalam batas telat yang ditentukan pengguna. Agen hanya mengusulkan. Rute berubah setelah pengguna menyetujui.

## 2. Arsitektur
```
Android (Expo RN) -- HTTPS --> Reverse proxy (VPS) --> Backend (Hono, Node, Docker)
                                                         |- Agent loop -- Gemini (endpoint OpenAI-compatible), cadangan 9router
                                                         |- Tools -- OpenRouteService (geocode, route)
                                                         |        |- Overpass API (tempat di sepanjang rute)
                                                         |        '- Open-Meteo (cuaca)
                                                         |- Guard deterministik: destination lock, detour budget, registry, sumber rute
                                                         '- Plan store (memori + snapshot JSON) + audit log
```

## 3. Jaminan "tidak melenceng" (di kode, bukan di prompt)
1. **Destination lock.** Tujuan datang dari input pengguna (hasil pilih geocode) dan disimpan di sesi server. Tidak ada tool agen yang punya parameter tujuan. Guard memeriksa titik akhir rute berada paling jauh 200 m dari tujuan terkunci. Reroute selalu mewarisi tujuan dari rencana yang disetujui.
2. **Detour budget.** Keterlambatan = (durasi rute dengan singgahan - durasi rute dasar) + estimasi lama singgah. Guard menghitung ulang lewat penyedia rute dan tidak memakai angka dari LLM. Rencana di atas budget ditolak dan alasannya dikembalikan ke LLM.
3. **Sumber rute sama (5b).** Rute dasar dan rute usulan harus dihitung oleh sumber yang sama (`ors`, `fallback`, atau `mock`). Bila berbeda, guard menolak dengan `ROUTE_SOURCE_MISMATCH`, karena selisih durasi antar sumber tidak bermakna.
4. **Tempat bukan karangan.** Setiap singgahan harus ID yang dikembalikan tool pencarian di sesi yang sama.
5. **Maksimum 3 singgahan,** tanpa duplikat. Urutan ditentukan kode berdasarkan posisi sepanjang rute dasar.
6. **Human-in-the-loop.** Status `awaiting_approval` tidak mengubah apa pun. Hanya `POST /approve` yang mengaktifkan rencana.
7. **Audit log.** Setiap tool call, hasil ringkas, keputusan guard, dan transisi gate dicatat dan ditampilkan di UI.
8. **Privasi.** Koordinat pengguna tidak dikirim ke LLM. LLM hanya menerima niat, nama tujuan, moda, budget, dan data tempat dari OSM.

### Kode kegagalan guard
| Kode | Arti |
|---|---|
| `TOO_MANY_STOPS` | Lebih dari 3 singgahan. |
| `DUPLICATE_STOP` | ID yang sama diusulkan lebih dari sekali. |
| `UNKNOWN_STOP` | ID tidak ada di registry sesi. |
| `DESTINATION_MISMATCH` | Rute berakhir lebih dari 200 m dari tujuan terkunci. |
| `ROUTE_TOO_LONG` | Durasi rute baru lebih dari 2x rute dasar. |
| `OVER_BUDGET` | Keterlambatan melebihi budget. `details` memuat `delayS`, `routeDeltaS`, `dwellS`, `budgetS`, dan **(5b)** `suggestedBudgetMin` (keterlambatan dibulatkan ke atas ke kelipatan 5 menit, maksimal 60; tidak ada bila di atas 60). |
| `ROUTE_SOURCE_MISMATCH` **(5b)** | Sumber rute dasar dan rute usulan berbeda. |

## 4. Tool agen
| Tool | Argumen dari LLM | Catatan |
|---|---|---|
| `get_base_route` | tidak ada | Rute asal ke tujuan tanpa singgahan. |
| `search_places_along_route` | `category`, `max_results?` | Overpass, koridor 400 m. Kategori: `restaurant`, `cafe`, `fast_food`, `fuel`, `atm`, `pharmacy`, `convenience`, `charging_station`, `toilets`. Saat reroute tool ini menolak menambah tempat. |
| `geocode_place` | `query` | Untuk tempat spesifik yang disebut pengguna. Hasil menjadi kandidat. Saat reroute tool ini menolak menambah tempat. |
| `get_weather` | tidak ada | Open-Meteo, di titik tengah rute dasar. |
| `evaluate_detour` | `stop_ids[]` | Menjalankan guard tanpa mengusulkan rencana. |
| `propose_plan` | `stop_ids[]`, `summary`, `reasons[]?` | Tool terminal, dijalankan lewat guard. |

Jam buka disalin dari tag OSM `opening_hours` apa adanya dan tidak ditafsirkan. Kalau kosong, UI menampilkan "Jam buka belum terverifikasi".

Estimasi lama singgah (menit, dilabeli perkiraan): restaurant 25, cafe 15, fast_food 12, fuel 5, atm 3, pharmacy 6, convenience 6, charging_station 30, toilets 5, kategori lain 10.

## 5. Kontrak API (JSON)
Mode: `driving-car` | `cycling-regular` | `foot-walking`. Koordinat: `{ lat, lng }`.

### Header
| Header | Wajib | Keterangan |
|---|---|---|
| `Content-Type: application/json` | Untuk POST berbody | Body maksimal 16 KB. |
| `X-Device-Id` **(5b)** | Disarankan | UUID v4 acak yang dibuat app sekali dan disimpan lokal. Dipakai untuk batas 1 rencana berjalan per perangkat. Tanpa header ini, server memakai IP. |

IP klien diambil dari `X-Forwarded-For` dengan melewati sejumlah `TRUSTED_PROXY_HOPS` entri dari kanan (default 1), atau dari alamat socket bila tidak ada proxy.

### Endpoint
- `GET /api/health` -> `{ ok: true, mock: boolean, llm?: string }`. `llm` menyebut klien yang aktif, misalnya `"gemini:<model>"` atau `"heuristic"`.
- `GET /api/geocode?q=...&lat=&lng=` -> `{ places: Place[] }`. `q` 2 sampai 120 karakter; `lat` dan `lng` opsional tetapi harus berpasangan.
- `POST /api/plans` (rencana baru)
  body: `{ origin: LatLng, destination: { name: string, location: LatLng }, mode, detourBudgetMin: number (1..60), intent: string (1..500), locale?: "id"|"en", revisionNote?: string (maks 300) }`
  -> `202 { planId }`. `revisionNote` berisi catatan dari "Tolak & Revisi" dan diteruskan ke agen.
- `POST /api/plans` (reroute)
  body: `{ origin: LatLng, rerouteFromPlanId: string, visitedStopIds?: string[] (5b), elapsedS?: number (5b), locale?: "id"|"en" }`
  -> `202 { planId }`, `404` bila rencana asal tidak ada, `409` bila rencana asal bukan `approved`.
  Tujuan, moda, dan niat selalu diambil dari rencana asal, bukan dari body. Aturan reroute **(5b)**:
  - Kandidat hanya singgahan rencana asal yang tidak ada di `visitedStopIds`. Tool pencarian tidak menambah tempat.
  - `elapsedS` adalah waktu sejak navigasi dimulai menurut app, termasuk waktu simulasi, dibatasi 0 sampai 3x durasi rute rencana asal.
  - Batas tiba awal: `deadlineS = baseRoute.durationS + detourBudgetS` dari rencana asal.
  - Budget reroute: `max(0, deadlineS - elapsedS - durasiRuteDasarBaru)`, dihitung server setelah rute dasar baru didapat. Bila 0, hanya rencana tanpa singgahan yang lolos dan UI menampilkan "Sudah melewati batas tiba awal".
  - Saat reroute disetujui, rencana asal berubah menjadi `superseded`.
- `GET /api/plans/:id?since=<n>` -> `{ id, status, audit: AuditEntry[], auditTotal: number (5b), plan?: Plan, error?: string, rerouteOf?: string (5b) }`
  - `since` **(5b)**: hanya entri audit dengan indeks `>= n` yang dikirim. App mengirim `since = auditTotal` dari respons sebelumnya.
  - `status`: `planning` | `awaiting_approval` | `approved` | `rejected` | `failed` | `superseded` **(5b)**.
- `POST /api/plans/:id/approve` -> `{ id, status: "approved", plan }`. `409` bila status bukan `awaiting_approval`.
- `POST /api/plans/:id/reject` body `{ feedback?: string (maks 300) }` -> `{ id, status: "rejected" }`. `409` bila status bukan `awaiting_approval`.
- `POST /api/plans/:id/cancel` -> `{ id, status: "failed" }`. `409` bila status bukan `planning`.

Rencana yang masih `planning` gagal otomatis setelah 60 detik. Rencana disimpan 6 jam sejak perubahan terakhir. **(5b)** Rencana disimpan ke snapshot JSON; setelah server dimulai ulang, rencana yang masih `planning` ditandai `failed` dengan pesan "Server dimulai ulang. Coba lagi."

### Error HTTP
Semua error berbentuk `{ error: string, ... }`.

| HTTP | `error` | Kapan |
|---|---|---|
| 400 | `invalid_request` (+ `issues: string[]`) | Body atau query tidak valid. |
| 404 | `not_found` | Rencana atau route tidak ada. |
| 409 | `invalid_state` (+ `status`) | Transisi status tidak diizinkan. |
| 413 | `payload_too_large` | Body lebih dari 16 KB. |
| 429 | `plan_in_progress` | Perangkat ini masih punya rencana `planning`. |
| 429 | `rate_limited` | Terlalu banyak rencana dalam 10 menit. |
| 500 | `internal_error` | Kesalahan server. |

## 6. Tipe
Sumber kebenaran: `server/src/domain/types.ts`. App memakai salinan `mobile/src/api/types.ts` yang dibuat `npm run sync-types` dan dicek tes.

```ts
type LatLng = { lat: number; lng: number };
type Mode = "driving-car" | "cycling-regular" | "foot-walking";
type Place = { id: string; name: string; category: string; location: LatLng; address?: string; openingHours?: string };
type RouteStep = { instruction: string; distanceM: number; durationS: number; name?: string; location: LatLng };
type RouteSource = "ors" | "osrm" | "fallback" | "mock";
type RouteSummary = {
  distanceM: number; durationS: number;
  geometry: [number, number][];   // pasangan [lat, lng]
  steps: RouteStep[];
  legDurationsS: number[];        // durasi tiap leg antar waypoint (detik); kosong bila tidak diketahui
  source: RouteSource;
};
type PlanStop = { place: Place; etaS: number; dwellS: number; reason: string };
type Plan = {
  id: string; mode: Mode; origin: LatLng; destination: { name: string; location: LatLng };
  detourBudgetS: number; baseRoute: RouteSummary; route: RouteSummary; stops: PlanStop[];
  delayS: number; extraDistanceM: number; summary: string; warnings: string[];
  rerouteOf?: string;             // (5b) id rencana asal bila ini hasil reroute
};
type AuditEntry = { t: number; kind: "intent" | "tool_call" | "tool_result" | "guard" | "agent" | "gate"; name?: string; ok?: boolean; text: string };
type PlanStatus = "planning" | "awaiting_approval" | "approved" | "rejected" | "failed" | "superseded"; // superseded: (5b)
```

## 7. Mode operasi
- **Live:** `MOCK_PROVIDERS=0`. Wajib ada key ORS dan key LLM. Server menolak start bila salah satu kosong.
- **Dev Data Terbuka:** `MOCK_PROVIDERS=1` + `DEV_OPEN_PROVIDERS=1`. Menggunakan jalan dan instruksi nyata OSRM, geocode Photon/Nominatim, POI Overpass, dan cuaca Open-Meteo tanpa API key; LLM memakai Gemini bila `LLM_API_KEY` tersedia atau `heuristic`.
- **Mock:** `MOCK_PROVIDERS=1` (`DEV_OPEN_PROVIDERS=0`). Rute, geocode, dan POI sintetis deterministik. LLM tetap Gemini bila `LLM_API_KEY` diisi. Perencana kata kunci (`heuristic`) hanya aktif di mode mock/dev tanpa key, dan selalu terlihat di `/api/health`.
- **Tes:** LLM skrip dan provider mock.
- **Simulasi GPS di app:** menggerakkan posisi di sepanjang geometri rute supaya demo dan video tidak bergantung gerakan fisik.

### Variabel lingkungan server
| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `8787` | |
| `HOST` | `127.0.0.1` | `0.0.0.0` di dalam Docker. |
| `MOCK_PROVIDERS` | `1` | `0` untuk live (ORS + LLM). |
| `DEV_OPEN_PROVIDERS` | `0` | `1` untuk rute OSRM + geocode Photon/Nominatim + Overpass + Open-Meteo tanpa key saat dev. |
| `TRUSTED_PROXY_HOPS` | `1` | Jumlah proxy di depan server. |
| `DATA_DIR` | `./data` | Lokasi snapshot rencana JSON atomik. |
| `ORS_API_KEY` (7) | | Wajib di mode live. |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` (6) | | Endpoint utama, misalnya `https://generativelanguage.googleapis.com/v1beta/openai/`. |
| `LLM_FALLBACK_BASE_URL`, `LLM_FALLBACK_API_KEY`, `LLM_FALLBACK_MODEL` (6) | | Opsional, misalnya 9router. |

## 8. Di luar scope
Pembayaran, akun pengguna, iOS, navigasi suara turn-by-turn penuh, pembaruan lalu lintas real-time, memilih atau melepas singgahan satu per satu di layar persetujuan.

## 9. Batasan yang diakui jujur
- Profil motor tidak ada; motor memakai `driving-car`.
- Waktu tempuh berbasis kecepatan profil jalan statis, bukan lalu lintas real-time.
- Kualitas POI dan `opening_hours` di OSM berbeda antar negara.
- Estimasi lama singgah adalah perkiraan per kategori, bukan data antrean nyata.
- Snapshot rencana disimpan di satu server. Rencana yang sedang diproses saat server mati harus diulang.
