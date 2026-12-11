# Albird Maps: Spesifikasi Kontrak

Tech League 2026, Software Development. Tema: *Agentic Era: Human-AI Collaboration in the Digital Economy*.
Tim: Gilank (leader), Sabiyo (engineer), Abdhi (designer), Javier (presenter).

Dokumen ini adalah satu-satunya sumber kontrak API, tipe, dan kode error. Keputusan teknis dan jadwal ada di [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md), kebutuhan produk di [PRD.md](./PRD.md).

Status implementasi per 11 Des 2026: bagian 1 sampai 9 sudah dikodekan (server v1, commit `63ad23d`). Bagian 10 adalah kontrak v2 yang direncanakan dan belum dikodekan.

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
3. **Sumber rute sama.** Rute dasar dan rute usulan harus dihitung oleh sumber yang sama (`ors`, `fallback`, atau `mock`). Bila berbeda, guard menolak dengan `ROUTE_SOURCE_MISMATCH`, karena selisih durasi antar sumber tidak bermakna.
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
| `OVER_BUDGET` | Keterlambatan melebihi budget. `details` memuat `delayS`, `routeDeltaS`, `dwellS`, `budgetS`, dan `suggestedBudgetMin` (keterlambatan dibulatkan ke atas ke kelipatan 5 menit, maksimal 60; tidak ada bila di atas 60). |
| `ROUTE_SOURCE_MISMATCH` | Sumber rute dasar dan rute usulan berbeda. |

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
| `X-Device-Id` | Disarankan | UUID v4 acak yang dibuat app sekali dan disimpan lokal. Dipakai untuk batas 1 rencana berjalan per perangkat. Tanpa header ini, server memakai IP. |

IP klien diambil dari `X-Forwarded-For` dengan melewati sejumlah `TRUSTED_PROXY_HOPS` entri dari kanan (default 1), atau dari alamat socket bila tidak ada proxy.

### Endpoint
- `GET /api/health` -> `{ ok: true, mock: boolean, llm?: string }`. `llm` menyebut klien yang aktif, misalnya `"gemini:<model>"` atau `"heuristic"`.
- `GET /api/geocode?q=...&lat=&lng=` -> `{ places: Place[] }`. `q` 2 sampai 120 karakter; `lat` dan `lng` opsional tetapi harus berpasangan.
- `POST /api/plans` (rencana baru)
  body: `{ origin: LatLng, destination: { name: string, location: LatLng }, mode, detourBudgetMin: number (1..60), intent: string (1..500), locale?: "id"|"en", revisionNote?: string (maks 300) }`
  -> `202 { planId }`. `revisionNote` berisi catatan dari "Tolak & Revisi" dan diteruskan ke agen.
- `POST /api/plans` (reroute)
  body: `{ origin: LatLng, rerouteFromPlanId: string, visitedStopIds?: string[], elapsedS?: number, locale?: "id"|"en" }`
  -> `202 { planId }`, `404` bila rencana asal tidak ada, `409` bila rencana asal bukan `approved`.
  Tujuan, moda, dan niat selalu diambil dari rencana asal, bukan dari body. Aturan reroute:
  - Kandidat hanya singgahan rencana asal yang tidak ada di `visitedStopIds`. Tool pencarian tidak menambah tempat.
  - `elapsedS` adalah waktu sejak navigasi dimulai menurut app, termasuk waktu simulasi, dibatasi 0 sampai 3x durasi rute rencana asal.
  - Batas tiba awal: `deadlineS = baseRoute.durationS + detourBudgetS` dari rencana asal.
  - Budget reroute: `max(0, deadlineS - elapsedS - durasiRuteDasarBaru)`, dihitung server setelah rute dasar baru didapat. Bila 0, hanya rencana tanpa singgahan yang lolos dan UI menampilkan "Sudah melewati batas tiba awal".
  - Saat reroute disetujui, rencana asal berubah menjadi `superseded`.
- `GET /api/plans/:id?since=<n>` -> `{ id, status, audit: AuditEntry[], auditTotal: number, plan?: Plan, error?: string, rerouteOf?: string }`
  - `since`: hanya entri audit dengan indeks `>= n` yang dikirim. App mengirim `since = auditTotal` dari respons sebelumnya.
  - `status`: `planning` | `awaiting_approval` | `approved` | `rejected` | `failed` | `superseded`.
- `POST /api/plans/:id/approve` -> `{ id, status: "approved", plan }`. `409` bila status bukan `awaiting_approval`.
- `POST /api/plans/:id/reject` body `{ feedback?: string (maks 300) }` -> `{ id, status: "rejected" }`. `409` bila status bukan `awaiting_approval`.
- `POST /api/plans/:id/cancel` -> `{ id, status: "failed" }`. `409` bila status bukan `planning`.

Rencana yang masih `planning` gagal otomatis setelah 60 detik. Rencana disimpan 6 jam sejak perubahan terakhir. Rencana disimpan ke snapshot JSON; setelah server dimulai ulang, rencana yang masih `planning` ditandai `failed` dengan pesan "Server dimulai ulang. Coba lagi."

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
  rerouteOf?: string;             // id rencana asal bila ini hasil reroute
};
type AuditEntry = { t: number; kind: "intent" | "tool_call" | "tool_result" | "guard" | "agent" | "gate"; name?: string; ok?: boolean; text: string };
type PlanStatus = "planning" | "awaiting_approval" | "approved" | "rejected" | "failed" | "superseded"; // superseded:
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
| `ORS_API_KEY` | | Wajib di mode live. |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | | Endpoint utama, misalnya `https://generativelanguage.googleapis.com/v1beta/openai/`. |
| `LLM_FALLBACK_BASE_URL`, `LLM_FALLBACK_API_KEY`, `LLM_FALLBACK_MODEL` | | Opsional, misalnya 9router. |

## 8. Di luar scope
Pembayaran, iOS, navigasi suara turn-by-turn penuh, pembaruan lalu lintas real-time, memilih atau melepas singgahan satu per satu di layar persetujuan, login selain Google, pesan langsung antar pengguna, akses kontak/kalender/semua file. (Akun pengguna masuk scope sejak v2, lihat bagian 10.)

## 9. Batasan yang diakui jujur
- Profil motor tidak ada; motor memakai `driving-car`.
- Waktu tempuh berbasis kecepatan profil jalan statis, bukan lalu lintas real-time.
- Kualitas POI dan `opening_hours` di OSM berbeda antar negara.
- Estimasi lama singgah adalah perkiraan per kategori, bukan data antrean nyata.
- Snapshot rencana disimpan di satu server. Rencana yang sedang diproses saat server mati harus diulang.

## 10. API v2 (direncanakan, IMPLEMENTATION_PLAN revisi 3)
Status: **belum dikodekan**. Nomor task di kolom terakhir merujuk ke `IMPLEMENTATION_PLAN.md` bagian 11. Setelah suatu endpoint dikodekan, barisnya dipindah ke bagian 5 dan tanda task dihapus.

### Autentikasi
- Semua endpoint kecuali `GET /api/health`, `POST /api/auth/google`, `POST /api/auth/demo`, dan `GET /media/:id` publik wajib `Authorization: Bearer <token>`. Tanpa token atau token tidak valid: `401 { error: "unauthorized" }`.
- Token sesi adalah string acak 32 byte; server hanya menyimpan hash SHA-256-nya. Berlaku 30 hari, diperpanjang saat dipakai.
- `X-Device-Id` tetap dikirim untuk batas 1 rencana berjalan per perangkat. Rate limit per akun ditambahkan.
- Rencana (`/api/plans`) terikat ke akun pembuat; akun lain mendapat `404`.

| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| POST | `/api/auth/google` | `{ idToken }` | `{ token, user: User, isNew }`. `401 invalid_google_token` bila tanda tangan, `aud`, `iss`, `exp`, atau `email_verified` gagal. | 21 |
| POST | `/api/auth/demo` | `{ code }` | `{ token, user }`. `404` bila `DEMO_LOGIN` tidak aktif, `401` bila kode salah. Rate limit 5 per 10 menit per IP. | 21 |
| POST | `/api/auth/logout` | | `{ ok: true }` (sesi ini dicabut) | 21 |
| GET | `/api/me` | | `User` | 21 |
| PATCH | `/api/me` | `{ username?, prefs?, telemetry?, acceptedTermsVersion? }` | `User`. `409 username_taken`. | 21 |
| GET | `/api/me/export` | | Semua data pengguna (JSON) | 21 |
| DELETE | `/api/me` | `{ confirm: "HAPUS" }` | `{ ok: true }`. Menghapus akun dan semua data terkait, termasuk media. | 21 |
| GET | `/api/me/sessions` | | `Session[]` | 31 |
| DELETE | `/api/me/sessions/:id` | | `{ ok: true }` | 31 |

### Maps dan tempat
| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| GET | `/api/places/nearby` | `lat, lng, category?, radiusM (maks 2000)` | `{ places: PlaceSummary[] }` | 25 |
| GET | `/api/places/:id` | | `PlaceDetail` | 25 |
| GET | `/api/weather` | `lat, lng` | `Weather` | 25 |
| GET | `/api/routes` | `fromLat, fromLng, toLat, toLng, mode` | `{ routes: RouteSummary[] }` (1 sampai 3 alternatif) | 25 |
| GET/POST/DELETE | `/api/saved-places[/:id]` | `{ label, placeId?, location, name }` | `SavedPlace[]` / `SavedPlace` | 31 |

### Tanya Albird
| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| POST | `/api/chat` | `{ message (1..500), origin?: LatLng, conversationId? }` | `ChatReply` | 26 |

`ChatReply = { conversationId, status: "answered" | "needs_destination" | "plan_started" | "declined", text, cards: ChatCard[], planId?, declineReason? }`.
- `needs_destination`: `cards` berisi kandidat tujuan; app mengirim pilihan pengguna lewat `POST /api/plans` biasa (tujuan dikunci oleh ketukan pengguna).
- `declined`: `declineReason` salah satu `off_topic`, `dangerous`, `abusive`, `injection`. Dicatat di `moderation`.

### Komunitas
| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| GET | `/api/places/:id/reviews` | `cursor?` | `{ reviews: Review[], nextCursor? }` | 29 |
| POST | `/api/places/:id/reviews` | `{ rating (1..5), text (0..500), mediaIds? (maks 3) }` | `Review`. `422 content_rejected` bila ditolak guardrail. | 29 |
| POST | `/api/places/:id/reports` | `{ kind: "closed" | "out_of_stock" | "crowded" | "wrong_info", note? }` | `PlaceReport` | 29 |
| POST | `/api/media` | multipart `file` (JPEG/PNG/WebP, maks 2 MB) | `{ id, url }` | 29 |
| POST | `/api/content/:type/:id/flag` | `{ reason }` | `{ ok: true }` | 29 |

### Jurnal
| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| POST | `/api/trips` | `{ planId, trace: [lat,lng,t][] (diringkas, maks 2000 titik), note? }` | `Trip` | 30 |
| GET | `/api/trips` | `from?, to?, cursor?` | `{ trips: TripSummary[], nextCursor? }` | 30 |
| GET | `/api/trips/:id` | | `Trip` | 30 |
| GET | `/api/trips/stats` | `period: "day" | "week" | "month" | "year"` | `{ buckets: { start, trips, distanceM, durationS, withinBudget }[] }` | 30 |
| GET | `/api/trips/:id/gpx` | | `application/gpx+xml` | 30 |
| PATCH/DELETE | `/api/trips/:id` | `{ note? }` | `Trip` / `{ ok: true }` | 30 |

### Social (P1)
| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| GET | `/api/feed` | `scope: "friends" | "city", cursor?` | `{ posts: Post[], nextCursor? }` | 32 |
| POST | `/api/posts` | `{ text (1..500), mediaIds?, placeId?, tripId? }` | `Post`. `422 content_rejected`. | 32 |
| POST/DELETE | `/api/posts/:id/like` | | `{ likes }` | 32 |
| GET/POST | `/api/posts/:id/comments` | `{ text (1..300) }` | `Comment[]` / `Comment` | 32 |
| GET | `/api/friends` | | `{ friends: UserPublic[], incoming: UserPublic[], outgoing: UserPublic[] }` | 32 |
| POST | `/api/friends/requests` | `{ username }` atau `{ qrCode }` | `{ status }` | 32 |
| POST | `/api/friends/requests/:userId/accept` | | `{ ok: true }` | 32 |
| DELETE | `/api/friends/:userId` | | `{ ok: true }` | 32 |
| POST | `/api/shares` | `{ friendIds, durationMin: 10 | 30 | 1440, planId? }` | `LocationShare` | 32 |
| PUT | `/api/shares/:id/position` | `{ lat, lng, accuracyM }` (maks 1x per 10 detik) | `{ ok: true }` | 32 |
| DELETE | `/api/shares/:id` | | `{ ok: true }` | 32 |
| GET | `/api/shares/incoming` | | `{ shares: { from: UserPublic, position, etaS?, endsAt }[] }` | 32 |

### Admin dan lain-lain
| Metode | Path | Body / Query | Respons | Task |
|---|---|---|---|---|
| GET | `/api/admin/moderation` | `status?` | Antrean laporan dan penolakan guardrail. `403` bila bukan admin. | 33 |
| POST | `/api/admin/moderation/:id` | `{ action: "hide" | "restore" | "dismiss" }` | `{ ok: true }` | 33 |
| GET | `/api/admin/digest` | header `X-Admin-Token` | Ringkasan 24 jam untuk n8n | 33 |
| POST | `/api/feedback` | `{ text (1..1000), kind? }` | `{ ok: true }` | 31 |
| POST | `/api/telemetry` | `{ events: { name, at }[] }` | `204`. Diabaikan bila telemetri pengguna mati. | 31 |

### Tipe baru (ringkas)
```ts
type User = { id: string; email: string; name: string; photoUrl?: string; username?: string; role: "user" | "admin";
  telemetry: boolean; acceptedTermsVersion?: string; contributionScore: number;
  prefs: { mode: Mode; detourBudgetMin: number; theme: "auto" | "light" | "dark"; voice: boolean; units: "metric" } };
type UserPublic = Pick<User, "id" | "name" | "photoUrl" | "username">;
type PlaceSummary = Place & { distanceM: number; rating?: number; reviewCount: number; latestReport?: PlaceReport };
type PlaceDetail = PlaceSummary & { photos: string[]; activeReports: PlaceReport[] };
type Review = { id: string; placeId: string; author: UserPublic; rating: number; text: string; mediaUrls: string[]; createdAt: number };
type PlaceReport = { id: string; placeId: string; kind: "closed" | "out_of_stock" | "crowded" | "wrong_info"; createdAt: number; expiresAt?: number };
type TripSummary = { id: string; planId: string; startedAt: number; arrivedAt: number; destinationName: string; distanceM: number; durationS: number; delayS: number; budgetS: number; stopCount: number };
type Trip = TripSummary & { trace: [number, number, number][]; stops: PlanStop[]; note?: string };
type Post = { id: string; author: UserPublic; text: string; mediaUrls: string[]; place?: PlaceSummary; tripId?: string; likes: number; likedByMe: boolean; commentCount: number; createdAt: number };
type LocationShare = { id: string; friendIds: string[]; endsAt: number; active: boolean };
```

### Kode guard baru
| Kode | Arti | Task |
|---|---|---|
| `PLACE_REPORTED_CLOSED` | Singgahan punya laporan TUTUP dari minimal 2 pengguna berbeda dalam 3 jam terakhir. | 27 |

### Tool agen ke-7
| Tool | Argumen dari LLM | Catatan | Task |
|---|---|---|---|
| `get_place_signals` | `place_ids[]` (maks 10, harus ada di registry sesi) | Rating rata-rata, jumlah ulasan, laporan aktif. Teks ulasan tidak dikirim ke LLM (data tidak tepercaya dan bisa berisi data pribadi). | 26 |

### Variabel lingkungan baru
| Variabel | Keterangan | Task |
|---|---|---|
| `GOOGLE_WEB_CLIENT_ID` | `aud` yang diterima saat verifikasi ID token | 21 |
| `DB_PATH` | Lokasi file SQLite (default `./data/albird.sqlite`) | 21 |
| `MEDIA_DIR` | Folder media (default `./data/media`) | 29 |
| `DEMO_LOGIN`, `DEMO_CODE` | Cadangan login juri; `DEMO_LOGIN=0` mematikannya | 21 |
| `ADMIN_EMAILS` | Daftar email admin, dipisah koma | 33 |
| `ADMIN_DIGEST_TOKEN` | Token untuk n8n memanggil `/api/admin/digest` | 33 |
| `TERMS_VERSION` | Versi Syarat & Privasi yang wajib disetujui | 23 |
