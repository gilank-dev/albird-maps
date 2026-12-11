# Brief Desain Albird Maps v2 (untuk Antigravity)

Tujuan: mengganti `DESIGN.md` v1 (satu alur, tanpa navigasi bawah) dengan `DESIGN.md` v2 yang mengikuti skema awal Gilank. Setelah `DESIGN.md` v2 disetujui Gilank, brief ini berhenti berlaku dan `DESIGN.md` menjadi sumber kebenaran visual.

Dibuat 11 Des 2026 dari `IMPLEMENTATION_PLAN.md` revisi 3.

## 1. Rujukan wajib
1. **Google Stitch project `3015955218925319842`** (UI kit 11 layar ReRoute). Ini contoh tampilan yang diinginkan. Sudah diekspor ke `design/stitch/` (11 HTML). Ikuti tata letak dan gayanya, tetapi terapkan tabel "Pencocokan dengan ekspor Stitch" di `IMPLEMENTATION_PLAN.md` bagian 1 (rating Google Maps diganti rating komunitas, tanpa klaim booking, batas dalam menit, tanpa moda Transit, nama contoh sintetis).
2. **Sketsa papan tulis `scratch.png`** di root workspace: alur layar (welcome, main page, login blur), fitur per tab, dan tangkapan layar referensi navigasi gelap gaya Google Maps serta layar "Mau ke mana, Gilang?" dengan chip kategori.
3. **Maskot dan ikon:** `assets/mascot/mascot-reference.jpg`, `assets/mascot/app-icon-reference.jpg`.
4. **Temuan audit desain v1:** `anti-slop/audit-001-2026-12-11.md`. Semua temuan HIGH (aritmetika menit, chip terpotong, target sentuh, fokus, teks debug di peta) tidak boleh terulang.

## 2. Karakter visual
- Terasa seperti app peta harian yang hidup, bukan form. Peta selalu menjadi latar di tab Maps.
- Perilaku dan tata letak bergaya Google Maps (kolom cari mengambang, chip kategori, bottom sheet bertingkat, kartu tempat, navigasi gelap dengan banner belokan hijau), dengan identitas Albird sendiri lewat warna, maskot, dan bentuk pin.
- Palet: dasar hangat dari UI kit Stitch ReRoute (krem, hijau tua, terakota, cokelat gelap) dipadukan aksen merah Albird. Tombol utama dengan teks putih tetap memakai merah tua berkontras tinggi (`#C92A25` atau setara), bukan `#FF4F4A`.
- **Cahaya ambient:** tema berubah halus menurut waktu (pagi, siang, sore, malam) dengan modifier hujan dari data cuaca. Pengguna bisa memilih Otomatis, Terang, atau Gelap.
- **Navigasi selalu gelap** agar kontras di jalan.
- Maskot Albird muncul hanya di momen bermakna: welcome, agen bekerja, penolakan guard, tiba, state kosong, dan error.
- Bahasa Indonesia lugas, tanpa em dash, tanpa emoji, tanpa istilah pemasaran AI.

## 3. Aturan wajib (dari aturan lomba dan aksesibilitas)
- Target sentuh minimal 48 x 48 dp. Teks minimal 12 sp; isi utama 14 sampai 16 sp.
- Kontras WCAG AA untuk semua teks.
- Atribusi peta "© OpenStreetMap · OpenFreeMap" selalu terlihat di peta.
- Semua contoh data di layar fiktif: nama orang, posting, ulasan, foto, dan tempat memakai nama sintetis (contoh: `Albird Demo`, `Bubur Ayam Pak Contoh`, `SPBU Contoh 34.000`). Tidak ada wajah atau koordinat rumah nyata.
- Angka di mockup harus benar secara aritmetika (tambahan rute + waktu mampir = total; total tidak melebihi batas).
- Jam buka: tampil apa adanya dari data, atau label "Jam buka belum terverifikasi".
- Jangan menampilkan label "Google Maps" pada rating atau ulasan, klaim pemesanan/booking, atau total belanja. App tidak punya data itu.

## 4. Struktur dan daftar layar
Navigasi bawah 4 tab: **Maps | Social | Jurnal | Akun** (tab Akun memakai foto profil Google bulat).

### Onboarding (sekali)
| # | Layar | Isi utama |
|---|---|---|
| O1 | Welcome animasi | Albird terbang masuk, logo Albird Maps, tagline "Mampir tanpa telat.", kredit tim. |
| O2 | Perkenalan (2 sampai 3 slide, bisa dilewati) | Mampir tanpa telat; AI mengusulkan, kamu memutuskan; komunitas berbagi kondisi tempat. |
| O3 | Masuk dengan Google | Latar peta blur (sesuai sketsa "Blur form login"), tombol Google resmi, tautan Syarat dan Privasi. |
| O4 | Login gagal | Pesan jelas, "Coba lagi", dan tautan kecil "Masuk dengan kode demo juri". |
| O5 | Syarat & Privasi | Ringkasan poin penting, centang wajib, tombol lanjut. |
| O6 | Telemetri | Pilihan bantu tingkatkan app (default mati), penjelasan data apa yang dikirim. |
| O7 | Izin lokasi | Penjelasan kenapa, tombol izinkan, alternatif pilih lokasi di peta. |

### Maps
| # | Layar | Isi utama |
|---|---|---|
| M1 | Home peta | Kolom cari "Mau ke mana, {nama}?", chip kategori (Sarapan, Bensin, ATM, Apotek, Ngopi, Tanya Albird), pil cuaca, tombol lokasi saya, bottom sheet peek "Di sekitarmu". |
| M2 | Bottom sheet setengah/penuh | Riwayat tujuan, Rumah/Kantor, tempat sekitar dengan rating dan jarak. |
| M3 | Pencarian | Hasil geocode, riwayat, tempat tersimpan. |
| M4 | Kartu pratinjau tempat | Pil mengambang di atas peta: nama, kategori, jarak, rating, status jam buka. |
| M5 | Detail tempat | Foto, jam buka, ulasan, laporan kondisi terbaru ("RAMAI, 20 mnt lalu"), tombol Rute ke sini, Jadikan singgahan, Simpan, Tulis ulasan, Laporkan kondisi. |
| M6 | Tanya Albird (chat) | Gelembung chat, tombol mikrofon besar, kartu hasil tool (tempat, cuaca, kandidat tujuan yang harus diketuk untuk dikunci). |
| M7 | Tanya Albird mendengarkan | State suara aktif, transkrip berjalan. |
| M8 | Permintaan ditolak guardrail | Pesan sopan dengan alasan, maskot waspada. |
| M9 | Rencana (bottom sheet) | Tujuan terkunci (chip gembok), moda, chip budget, niat, tombol "Susun Rute Singgah". |
| M10 | Albird lagi nyari | Audit log hidup di bottom sheet, maskot mencari, baris penolakan guard berwarna, timer, batal. |
| M11 | Setuju sama rutenya? | Peta rute dasar (abu-abu putus-putus) vs usulan (solid), pin bernomor, Meteran Budget, kartu singgahan dengan rating komunitas, HITL ringkas satu baris yang bisa diperluas, Setujui / Tolak & Revisi. |
| M12 | Tolak & Revisi | Chip catatan cepat + teks. |
| M13 | 0 singgahan | Saran naikkan budget dengan angka dari server, atau lanjut rute dasar. |
| M14 | Pilihan rute | Tercepat vs Terpendek dengan durasi dan jarak. |
| M15 | Navigasi (gelap) | Banner belokan hijau, ETA dan sisa jarak, progres singgahan, simulasi GPS 1x/5x/15x. |
| M16 | Keluar jalur | Banner reroute non-destruktif: Susun Rute Ulang / Abaikan. |
| M17 | Notifikasi berjalan | Tampilan notifikasi Android: belokan berikutnya + ETA. |
| M18 | Tiba | Laporan Rute Kamu (telat vs budget, singgahan, jarak), simpan ke Jurnal, ajakan tulis ulasan. |

### Social
| # | Layar | Isi utama |
|---|---|---|
| S0 | UMKM Lokal (sub-tab default) | Direktori usaha lokal sekitar (rujukan Stitch layar 06): chip kategori, kartu tempat dengan rating komunitas, kutipan ulasan, jarak dari jalur, state kosong. |
| S1 | Feed (sub-tab Teman) | Kartu posting (teks, foto, tag tempat atau rute), suka, komentar. |
| S2 | Buat posting | Teks, foto, tag tempat/rute, peringatan konten. |
| S3 | Detail posting | Komentar, laporkan. |
| S4 | Teman | Daftar teman, permintaan masuk, cari `@username`, kode QR saya, pindai QR. |
| S5 | Share lokasi | Pilih teman, durasi 10 mnt / 30 mnt / 24 jam, status aktif, hentikan. |
| S6 | Teman di peta | Pin teman yang sedang berbagi lokasi dengan ETA. |
| S7 | Tulis ulasan / laporkan kondisi | Rating bintang, teks, foto; jenis laporan TUTUP, STOK HABIS, RAMAI, INFO SALAH. |

### Jurnal
| # | Layar | Isi utama |
|---|---|---|
| J1 | Timeline | Perjalanan per tanggal dengan peta kecil, jarak, telat vs budget. |
| J2 | Detail perjalanan | Peta jejak, singgahan, catatan, ekspor GPX. |
| J3 | Statistik | Grafik per hari/minggu/bulan/tahun: km, jumlah perjalanan, menit yang tetap dalam budget. |
| J4 | Kosong | Maskot + ajakan membuat perjalanan pertama. |

### Akun
| # | Layar | Isi utama |
|---|---|---|
| A1 | Profil | Foto dan nama Google, `@username`, skor kontribusi, ringkasan statistik. |
| A2 | Tempat & rute favorit | Rumah, Kantor, tempat tersimpan, rute favorit. |
| A3 | Preferensi | Moda default, budget default, suara, satuan. |
| A4 | Tema | Otomatis (ikut waktu), Terang, Gelap, pratinjau cahaya ambient. |
| A5 | Privasi & keamanan | Telemetri, pengaturan share lokasi, sesi aktif, ekspor data, hapus akun (dengan konfirmasi). |
| A6 | Bantuan | Docs, FAQ, Support. |
| A7 | Feedback | Form singkat. |
| A8 | Tentang | Versi, tim, lisensi pihak ketiga, deklarasi penggunaan AI. |
| A9 | Admin (hanya admin) | Antrean moderasi, penolakan guardrail, tindakan sembunyikan. |

## 5. State yang harus digambar untuk setiap layar data
Kosong, memuat (skeleton, bukan spinner kosong), error dengan tindakan ("Coba Lagi" atau "Ubah Rencana"), dan offline.

## 6. Keluaran yang diminta dari Antigravity
1. `design/stitch/` berisi ekspor layar Stitch `3015955218925319842`.
2. Layar Stitch baru untuk daftar di bagian 4 yang belum ada.
3. `DESIGN.md` v2: token warna terang dan gelap, varian ambient, tipografi, komponen (bottom sheet, kartu tempat, chip, navigasi bawah, banner navigasi, gelembung chat, kartu posting), gerak, dan pantangan.
4. Aset: pose maskot (diam, mencari, waspada, senang, bingung) sebagai PNG transparan atau SVG, pin Albird, ikon tab.
