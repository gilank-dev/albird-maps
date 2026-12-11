# Stitch Reference Export (`3015955218925319842`)

Ekspor layar referensi dari Google Stitch project [ReRoute Yogyakarta Navigation App](https://stitch.withgoogle.com/projects/3015955218925319842) (`DESIGN_V2`) sebagai acuan visual dan tata letak Albird Maps v2 ([DESIGN_BRIEF.md](../../docs/DESIGN_BRIEF.md)).

Catatan teknis ekspor: endpoint API Stitch project `3015955218925319842` mengembalikan kode HTML penuh (`htmlCode`) serta `thumbnailScreenshot` di metadata project; properti `screenshot` pada tiap screen node kosong dari API Stitch sehingga tidak ada PNG terpisah per layar pada ekspor project lama ini. Mockup gambar peta dan tempat tertanam langsung di dalam HTML terkait.

## Daftar File Ekspor (11 Layar)

| # | File HTML | Layar Stitch Asal | Peran di Albird Maps v2 |
|---|---|---|---|
| 1 | `01-onboarding-pilih-moda.html` | `1. Onboarding & Pilih Moda` (`node_16664532190401650920`) | Referensi onboarding & moda (O1, O2) |
| 2 | `02-maps-jelajah-sekitar.html` | `2. Maps & Jelajah Sekitar` (`node_18189954599804578421`) | Home peta penuh layar, bottom sheet "Di sekitarmu" (M1, M2) |
| 3 | `03-rencana-rute-moda.html` | `3. Rencana Rute & Moda` (`node_4178462090589667340`) | Rencana rute di atas peta & pilihan moda (M9, M14) |
| 4 | `04-izin-singgahan-ai-hitl.html` | `4. Izin Singgahan AI (HITL)` (`node_7232289551526011351`) | HITL ringkas satu baris & kartu singgahan (M11, M12) |
| 5 | `05-navigasi-aktif-live-trace.html` | `5. Navigasi Aktif & Live Trace` (`node_12810526386316581501`) | Navigasi aktif, banner belokan hijau, layar Tiba (M15, M18) |
| 6 | `06-social-lokal-umkm.html` | `6. Social Lokal & UMKM` (`node_2378960631037151520`) | Tab Social, feed & kondisi UMKM (S1, S4, S5) |
| 7 | `07-detail-umkm-ulasan.html` | `7. Detail UMKM & Ulasan` (`node_18142991009475198164`) | Kartu & detail tempat, jam buka, ulasan, laporkan (M5, S7) |
| 8 | `08-jurnal-perjalanan.html` | `8. Jurnal Perjalanan` (`node_11018917908265776464`) | Tab Jurnal: timeline, detail jejak, statistik grafik (J1, J2, J3) |
| 9 | `09-akun-profil-pengaturan.html` | `9. Akun (Profil & Pengaturan)` (`node_17117667943627889914`) | Tab Akun: profil Google, favorit, skor kontribusi (A1, A2) |
| 10 | `10-pengaturan-personalisasi.html` | `10. Pengaturan & Personalisasi` (`node_17439055434272702585`) | Tema, privasi & keamanan, bantuan, ekspor/hapus akun (A3-A8) |
| 11 | `11-lock-screen-live-activity.html` | `11. Lock Screen Live Activity` (`node_12323937981294357678`) | Notifikasi berjalan belokan berikutnya + ETA Android (M17) |
