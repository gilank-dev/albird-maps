# Albird Maps

**Mampir tanpa telat.** Aplikasi navigasi Android berbasis agen AI untuk komuter: sisipkan 0 sampai 3 singgahan (bensin, ATM, sarapan, apotek) di perjalanan A ke B tanpa melewati batas telat yang kamu tentukan. Agen hanya mengusulkan; rute berubah setelah kamu setuju.

Tech League 2026, Software Development (GDG on Campus IPB University).

> Status: v1 (alur agen penuh `Mau ke mana?` -> `Albird lagi nyari...` -> `Setuju sama rutenya?` -> `Navigasi & Simulasi GPS` -> `Gerbang Reroute` -> `Tiba`) sudah berjalan. v2 sedang dikerjakan: login Google, 4 tab Maps, Social, Jurnal, Akun, dan Tanya Albird suara ([rencana v2](docs/IMPLEMENTATION_PLAN.md)).

## Struktur repo
| Folder | Isi |
|---|---|
| `server/` | Backend agen (Hono + TypeScript): loop agen, 6 tool, guard deterministik, ORS/OSRM/Overpass/Open-Meteo, API rencana & snapshot |
| `mobile/` | App Android (Expo SDK 58 + Expo Router + MapLibre WebView): 5 layar utama, engine navigasi murni, ikon SVG |
| `docs/` | PRD, kontrak API (SPEC), rencana implementasi, [brief desain v2](docs/DESIGN_BRIEF.md), [changelog](docs/CHANGELOG.md) |
| `DESIGN.md` | Design system visual ("Warm Tactile Cartography", WCAG 2.2 AA) |
| `assets/` | Referensi maskot dan ikon Albird |

## Menjalankan server

### Mode data terbuka nyata tanpa API key (direkomendasikan untuk dev & uji HP)
Memakai jalan nyata OSRM, geocode Photon/Nominatim, POI Overpass, dan cuaca Open-Meteo:
```bash
cd server
npm install
npm test
# PowerShell:
$env:HOST="0.0.0.0"; $env:DEV_OPEN_PROVIDERS="1"; $env:DATA_DIR="./data"; npm run dev
```

### Mode mock deterministik (offline / CI)
```bash
cd server
npm test
npm run dev   # http://127.0.0.1:8787/api/health
```

### Mode live produksi (`MOCK_PROVIDERS=0`)
Salin `server/.env.example` menjadi `server/.env` dan isi `ORS_API_KEY` serta `LLM_API_KEY` (Gemini OpenAI-compatible), lalu jalankan `MOCK_PROVIDERS=0 npm run dev`.

## Menjalankan app mobile (Expo Go)
Salin `mobile/.env.example` menjadi `mobile/.env` dan sesuaikan `EXPO_PUBLIC_API_URL` (`http://10.0.2.2:8787` untuk emulator Android atau IP LAN PC untuk HP fisik via Expo Go).
```bash
cd mobile
npm install --legacy-peer-deps
npm run sync-types
npm test
npx tsc --noEmit
npx expo lint
# Set REACT_NATIVE_PACKAGER_HOSTNAME=<IP-LAN-PC> bila memakai Windows dengan adaptor virtual
npx expo start --lan --port 8081
```

## Lisensi
MIT, lihat [LICENSE](LICENSE). Kerangka awal `mobile/` dibuat dari templat Expo (MIT, 650 Industries).
