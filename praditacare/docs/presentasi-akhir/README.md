# Presentasi Proyek Akhir RPL: PraditaCare

Materi presentasi akhir mata kuliah Rekayasa Perangkat Lunak, mengikuti 5 poin dari dosen.

- **Slide deck (14 slide):** https://claude.ai/artifact/5siC3znKhmjagGdBmfmt8D (bisa diunduh sebagai PowerPoint atau PDF dari menu Share › Export).
- **Diagram arsitektur (poin 3):** [`diagram-arsitektur.svg`](diagram-arsitektur.svg) / [`diagram-arsitektur.png`](diagram-arsitektur.png)
- **Skrip demo langsung (poin 4):** [`SKRIP-DEMO.md`](SKRIP-DEMO.md)
- **Kerangka UAT + cara teman mencoba aplikasi (poin 5):** [`UAT.md`](UAT.md)

| Poin dosen | Slide |
|---|---|
| 1. Masalah dan pengguna sasaran | 2–3 |
| 2. Fitur yang selesai vs target awal | 4–6 |
| 3. Arsitektur aplikasi (satu diagram) | 7 |
| 4. Demo langsung (alur utama + kondisi gagal) | 8–9 |
| 5. Pengujian dan UAT | 10–13 |

> **Belum selesai, diisi Richky:** bagian bertanda `[ ]` di slide 11 (UAT) dan 12 (temuan dari UAT). Jangan isi dengan nama atau hasil karangan; kalau UAT belum sempat dilakukan, sampaikan jujur bahwa pengujian baru oleh pengembang dan skrip otomatis.

## Sumber angka di slide

| Angka | Sumber |
|---|---|
| 285 unit test | `docs/review-desember/bukti/04-unit-test-semua.txt` |
| e2e 42/42, security 39/39 | `docs/review-desember/bukti/06-regresi-semua-skrip.txt` |
| cek browser 16/16 | `docs/review-desember/bukti/03-verifikasi-ui.txt` |
| 26 bug diperbaiki | 14 dari audit #7–#21 (`docs/perbaikan-bug-deploy/`), #23 (`docs/p11/`), 11 dari #26–#35 dan #40 (`docs/review-desember/`) |
| Temuan #26 (4 dari 5 cek gagal → 5/5) | cek B1 di `docs/review-desember/bukti/01-sebelum-perbaikan-api.txt` dan `02-sesudah-perbaikan-api.txt` |
| Target awal | `Dok_Arsitektur.md` (root repo) dan `docs/mvp-penyempurnaan/USER-STORIES.md` |
| CI menolak build bila test gagal / < 200 | `docs/p11/README.md`, `.github/workflows/praditacare-ci-cd.yml` |

## Catatan pembicara per slide

### Slide 1. PraditaCare

_Proyek Akhir · Rekayasa Perangkat Lunak_

Selamat pagi/siang. Saya Richky, akan mempresentasikan proyek akhir RPL saya: PraditaCare, aplikasi web untuk layanan bantuan dan pengaduan mahasiswa Pradita. Urutannya mengikuti 5 poin: masalah dan pengguna, fitur yang selesai, arsitektur, demo langsung, lalu pengujian dan UAT. (Sesuaikan nama, NIM, dan nama dosen di slide ini bila perlu.)

### Slide 2. Keluhan mahasiswa tersebar dan tidak bisa dilacak

_1 · Masalah_

Masalah nyatanya: kalau mahasiswa punya keluhan, misalnya AC kelas mati, Wi-Fi putus, atau pertanyaan beasiswa, laporannya masuk lewat banyak jalur: chat ke dosen, email, atau datang ke bagian yang belum tentu benar. Akibatnya laporan bisa hilang, mahasiswa tidak tahu statusnya, dan kampus tidak punya data unit mana yang lambat atau lokasi mana yang sering bermasalah. (Kalau punya contoh pengalaman pribadi atau teman, ceritakan satu di sini; lebih meyakinkan.)

### Slide 3. Satu tempat untuk tiga peran

_1 · Pengguna sasaran_

Penggunanya tiga peran. Mahasiswa: membuat laporan, laporannya otomatis diteruskan ke unit pemilik kategori, dan langsung tahu batas waktu penanganan. Bisa anonim, dan kategori Konseling bersifat rahasia. Staf unit, misalnya IT atau Sarana Prasarana: punya antrian yang diurutkan dari batas waktu terdekat. Admin: melihat dashboard kinerja tiap unit. Jadi aplikasi ini membantu dengan satu saluran resmi yang bisa dilacak dan diukur.

### Slide 4. Alur inti sudah berjalan dari lapor sampai dinilai

_2 · Fitur yang selesai_

Ini fitur inti yang sudah berjalan. Kiri, halaman Tiket Saya milik mahasiswa: nomor tiket, status, dan badge SLA (sesuai jadwal, berisiko, terlambat). Tengah, detail tiket dari sisi staf: ada panel Tindakan untuk ubah status, menugaskan petugas, ubah prioritas, dan pindah kategori, plus catatan internal yang tidak terlihat mahasiswa. Kanan, dashboard admin: total tiket, rata-rata respons, kepatuhan SLA, rating per unit. Semua screenshot diambil dari aplikasi yang berjalan, ada di folder docs repo.

### Slide 5. Semua target spesifikasi tercapai, plus tambahan

_2 · Target awal vs hasil akhir_

Ini perbandingan target awal dengan hasil. Target awal saya ambil dari dokumen spesifikasi arsitektur (Dok_Arsitektur.md) dan 5 user story. Semua target sudah jalan. Beberapa malah diperluas: lokasi wajib untuk kategori fasilitas, catatan wajib saat status Menunggu Pelapor, rating rendah wajib alasan, dan dashboard lokasi rawan. Satu yang belum: notifikasi email/push. Itu memang dari awal dinyatakan di luar versi pertama; sebagai gantinya ada penanda "Perlu tindakan" di navbar.

### Slide 6. Fitur ekstra dari review terakhir

_2 · Di luar target awal_

Ada juga hal yang tidak ada di target awal. Dari review terakhir Desember: mahasiswa bisa membatalkan tiket sendiri selama masih Terbuka, dan tiket batal tidak merusak angka SLA; pencarian di Tiket Saya; export CSV antrian untuk staf; dan penghitung karakter di form. Dari sisi proses: pipeline CI/CD di GitHub Actions yang menolak rilis kalau unit test gagal, serta paket deploy Docker dengan Nginx HTTPS.

### Slide 7. Dari layar ke database dalam satu alur

_3 · Arsitektur aplikasi_

Arsitekturnya: pengguna membuka antarmuka web React (apps/web). Setiap aksi dikirim sebagai request JSON ke /api. Saat deploy, request lewat Nginx dengan HTTPS dulu; saat lokal, Vite yang meneruskan ke API di port 4000. Di API Express ada 4 lapis: (1) cek token JWT dan peran, misalnya mahasiswa tidak boleh buka dashboard; (2) validasi input dengan Zod, jadi data salah ditolak sebelum menyentuh database; (3) route memanggil TicketService untuk aturan bisnis; (4) Prisma ORM yang menulis ke MariaDB/MySQL. Lampiran disimpan di folder uploads dan hanya bisa diunduh lewat API yang cek hak akses. Ada job auto-close tiap jam yang menutup tiket Selesai yang 7 hari tidak dinilai. Kotak atas, packages/shared, berisi skema dan aturan bisnis yang dipakai web dan API sekaligus, jadi aturannya cuma ditulis sekali. Saat deploy, Nginx, app, dan database jalan sebagai container Docker Compose.

### Slide 8. Mahasiswa melapor, staf menangani, mahasiswa menilai

_4 · Demo langsung · alur utama_

DEMO (sekitar 4 menit). Persiapan sebelum maju: XAMPP MySQL nyala, di folder praditacare jalankan `npm run dev`, buka http://localhost:5173. Password semua akun: Pradita123! Buka dua jendela browser (satu biasa, satu incognito) supaya tidak perlu logout-login: jendela A untuk Budi, jendela B untuk staf.
1) Jendela A, login budi@student.pradita.ac.id. Klik Buat Tiket, pilih kategori Wi-Fi & Jaringan. Katakan: "Begitu saya pilih kategori, sistem langsung bilang tiket ini ke unit IT dengan batas waktu 8 jam." Isi judul "Wi-Fi lantai 5 putus", deskripsi minimal kalimat lengkap, lokasi "Gedung A Lantai 5", prioritas Tinggi.
2) Kirim. Katakan: "Tiket dapat nomor unik dan status Terbuka, badge SLA hijau artinya masih sesuai jadwal."
3) Jendela B, login staf.it@pradita.ac.id (Agus Setiawan). Buka Antrian, tab Belum Ditugaskan. Katakan: "Antrian diurutkan dari batas SLA terdekat, jadi staf tahu mana yang harus dikerjakan dulu."
4) Buka tiket, ubah status ke Diproses, konfirmasi. Tulis komentar "Sedang kami cek access point-nya." Katakan: "Karena Agus yang memproses, dia otomatis jadi petugas, dan waktu respons pertama tercatat."
5) Ubah status ke Selesai, isi catatan "Access point sudah diganti." Katakan: "Selesai wajib ada catatan, supaya mahasiswa tahu apa yang dikerjakan."
6) Jendela A, refresh tiket. Beri rating 5 dan komentar. Katakan: "Setelah dinilai tiket Ditutup, dan rating ini masuk ke dashboard kinerja unit IT."
Opsional: login admin@pradita.ac.id, buka Dashboard, tunjukkan rating dan kepatuhan SLA.
Cadangan kalau laptop/DB bermasalah: putar demo.mp4 di root repo (2 menit 38 detik).

### Slide 9. Input tidak valid ditolak dengan jelas

_4 · Demo langsung · kondisi gagal_

KONDISI GAGAL (sekitar 1 menit). Di jendela Budi, buka Buat Tiket, pilih kategori Kerusakan Fasilitas (unit Sarana Prasarana). Isi judul dan deskripsi tapi kosongkan Lokasi, lalu Kirim Tiket. Katakan: "Untuk kategori fasilitas, lokasi wajib, karena tanpa lokasi teknisi tidak tahu harus ke mana. Aplikasi menolak dengan pesan merah tepat di field Lokasi, dan tiket tidak dibuat." Lalu isi lokasi dan tunjukkan sekarang bisa terkirim (opsional). Poin penting: aturan ini ada di package shared, jadi API juga menolak dengan status 422 walaupun orang mengakali form; buktinya di docs/mvp-final/bukti/uji-input-tidak-valid-curl.txt. Contoh lain kalau ditanya: staf mengubah ke Selesai tanpa catatan ditolak, rating 1-2 tanpa alasan ditolak (screenshot docs/mvp-penyempurnaan/bukti/us4-rating-rendah-wajib-alasan.png).

### Slide 10. Setiap fitur punya bukti uji otomatis

_5 · Pengujian_

Sebelum diuji orang lain, aplikasinya saya uji berlapis. 285 unit test untuk aturan bisnis 5 user story, validasi, dan aturan arsitektur folder. Skrip end-to-end menjalankan alur lengkap lewat API: 42 cek lulus. Ada juga 16 cek browser dengan Playwright dan 39 uji keamanan, misalnya mahasiswa mencoba membuka tiket orang lain atau mengunggah file .exe. Dari audit, total 26 bug nyata dicatat sebagai GitHub Issue dengan langkah reproduksi, lalu diperbaiki satu commit per issue. Terakhir, pipeline CI/CD di GitHub Actions: kalau ada test gagal, build dan deploy otomatis berhenti. Semua log ada di folder bukti di repo.

### Slide 11. Uji oleh pengguna nyata

_5 · UAT · siapa dan skenario apa_

[ISI SETELAH UAT] Sebutkan siapa yang mencoba, perannya, dan kapan. Saran: minimal 3 orang, satu orang per peran, dan masing-masing mengikuti lembar skenario S1-S6 di docs/presentasi-akhir/UAT.md tanpa dibantu, lalu mengisi formulir masukan (berhasil/tidak, bagian yang membingungkan, skor kemudahan 1-5). Cara agar teman bisa mencoba tanpa server: jalankan di laptop dan buka dari HP di Wi-Fi yang sama, langkahnya di UAT.md bagian "Cara teman mencoba". Kalimat contoh: "Aplikasi ini dicoba oleh tiga teman: [nama] sebagai mahasiswa, [nama] sebagai staf IT, [nama] sebagai admin, pada [tanggal]. Mereka mengikuti enam skenario..." Jangan mengarang nama atau hasil; kalau belum sempat, katakan jujur bahwa UAT baru dilakukan oleh pengembang dan skrip otomatis.

### Slide 12. Dua staf menekan tombol bersamaan

_5 · Temuan penting dan tindak lanjut_

Temuan penting yang saya pilih: Issue #26. Kalau dua staf membuka tiket yang sama lalu menekan ubah status hampir bersamaan, dua-duanya tersimpan, sehingga riwayat tiket ganda dan membingungkan mahasiswa. Kasus serupa: mahasiswa menekan kirim rating dua kali, server error 500. Tindak lanjutnya: perubahan status hanya disimpan bila status di database masih sama dengan yang dilihat staf (optimistic locking). Yang kalah dapat pesan untuk memuat ulang. Buktinya skrip verifikasi review Desember, cek B1: sebelum perbaikan 4 dari 5 cek gagal (dua klik sama-sama berhasil, riwayat tercatat 2 kali, rating ganda error 500); sesudah perbaikan 5/5 lulus, satu klik berhasil dan satu dapat 409. Bukti: docs/review-desember/bukti/01-sebelum-perbaikan-api.txt dan 02-sesudah-perbaikan-api.txt. [Setelah UAT: tambahkan satu temuan dari teman, misalnya bagian yang membingungkan, dan apa yang kamu ubah.]

### Slide 13. Batasan saat ini dan dampaknya bagi pengguna

_5 · Yang masih terbuka_

Semua issue bug di GitHub sudah tertutup, tapi ada batasan yang perlu jujur saya sampaikan. Pertama, aplikasi belum online permanen, jadi mahasiswa belum bisa membukanya dari mana saja; paket deploy Docker dan Nginx sudah siap dan tinggal dijalankan di VM Azure. Kedua, belum ada notifikasi email, jadi mahasiswa harus membuka aplikasi untuk melihat balasan; sementara ada penanda Perlu tindakan di navbar. Ketiga, belum ada lupa password mandiri, jadi harus lewat admin. (Kalau UAT teman menemukan hal yang belum sempat diperbaiki, tambahkan di sini beserta dampaknya.)

### Slide 14. Terima kasih

_Penutup_

Ringkasnya: masalahnya keluhan mahasiswa yang tercecer; PraditaCare memberi satu saluran yang bisa dilacak, dikerjakan sesuai SLA, dan diukur. Semua target spesifikasi tercapai, diuji dengan 285 unit test dan skrip end-to-end. Terima kasih, saya buka sesi tanya jawab.
