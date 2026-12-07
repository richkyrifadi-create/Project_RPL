# UAT PraditaCare: kerangka, skenario, dan cara teman mencoba (poin 5)

Status: **belum dilakukan oleh pengguna lain**. Bagian bertanda `[ ]` diisi Richky setelah teman/dosen mencoba. Jangan diisi dengan nama atau hasil karangan.

## 1. Cara teman mencoba aplikasi

Aplikasi belum online permanen, jadi ada dua pilihan.

### Opsi A (paling cepat): laptop Richky, dibuka dari HP/laptop teman di Wi-Fi yang sama

1. Nyalakan **XAMPP → MySQL**.
2. Terminal 1 di folder `praditacare/`:
   ```bash
   npm run build:shared
   npm run dev:api
   ```
3. Terminal 2 di folder `praditacare/`:
   ```bash
   npm run dev -w @praditacare/web -- --host
   ```
   Vite akan menampilkan dua alamat, misalnya `Local: http://localhost:5173/` dan `Network: http://192.168.1.23:5173/`.
4. Teman membuka alamat **Network** itu di HP/laptopnya, lalu login dengan akun di tabel bagian 2.

Hal yang perlu diperhatikan:

- **Firewall Windows:** saat pertama kali, Windows menanyakan izin untuk Node.js; pilih **Private networks** → Allow. Kalau terlanjur ditolak, buka PowerShell sebagai Administrator:
  `netsh advfirewall firewall add rule name="PraditaCare 5173" dir=in action=allow protocol=TCP localport=5173 profile=private`
- **Wi-Fi kampus** sering memblokir koneksi antar perangkat. Kalau alamat Network tidak bisa dibuka, pakai **hotspot HP** dan sambungkan laptop serta perangkat teman ke hotspot itu.
- **CORS tidak perlu diubah**: perangkat teman hanya bicara ke Vite (port 5173), dan Vite yang meneruskan `/api` ke API di laptop. Port 4000 tidak perlu dibuka.
- Jangan pakai mode production (`npm start`) untuk cara ini: di mode itu browser meminta HTTPS, sehingga dibuka lewat `http://192.168…` tampilannya bisa rusak.

### Opsi B: online di VM Azure (kredit Azure for Students)

Paket deploy sudah siap: Docker Compose (MariaDB + app + Nginx HTTPS) di `https://<ip-vm>/praditacare`. Ikuti [`docs/deployment/DEPLOY-VPS.md`](../deployment/DEPLOY-VPS.md) (VM Ubuntu 24.04, buka port 22/80/443). Kelebihannya penguji bisa mencoba dari mana saja tanpa laptop Richky menyala. Karena sertifikatnya self-signed, browser penguji akan menampilkan peringatan; klik Advanced → lanjutkan.

## 2. Akun untuk penguji

Semua password: `Pradita123!`

| Peran | Email |
|---|---|
| Mahasiswa | `budi@student.pradita.ac.id`, `siti@student.pradita.ac.id`, `andi@student.pradita.ac.id` |
| Staf IT | `staf.it@pradita.ac.id` |
| Staf Sarana Prasarana | `staf.sarpras@pradita.ac.id` |
| Admin | `admin@pradita.ac.id` |

## 3. Skenario uji

Penguji mengerjakan tanpa dibantu; Richky hanya mengamati dan mencatat di mana penguji bingung.

| Kode | Peran | Tugas untuk penguji | Hasil yang diharapkan |
|---|---|---|---|
| S1 | Mahasiswa | Laporkan Wi-Fi yang putus di gedung tertentu. | Tiket terkirim, ada nomor PC-2026-…, unit IT, status Terbuka. |
| S2 | Mahasiswa | Laporkan kursi rusak tanpa mengisi lokasi. | Ditolak dengan pesan "Lokasi wajib diisi untuk kategori ini"; setelah lokasi diisi, terkirim. |
| S3 | Staf IT | Ambil tiket dari antrian Belum Ditugaskan dan mulai proses. | Status Diproses, petugas otomatis terisi. |
| S4 | Staf IT | Minta info tambahan ke pelapor, lalu selesaikan tiket. | Menunggu Pelapor dan Selesai wajib catatan; pelapor melihat catatan di timeline. |
| S5 | Mahasiswa | Beri penilaian untuk tiket yang selesai; coba rating 1 tanpa alasan. | Rating 1 tanpa alasan ditolak; rating dengan alasan menutup tiket. |
| S6 | Admin | Lihat unit mana yang paling banyak terlambat, lalu tambah satu kategori baru. | Dashboard menampilkan per unit; kategori baru muncul di form Buat Tiket. |

## 4. Rekap penguji (isi setelah UAT)

| Penguji | Peran | Tanggal | Perangkat | Skenario | Berhasil tanpa bantuan? | Skor kemudahan (1–5) |
|---|---|---|---|---|---|---|
| [ ] | Mahasiswa | [ ] | [HP/laptop] | S1, S2, S5 | [ ] | [ ] |
| [ ] | Staf IT | [ ] | [ ] | S3, S4 | [ ] | [ ] |
| [ ] | Admin | [ ] | [ ] | S6 | [ ] | [ ] |
| Richky | Semua peran | Nov–Des 2026 | Laptop | S1–S6 + skrip uji otomatis | Ya | – |

## 5. Formulir masukan untuk tiap penguji

1. Skenario mana yang berhasil, mana yang gagal?
2. Bagian mana yang membingungkan atau butuh waktu lama?
3. Pesan error mana yang tidak jelas?
4. Kalau aplikasi ini dipakai di kampus, apa satu hal yang paling ingin kamu ubah?
5. Skor kemudahan 1–5.

## 6. Temuan dan tindak lanjut (isi setelah UAT)

| # | Temuan dari penguji | Dampak bagi pengguna | Tindak lanjut | Status |
|---|---|---|---|---|
| U1 | [ ] | [ ] | [diperbaiki di commit/issue … / dicatat untuk versi berikut] | [Selesai/Terbuka] |

Untuk slide 12: pilih satu temuan paling penting. Kalau sudah diperbaiki, sebutkan issue/commit-nya. Kalau masih terbuka, jelaskan dampaknya bagi pengguna (siapa yang terganggu dan seberapa sering) dan rencana perbaikannya.

## 7. Temuan dari pengujian internal yang sudah ada

Dipakai di slide 12 sebagai temuan penting sampai UAT teman tersedia.

- **Issue #26**: dua perubahan status bersamaan sama-sama tersimpan (riwayat ganda), dan rating yang dikirim dua kali berakhir error 500. Tindak lanjut: optimistic locking, yang kalah mendapat 409 "Status tiket sudah berubah. Muat ulang halaman lalu coba lagi." Bukti cek B1: sebelum 4 dari 5 gagal, sesudah 5/5 lulus (`docs/review-desember/bukti/01-…` dan `02-…`).
- Daftar lengkap 26 bug yang ditemukan dan diperbaiki: `docs/perbaikan-bug-deploy/README.md` (#7–#21), `docs/p11/README.md` (#23), `docs/review-desember/README.md` (#26–#40).
