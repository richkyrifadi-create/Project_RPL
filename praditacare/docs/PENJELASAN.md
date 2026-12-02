# PraditaCare: Log Menjalankan, Error, dan Perbaikan

Catatan jujur soal proses: tugas meminta Gemini untuk generate kode. Kode di repositori ini dibuat oleh Claude (bukan Gemini) langsung dari `ARCHITECTURE.md`, lalu dijalankan, diuji, dan diperbaiki. Proses studi struktur, menjalankan, mencari penyebab error, memperbaiki, dan menguji ulang tetap dilakukan dan dicatat di bagian akhir.

## Arsitektur, komponen, dan alur data

Penjelasan struktur folder, alur request dari web sampai database, alasan setiap keputusan arsitektur, isi tiap komponen, dan aturan privasi sudah disatukan di [`ARSITEKTUR.md`](ARSITEKTUR.md) agar tidak ada dua versi yang berbeda. Dokumen ini sekarang hanya berisi log menjalankan, error, dan perbaikan.

## Log menjalankan, error, dan perbaikan

| # | Gejala / masalah | Penyebab | Perbaikan |
| --- | --- | --- | --- |
| 1 | `docker compose up` tidak bisa dipakai di lingkungan uji | Docker client ada tetapi daemon tidak berjalan | Memasang MariaDB 10.11 (kompatibel MySQL) secara lokal, membuat database `praditacare` dan user root berpassword. `docker-compose.yml` tetap disediakan untuk dipakai di laptop. |
| 2 | Staf tidak punya cara mengisi dropdown "Petugas" | Spesifikasi membatasi `GET /api/users` hanya untuk Admin | Menambah `GET /api/tickets/:Id/assignees` (Staf, Admin) yang mengembalikan staf aktif di unit tiket. |
| 3 | Risiko nomor tiket kembar saat dua tiket dibuat bersamaan | Menghitung `COUNT(*)+1` tidak atomik | Tabel `TicketSequence` + `INSERT ... ON DUPLICATE KEY UPDATE LastNumber = LastNumber + 1` di dalam transaksi pembuatan tiket. |
| 4 | Form multipart mengirim `"true"` dan `"3"` sebagai string sehingga Zod menolak | `FormData` selalu string | Skema shared memakai `BooleanLike` (preprocess) dan `z.coerce.number()`. |
| 5 | File tetap tertinggal di `uploads/` ketika validasi gagal setelah upload | Multer menyimpan file sebelum handler berjalan | `ErrorHandler` menghapus `req.files` di setiap error. |
| 6 | Uji end-to-end: 1 dari 42 cek gagal ("riwayat 7 baris") | Ekspektasi di skrip uji salah; alurnya memang menghasilkan 8 baris (ada buka kembali lalu selesai lagi) | Membetulkan ekspektasi skrip uji menjadi 8; hasil akhir 42/42 lulus. |
| 7 | `prisma migrate reset` ditolak saat dijalankan agen AI | Prisma 6 memblokir reset database oleh agen tanpa persetujuan user | Tidak di-reset. Database dibiarkan apa adanya (data seed + 1 tiket hasil uji). Perintah `db:reset` tetap tersedia untuk dijalankan manual. |
| 8 | Setelah uji job auto-close, rata-rata penyelesaian di dashboard janggal | Saat menguji, `ResolvedAt` satu tiket dimundurkan 8 hari (lebih awal dari `CreatedAt`) | Mengembalikan `ResolvedAt` ke `CreatedAt + 20 jam`. Job terbukti menutup 1 tiket dan menulis history "Sistem". |

Hasil akhir yang sudah diverifikasi:
- `npm run build` sukses untuk shared, api, dan web (TypeScript strict, tanpa error).
- API berjalan, migration & seed sukses, 42 cek end-to-end lulus (login tiap peran, buat tiket + lampiran, tolak file .txt, hak akses, assign, transisi ilegal ditolak, komentar internal, balasan pelapor, resolve, buka kembali, feedback, rahasia/anonim, dashboard).
- UI tampil di desktop dan ponsel, tanpa error di console browser (lihat folder `screenshots/`).
