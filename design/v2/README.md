# Stitch v2 Screen Inventory (`projects/1390515724049042375`)

- **Project:** Albird Maps v2 - Super App Nav & Agentic Commuter (`https://stitch.withgoogle.com/projects/1390515724049042375`)
- **Design System:** `assets/12942992025018199815` (`Albird Maps v2 - Warm Tactile Cartography`)
- **Total Layar Tersedia di Stitch:** **20 layar lengkap** mencakup Onboarding + Login Google (`O1`-`O7`), Maps Harian + Tanya Albird + HITL + Navigasi Gelap + Tiba (`M1`-`M18`), Social + Share Lokasi (`S1`-`S5`), Jurnal & Statistik (`J1`-`J3`), dan Akun + Ambient + Privasi + Admin (`A1`-`A9`).

## Tabel 20 Layar Stitch v2

| Kode | Judul Layar Stitch | Screen ID | File PNG Lokal (sampel inspeksi) |
|---|---|---|---|
| `O1` | `O1 - Welcome & Perkenalan Albird Maps` | `92cd552a44c24196869ffe35d3b31567` | `O1-welcome.png` |
| `O3` | `O3 - Masuk dengan Google (Blur Map)` | `882a0abc93b14704b26460b432314c52` | `O3-login-google.png` |
| `O4` | `O4 - Error Login & Cadangan Demo Juri` | `488f178cb11c46e5aa488b6ff330448d` | - |
| `O5_O6` | `O5_O6 - Syarat Privasi & Telemetri` | `67d56af2b1974b6fa4a95b2b468ad401` | - |
| `O7` | `O7 - Izin Lokasi Transparan` | `8a04a6f914444eed959690cd9ae44acb` | - |
| `M1` | `M1 - Home Peta & Di Sekitarmu` | `4dc7a08934e1406aabc39754274d99ff` | `M1-home-peta.png` |
| `M5` | `M5 - Detail Tempat & Laporan Kondisi` | `279dd2b74fb34aa2b7cb4c8ba343818f` | - |
| `M6` | `M6 - Tanya Albird (Chat & Suara)` | `5ffe48df98d044aa8355ddc70c829f89` | `M6-tanya-albird.png` |
| `M8` | `M8 - Permintaan Ditolak Guardrail` | `07380d5cb7464e10a9dbb62f6dc11aa8` | - |
| `M10` | `M10 - Albird Lagi Nyari (Live Audit Log)` | `ae46f18b2402486da166c1525921e93a` | - |
| `M11` | `M11 - Persetujuan HITL & Meteran Budget` | `e0a2edad34de44ed8ba2aa50d538b42b` | `M11-persetujuan-hitl.png` |
| `M13` | `M13 - 0 Singgahan & Saran Budget Guard` | `b5bead9646c5433d8a208cbfce7ea430` | - |
| `M15` | `M15 - Navigasi Aktif Mode Gelap & Simulasi GPS` | `faced3dd3ac14470b54995e3d724a4d0` | `M15-navigasi-gelap.png` |
| `M16` | `M16 - Deteksi Keluar Jalur (Reroute HITL Gate)` | `6be5957335ac43049fc7069b0c16c068` | `M16-keluar-jalur.png` |
| `M17_M18` | `M17_M18 - Tiba & Laporan Rute Kamu` | `ee60b4e1b4644d9f84732c33c0a70d1e` | `M17_M18-tiba-laporan.png` |
| `S1_S5` | `S1_S5 - Social Feed & Share Lokasi` | `b14b606099a64ec3bf3f224a67811eb7` | `S1_S5-social-feed.png` |
| `S4` | `S4 - Tambah Teman (@username & QR)` | `4690aa1703cb4932aa5d1c2a4064a243` | - |
| `J1_J3` | `J1_J3 - Jurnal Perjalanan & Statistik` | `3f1578f90acc40b59860fa9303cc50de` | `J1_J3-jurnal.png` |
| `A1_A4` | `A1_A4 - Akun, Profil & Cahaya Ambient` | `fb49f516257e426e8ab211bfd25b5d81` | `A1_A4-akun-ambient.png` |
| `A5_A9` | `A5_A9 - Privasi, Lisensi AI & Admin Moderasi` | `6b556be54b814499a291c03957d0475d` | - |

## Catatan Inspeksi Visual (Sebelum Implementasi React Native)
- Pada hasil render `M1-home-peta.png`, ikon chip `Tanya Albird` tergambarkan memakai ikon kilau/bintang; di kode React Native wajib memakai ikon kompas/mikrofon polos (aturan anti-slop `R-04`), dan atribusi `© OpenStreetMap · OpenFreeMap` selalu ditempatkan jelas di sudut kanan bawah area peta bebas.
- Pada `M11-persetujuan-hitl.png`, teks `opening_hours` pada kode React Native tetap mempertahankan tanda hubung `-` verbatim dari OSM (`Mo-Su 06:00-22:00`), bukan en-dash.
