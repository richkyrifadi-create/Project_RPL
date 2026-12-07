# Review proyek Desember 2026: temuan bug, perbaikan, dan fitur kecil

Putaran review setelah audit pasca-deploy (#7-#21), P11 (#23), dan penataan arsitektur (#25). Bug yang sudah ditutup sebelumnya tidak diulang. Setiap temuan dicatat sebagai GitHub Issue berisi langkah reproduksi, perilaku salah vs benar, dan penyebab. Setiap issue diperbaiki dalam **satu commit** (`Fixes #n` / `Closes #n`) beserta unit test.

Tab Issues: https://github.com/richkyrifadi-create/Project_RPL/issues

## 1. Temuan bug dan perbaikannya

| Issue | Masalah | Area | Perbaikan | Bukti uji |
|---|---|---|---|---|
| #26 | Perubahan status bersamaan saling menimpa dan riwayat jadi ganda; feedback ganda berakhir 500 | backend | `ApplyStatusChange` memakai `updateMany` dengan syarat status lama (optimistic locking), 409 bila sudah berubah; feedback mengunci status dulu | `TicketService.test.ts`, verify-review B1 |
| #27 | Badge SLA "Berisiko" memakai SLA kategori terbaru, bukan SLA tiket | backend | `GetSlaStatus` memakai rentang `DueAt - CreatedAt` | `GetSlaStatus.test.ts`, verify-review B2 |
| #28 | Tiket bisa dipindah ke kategori yang unitnya nonaktif | validation | `CheckCategoryMove` (cek kategori + unit aktif), 422 | `TicketHandlingRules.test.ts`, verify-review B3 |
| #29 | Staf nonaktif/pindah unit tetap jadi petugas dan tetap bisa membuka tiket unit lama | security | `AssignmentReleaseReason`; tiket aktif dilepas + catatan internal, dalam satu transaksi | `TicketHandlingRules.test.ts`, verify-review B4 |
| #30 | Token login lama tetap berlaku setelah password diganti/direset | security | Kolom `User.PasswordChangedAt` (migrasi baru), `IsTokenRevoked` di `Authenticate`, token baru untuk sesi yang mengganti | `TokenRevocation.test.ts`, verify-review B5 |
| #31 | Tiket Saya: spinner tanpa akhir dan error lama tidak hilang | frontend | `setError(null)` saat memuat, `ErrorState` + "Coba lagi" | verify-ui #31, `ui-31-*.png` |
| #32 | Tiket Saya: filter kosong tampil "Belum ada tiket" | frontend | `MyTicketsEmptyState` + tombol "Tampilkan semua tiket" | `EmptyStateText.test.ts`, verify-ui #32 |
| #33 | Dropdown petugas/kategori menunjukkan nilai lain bila nilai tiket sudah nonaktif | frontend | `WithCurrentOption` menambah pilihan "(nonaktif)" | `SelectOptions.test.ts`, verify-ui #33 |
| #34 | Pesan "Perubahan berhasil disimpan" tidak pernah hilang | frontend | Dihapus saat tindakan baru, saat komentar dikirim, dan setelah 5 detik | verify-ui #34 |
| #35 | Ubah prioritas/petugas tidak tercatat padahal dialog bilang "tercatat" | backend | `PriorityChangeNote`, `AssigneeChangeNote` sebagai catatan internal | `TicketHandlingRules.test.ts`, verify-review B10, `ui-35-*.png` |
| #40 | Nama lokasi rawan di dashboard berbeda antara admin dan staf | backend | Pemecah seri memakai laporan paling awal, query diurutkan | `LocationHotspots.test.ts`, `verify-fitur-2.mjs` |

Issue #40 ditemukan saat menjalankan ulang skrip regresi lama: `verify-fitur-2.mjs` AC4 gagal karena hasil bergantung urutan baris dari MariaDB (bukan karena perubahan putaran ini).

## 2. Fitur kecil

| Issue | Fitur | Cara pakai | Bukti uji |
|---|---|---|---|
| #36 | Mahasiswa membatalkan tiket sendiri selama masih **Terbuka** | Detail tiket → "Batalkan Tiket" → isi alasan. Tiket menjadi Ditutup dengan catatan "Dibatalkan oleh pelapor: ...". Status SLA menjadi "Dibatalkan Pelapor" dan tidak dihitung di kepatuhan SLA maupun jumlah tiket selesai | `ReporterInteractionRules.test.ts`, `GetSlaStatus.test.ts`, verify-review F1, `ui-36-*.png` |
| #37 | Pencarian di Tiket Saya (nomor, judul, lokasi) | Kotak cari di atas filter status | `EmptyStateText.test.ts`, verify-ui #37, `ui-37-*.png` |
| #38 | Export CSV antrian untuk staf/admin | Antrian → "Export CSV" (mengikuti tab & filter, maks. 5.000 baris). Pemisah `;` + BOM agar rapi di Excel, aman dari formula injection, privasi anonim/rahasia tetap berlaku | `TicketCsv.test.ts`, verify-review F3, verify-ui #38, `contoh-export-antrian.csv` |
| #39 | Penghitung karakter judul & deskripsi | Form Buat Tiket: "n / maks karakter", merah bila kurang/lebih | `CharCount.test.ts`, verify-ui #39, `ui-39-*.png` |

Endpoint baru: `POST /api/tickets/:id/cancel` (mahasiswa, body `{ Note }`) dan `GET /api/tickets/export` (staf/admin, parameter sama dengan `GET /api/tickets`). `PUT /api/auth/password` kini juga mengembalikan `AccessToken` baru.

## 3. Cara menguji ulang

Dari folder `praditacare/`, database baru di-seed (`SEED_DEMO_DATA=true npm run db:seed`), `npm run dev:api` dan `npm run dev:web` jalan:

```bash
npm run db:deploy                                  # migrasi baru: kolom User.PasswordChangedAt
npm test                                           # 285 unit test (sebelumnya 242)
npm run typecheck && npm run build
node docs/review-desember/verify-review.mjs        # 27 cek API (bug B1-B10 + fitur F1, F3)
node docs/review-desember/verify-ui.cjs            # 16 cek browser + screenshot ke bukti/
```

## 4. Hasil (7 Desember 2026, folder `bukti/`)

- `01-sebelum-perbaikan-api.txt`: skrip yang sama dijalankan di `main` sebelum perbaikan, **3 PASS, 23 FAIL** (bug terbukti ada; termasuk feedback ganda yang menghasilkan 500).
- `02-sesudah-perbaikan-api.txt`: **27 PASS, 0 FAIL**.
- `03-verifikasi-ui.txt`: **16 PASS, 0 FAIL** + screenshot `ui-*.png`.
- `04-unit-test-semua.txt`: **285 unit test lulus** (41 file), termasuk aturan arsitektur di `tests/Arsitektur.test.ts`.
- `05-typecheck-build.txt`: typecheck dan build bersih.
- `06-regresi-semua-skrip.txt`: skrip putaran sebelumnya tetap lulus: e2e 42/42, user story 29/29, security 39/39, MVP final 20/20, fitur 1 13/13, fitur 2 13/13.

## 5. Catatan

- Setelah `git pull`, jalankan `npm ci` lalu `npm run db:deploy` (ada migrasi baru). Semua yang sedang login akan tetap login; hanya token yang terbit sebelum ganti/reset password yang ditolak.
- Perbandingan token memakai detik (`iat` JWT), jadi token lain yang terbit pada detik yang sama dengan ganti password masih berlaku. Ini batas yang wajar untuk JWT tanpa daftar sesi.
