# Albird Maps

**Mampir tanpa telat.** Aplikasi navigasi Android berbasis agen AI untuk komuter: sisipkan 0 sampai 3 singgahan (bensin, ATM, sarapan, apotek) di perjalanan A ke B tanpa melewati batas telat yang kamu tentukan. Agen hanya mengusulkan; rute berubah setelah kamu setuju.

Tech League 2026, Software Development (GDG on Campus IPB University).

> Status: dalam pengembangan. README lengkap 9 bagian sesuai guidebook disusun di Task 17 ([rencana](docs/IMPLEMENTATION_PLAN.md)).

## Struktur repo
| Folder | Isi |
|---|---|
| `server/` | Backend agen (Hono + TypeScript): loop agen, 6 tool, guard deterministik, API rencana |
| `mobile/` | App Android (Expo + React Native + TypeScript) |
| `docs/` | PRD, kontrak API (SPEC), rencana implementasi, [changelog](docs/CHANGELOG.md) |
| `DESIGN.md` | Design system visual (warna, tipografi, komponen, gerak) |
| `assets/` | Referensi maskot dan ikon Albird |

## Menjalankan server (mode mock)
```bash
cd server
npm install
npm test
npm run dev   # http://127.0.0.1:8787/api/health
```

## Lisensi
MIT, lihat [LICENSE](LICENSE). Kerangka awal `mobile/` dibuat dari templat Expo (MIT, 650 Industries).
