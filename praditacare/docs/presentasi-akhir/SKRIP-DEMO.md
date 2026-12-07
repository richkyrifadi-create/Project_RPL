# Skrip Demo Langsung (poin 4)

Durasi sekitar 5 menit: alur utama 4 menit + kondisi gagal 1 menit.

## Persiapan (sebelum maju)

1. Nyalakan **XAMPP → MySQL**.
2. Di VS Code, terminal di folder `praditacare/`: `npm run dev`. Tunggu sampai web siap, buka **http://localhost:5173**.
3. Tiket hasil latihan tetap tersimpan dan tidak mengganggu demo. Kalau ingin data bersih: buat database kosong baru di phpMyAdmin (mis. `praditacare_demo`), ubah `DATABASE_URL` di `.env` ke database itu, lalu `npm run db:deploy` dan `npm run db:seed` (seed hanya mengisi database yang masih kosong).
4. Buka **dua jendela browser**: jendela A biasa (mahasiswa), jendela B incognito (staf). Jadi tidak perlu logout-login di depan kelas.
5. Siapkan cadangan: `demo.mp4` di root repo (2 menit 38 detik) dan screenshot di `docs/`.

| Peran | Email | Password |
|---|---|---|
| Mahasiswa (Budi Santoso) | `budi@student.pradita.ac.id` | `Pradita123!` |
| Staf IT (Agus Setiawan) | `staf.it@pradita.ac.id` | `Pradita123!` |
| Admin (opsional) | `admin@pradita.ac.id` | `Pradita123!` |

## A. Alur utama: mahasiswa melapor sampai tiket ditutup

| # | Lakukan | Katakan |
|---|---|---|
| 1 | Jendela A: login sebagai Budi. Klik **Buat Tiket**, pilih kategori **Wi-Fi & Jaringan**. | "Begitu kategori dipilih, sistem langsung menunjukkan tiket ini ke unit IT dengan batas waktu 8 jam." |
| 2 | Isi judul `Wi-Fi lantai 5 putus`, deskripsi satu kalimat lengkap, lokasi `Gedung A Lantai 5`, prioritas **Tinggi**. Klik **Kirim Tiket**. | "Tiket dapat nomor unik PC-2026-…, status Terbuka, dan badge SLA hijau artinya masih sesuai jadwal." |
| 3 | Jendela B: login sebagai staf IT. Buka **Antrian Tiket**, tab **Belum Ditugaskan**. | "Antrian diurutkan dari batas SLA terdekat, jadi staf tahu mana yang harus dikerjakan dulu." |
| 4 | Buka tiket Budi → ubah status ke **Diproses** → konfirmasi. Tulis komentar `Sedang kami cek access point-nya.` → Kirim. | "Karena Agus yang memproses, dia otomatis jadi petugas, dan waktu respons pertama tercatat untuk metrik SLA." |
| 5 | Ubah status ke **Selesai**, isi catatan `Access point sudah diganti.` → konfirmasi. | "Status Selesai wajib ada catatan, supaya mahasiswa tahu apa yang dikerjakan." |
| 6 | Jendela A: buka tiket yang sama (refresh). Pilih rating **5**, isi komentar, kirim. | "Setelah dinilai tiket otomatis Ditutup. Semua langkah tercatat di timeline, dan rating ini masuk dashboard unit IT." |
| 7 (opsional) | Login admin → **Dashboard**. | "Admin bisa melihat kepatuhan SLA dan rata-rata rating tiap unit." |

## B. Kondisi gagal: input tidak valid

| # | Lakukan | Katakan |
|---|---|---|
| 1 | Jendela A: **Buat Tiket**, pilih kategori **Kerusakan Fasilitas**. Isi judul dan deskripsi, **kosongkan Lokasi**, klik **Kirim Tiket**. | "Untuk kategori fasilitas, lokasi wajib, karena tanpa lokasi teknisi tidak tahu harus ke mana." |
| 2 | Tunjukkan pesan merah **"Lokasi wajib diisi untuk kategori ini"** di field Lokasi; tiket tidak terkirim. | "Aturannya ada di package shared, jadi API juga menolak dengan status 422 walaupun form diakali." |
| 3 (opsional) | Isi lokasi, kirim lagi: berhasil. | "Setelah data lengkap, tiket diterima." |

Bukti yang sudah ada kalau ditanya atau kalau demo gagal:

- Screenshot kondisi gagal: `docs/mvp-v1/bukti/fitur1-01-lokasi-wajib-error.png`, `docs/mvp-penyempurnaan/bukti/us4-rating-rendah-wajib-alasan.png`, `docs/mvp-penyempurnaan/bukti/us2-menunggu-pelapor-wajib-catatan.png`, `docs/mvp-final/bukti/ui-01-buat-tiket-gagal-muat.png`.
- Respons API untuk input tidak valid: `docs/mvp-final/bukti/uji-input-tidak-valid-curl.txt`.
- Video alur lengkap: `demo.mp4` di root repo.

## Kalau ada masalah saat demo

| Gejala | Penanganan cepat |
|---|---|
| Halaman login muncul error koneksi | MySQL di XAMPP belum nyala; Start, lalu refresh. |
| Port 5173/4000 sudah dipakai | Tutup terminal `npm run dev` lama, jalankan lagi. |
| Waktu habis | Lompat ke langkah 6 memakai tiket contoh yang sudah berstatus Selesai, atau putar `demo.mp4`. |
