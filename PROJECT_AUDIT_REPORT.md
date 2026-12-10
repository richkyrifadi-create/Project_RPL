# PROJECT AUDIT REPORT: PraditaCare

Audit menyeluruh (fungsional, frontend, backend, database, keamanan, performa, kualitas kode) yang dilakukan pada 10 Desember 2026 terhadap commit `3950b10` (main). Semua temuan dicatat sebagai GitHub Issue **#45 sampai #55**, diperbaiki satu commit per issue, lalu diuji ulang. Skrip dan bukti pengujian ada di [`praditacare/docs/audit-menyeluruh/`](praditacare/docs/audit-menyeluruh/).

Audit ini melanjutkan putaran sebelumnya (issue #7-#21, #23, #26-#40). Temuan lama tidak diulang; bagian 12 menjelaskan area yang diperiksa ulang dan memang sudah aman.

---

## 1. Project Overview

PraditaCare adalah aplikasi layanan bantuan dan pengaduan mahasiswa Universitas Pradita. Mahasiswa membuat tiket (boleh anonim, kategori tertentu bersifat rahasia), staf unit memproses tiket sesuai alur status dan SLA, admin mengelola unit, kategori, user, dan memantau dashboard.

Alur utama dari awal sampai akhir:

1. Login (JWT) → diarahkan sesuai peran (Mahasiswa: Tiket Saya, Staf: Antrian, Admin: Dashboard).
2. Mahasiswa membuat tiket + lampiran → nomor `PC-2026-000xxx`, batas SLA dihitung dari kategori.
3. Staf unit mengambil tiket (otomatis jadi petugas), mengubah status (Diproses, Menunggu Pelapor, Selesai, Ditolak), memberi komentar publik atau catatan internal, memindahkan kategori/unit, mengubah prioritas.
4. Mahasiswa membalas, membatalkan (selama Terbuka), membuka kembali (maks. 7 hari), atau memberi rating yang menutup tiket. Tiket Selesai tanpa rating ditutup otomatis oleh job.
5. Admin/staf melihat dashboard (SLA, rata-rata respons, lokasi rawan) dan mengekspor CSV antrian.

## 2. Technology Stack

| Lapisan | Teknologi |
| --- | --- |
| Bahasa | TypeScript 5.6 (strict) di seluruh proyek |
| Monorepo | npm workspaces: `packages/shared`, `apps/api`, `apps/web` |
| Backend | Node.js 22, Express 4, Zod 4, Prisma 6.19.3, bcryptjs, jsonwebtoken (HS256), multer, helmet, node-cron |
| Database | MySQL / MariaDB (diuji pada MariaDB 11.4; laptop pengembang memakai XAMPP MariaDB 10.4) |
| Frontend | React 18, React Router 7, Vite 6, Tailwind CSS 3 |
| Pengujian | Vitest 4 (unit test), Playwright/Chromium (UI), skrip Node `fetch` (API/E2E) |
| Deploy | Docker + Nginx (sub-path `/praditacare`), systemd, GitHub Actions CI/CD |

## 3. Project Structure

```
praditacare/
  packages/shared/   aturan bisnis murni, skema Zod, model JSON, util (dipakai API dan web)
  apps/api/          Express: routes/ -> services/ -> Prisma; middleware/, security/, jobs/, prisma/
  apps/web/          React: pages/, components/, auth/, api/Client.ts
  tests/             Arsitektur.test.ts (menjaga aturan layer)
  deploy/            docker-compose.prod.yml, nginx, systemd, skrip server
  docs/              ARSITEKTUR.md, bukti tiap putaran kerja
```

Struktur dan aturan layer di [`praditacare/docs/ARSITEKTUR.md`](praditacare/docs/ARSITEKTUR.md) **dipertahankan**. Perbaikan menambah file kecil pada layer yang sudah ada (mis. `services/MasterData.ts`, `rules/AccountRules.ts`) dan `tests/Arsitektur.test.ts` tetap lulus.

## 4. Total Bugs Found

**11 temuan baru** (semua diperbaiki dan diuji):

| Severity | Jumlah |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 5 |

Selain itu ada **7 catatan yang sengaja tidak diubah** (keputusan desain, butuh izin, atau perubahan besar). Lihat bagian 11.

## 5. Bug Classification

| Issue | Severity | Status | Verification |
| --- | --- | --- | --- |
| [#45](https://github.com/richkyrifadi-create/project_rpl/issues/45) Identitas pelapor anonim bocor lewat `UploadedById` lampiran | High | Fixed | Tested |
| [#46](https://github.com/richkyrifadi-create/project_rpl/issues/46) Pengguna otomatis logout saat server/database sementara mati | Medium | Fixed | Tested |
| [#47](https://github.com/richkyrifadi-create/project_rpl/issues/47) Staf dengan unit yang tidak ada menghasilkan error 500 | Medium | Fixed | Tested |
| [#48](https://github.com/richkyrifadi-create/project_rpl/issues/48) Pindah tiket ke unit lain: pesan "berhasil" dan "Tiket tidak ditemukan" bersamaan | Medium | Fixed | Tested |
| [#49](https://github.com/richkyrifadi-create/project_rpl/issues/49) Dashboard satu tanggal: rentang terbalik dan 0 data diam-diam | Medium | Fixed | Tested |
| [#55](https://github.com/richkyrifadi-create/project_rpl/issues/55) Dependensi `cross-spawn` critical advisory (command injection di Windows) | Medium | Fixed | Tested |
| [#50](https://github.com/richkyrifadi-create/project_rpl/issues/50) Dashboard memuat data dua kali | Low | Fixed | Tested |
| [#51](https://github.com/richkyrifadi-create/project_rpl/issues/51) Admin mereset password akun sendiri lalu ter-logout | Low | Fixed | Tested |
| [#52](https://github.com/richkyrifadi-create/project_rpl/issues/52) Tampilan meluber: filter Antrian (ponsel 360px) dan header admin (tablet 768px) | Low | Fixed | Tested |
| [#53](https://github.com/richkyrifadi-create/project_rpl/issues/53) Validasi parameter kurang (UnitId kategori, kata kunci user, kode unit) | Low | Fixed | Tested |
| [#54](https://github.com/richkyrifadi-create/project_rpl/issues/54) Kolom `Ticket.CreatedAt` belum ber-index | Low | Fixed | Tested |

Catatan severity #55: npm menandainya *critical*, tetapi di proyek ini paket hanya dipakai `dotenv-cli` untuk script pengembang (`db:deploy`, `db:seed`) dengan argumen tetap dari `package.json`, bukan input pengguna. Risiko nyata pada aplikasi: Medium.

## 6. Root Cause Analysis

| Issue | Lokasi (commit `3950b10`) | Penyebab utama | Dampak |
| --- | --- | --- | --- |
| #45 | `praditacare/apps/api/src/services/Mappers.ts:62` | `MapAttachment` menyalin `UploadedById` apa adanya; aturan anonim hanya diterapkan ke kolom pelapor dan penulis komentar. | Admin mencocokkan id dengan menu User dan tahu siapa pelapor anonim. Melanggar fitur inti US5 (privasi pelapor). |
| #46 | `praditacare/apps/web/src/auth/AuthContext.tsx:41` | `GET /auth/me` gagal karena apa pun (jaringan, 503 database) langsung menghapus token. | Gangguan sementara membuat semua pengguna yang me-refresh halaman keluar tanpa penjelasan dan harus login ulang. |
| #47 | `praditacare/apps/api/src/routes/UserRoutes.ts:52,67`, `middleware/ErrorHandler.ts:41` | Route user tidak memeriksa unit sebelum menyimpan; ErrorHandler hanya mengenali Prisma P2002, bukan P2003 (foreign key). | Input salah dijawab 500 dan tercatat sebagai error server. |
| #48 | `praditacare/apps/web/src/pages/TicketDetailPage.tsx:179` | Setelah aksi berhasil halaman selalu memuat ulang tiket, padahal staf unit asal sudah di luar cakupan tiket (404). | Pesan bertentangan dan tombol tindakan yang pasti gagal. |
| #49 | `praditacare/apps/api/src/routes/DashboardRoutes.ts:64` | Default `From` dihitung dari hari ini, bukan dari `To`; cek rentang terbalik (#15) hanya berlaku bila dua tanggal dikirim. | Dashboard menampilkan semua 0 tanpa penjelasan. |
| #50 | `praditacare/apps/web/src/pages/DashboardPage.tsx:36` | Tanggal default dari respons ditulis ke state input sehingga `useEffect` berjalan lagi. | Setiap buka dashboard = 2 query berat ke database. |
| #51 | `praditacare/apps/api/src/routes/UserRoutes.ts:95`, `apps/web/src/pages/AdminUsersPage.tsx:213` | Reset password tidak membedakan akun sendiri; reset mencabut semua token (#30) termasuk sesi admin itu. | Admin terlempar ke login; reset tanpa password lama. |
| #52 | `praditacare/apps/web/src/pages/StaffQueuePage.tsx:114`, `components/Layout.tsx:41,48,77` | Grid filter tanpa `grid-cols-1` melebar mengikuti input tanggal; menu admin 7 item tampil penuh mulai 768px. | Halaman bisa digeser ke samping, tombol Cari/Keluar terpotong. |
| #53 | `praditacare/apps/api/src/routes/CategoryRoutes.ts:16`, `packages/shared/src/validation/UserSchemas.ts:57`, `MasterSchemas.ts:5` | Query dibaca manual tanpa skema; kata kunci tanpa batas; kode unit tanpa pola. | Filter diabaikan diam-diam, query LIKE 5.000 karakter, kode unit berisi spasi/HTML tersimpan. |
| #54 | `praditacare/apps/api/prisma/schema.prisma:113` | Index hanya untuk UnitId+Status, ReporterId, AssigneeId, DueAt. | `ORDER BY CreatedAt` dan filter tanggal = full scan + filesort (`EXPLAIN`: `type ALL`). |
| #55 | `praditacare/package-lock.json` (`cross-spawn` 7.0.6) | Versi transitif lama dari `dotenv-cli`. | Advisory GHSA-ghv9-86vm-4v8m dkk. pada Windows (laptop pengembang). |

## 7. List of Files Modified

Kode:

- `praditacare/apps/api/src/services/Mappers.ts`, `services/MasterData.ts` (baru)
- `praditacare/apps/api/src/routes/UserRoutes.ts`, `routes/CategoryRoutes.ts`, `routes/DashboardRoutes.ts`
- `praditacare/apps/api/src/middleware/ErrorHandler.ts`
- `praditacare/apps/api/prisma/schema.prisma`, `prisma/migrations/20261210110000_tambah_index_ticket_createdat/migration.sql` (baru)
- `praditacare/apps/web/src/App.tsx`, `auth/AuthContext.tsx`, `components/Layout.tsx`
- `praditacare/apps/web/src/pages/TicketDetailPage.tsx`, `StaffQueuePage.tsx`, `DashboardPage.tsx`, `AdminUsersPage.tsx`
- `praditacare/packages/shared/src/index.ts`, `rules/TicketHandlingRules.ts`, `rules/AccountRules.ts` (baru), `utils/SessionRules.ts` (baru), `utils/DashboardRange.ts` (baru), `validation/MasterSchemas.ts`, `validation/UserSchemas.ts`
- `praditacare/package-lock.json`

Unit test (baru/ditambah): `apps/api/src/services/Mappers.test.ts`, `apps/api/src/middleware/ErrorHandler.test.ts`, `packages/shared/src/utils/SessionRules.test.ts`, `utils/DashboardRange.test.ts`, `rules/AccountRules.test.ts`, `rules/TicketHandlingRules.test.ts`, `validation/MasterSchemas.test.ts`, `validation/UserSchemas.test.ts`.

Dokumen: `praditacare/docs/ARSITEKTUR.md` (daftar komponen baru), `praditacare/docs/audit-menyeluruh/` (skrip verifikasi + bukti), `PROJECT_AUDIT_REPORT.md`.

## 8. Detailed Fixes Applied

- **#45** `MapAttachment(attachment, hideUploaderId)`: bila pelapor disembunyikan dari penonton, `UploadedById` lampiran milik pelapor menjadi `null`, baik lampiran tiket maupun lampiran komentar. Lampiran staf dan tampilan pelapor sendiri tidak berubah.
- **#46** Aturan `IsSessionRejected(status)` di shared: token hanya dihapus bila server menjawab **401**. Error lain menampilkan "Server PraditaCare sedang tidak dapat dihubungi. Sesi Anda tetap tersimpan" dengan tombol **Coba lagi** yang memeriksa ulang sesi tanpa login ulang.
- **#47** `EnsureUnitExists()` dipakai bersama route kategori dan user (menggantikan fungsi lokal di CategoryRoutes) → `422 "Unit tidak ditemukan"` pada field `UnitId`. ErrorHandler juga menerjemahkan Prisma P2003 menjadi 422 sebagai pengaman.
- **#48** Aturan `CanViewTicket()` di shared (cermin `TicketScope` API). Bila setelah pindah kategori staf tidak berhak lagi, halaman kembali ke Antrian dengan pesan "Tiket PC-… dipindahkan ke unit … dan kini ditangani unit tersebut."
- **#49** `ResolveDashboardRange()` di shared: hanya "Sampai" → "Dari" = Sampai − 29 hari; hanya "Dari" → "Sampai" = hari ini (WIB); rentang yang tetap terbalik → `422`.
- **#50** Web menghitung rentang default dengan fungsi yang sama dengan API sehingga tidak ada request kedua; respons filter lama yang datang terlambat diabaikan (mencegah data filter lama menimpa yang baru).
- **#51** `CanResetPassword()` menolak reset akun sendiri (`409`, diarahkan ke Akun Saya yang meminta password lama). Baris akun sendiri di menu User menampilkan "Akun Anda" tanpa tombol Reset Password/Nonaktifkan.
- **#52** Filter antrian memakai `grid-cols-1` dan `min-w-0`; menu lengkap header muncul mulai `lg` (1024px), di bawahnya menu ☰. Desain dan warna tidak berubah.
- **#53** `CategoryListQuerySchema` (UnitId bilangan bulat positif), kata kunci user maks. 100 karakter, kode unit hanya huruf/angka/`-`/`_`.
- **#54** Migrasi yang **hanya menambah** index `Ticket_CreatedAt_idx` (tidak mengubah/menghapus data). Setelah `git pull`: `npm ci` lalu `npm run db:deploy`.
- **#55** `npm audit fix` tanpa `--force`: `cross-spawn` 7.0.6 → 7.1.2. `npm ci` dari lockfile baru dan script `db:deploy`/`db:seed` tetap berjalan.

## 9. Testing Performed

Lingkungan: container Linux, MariaDB 11.4 (Docker), Node 22.23, Chromium (Playwright). `npm run dev:api` + `npm run dev:web`, dan juga mode produksi (`NODE_ENV=production`, web disajikan API dari satu port) untuk pemeriksaan akhir.

1. **Static analysis & type checking**: `npm run typecheck` (shared, api, web, TypeScript strict), `npm run build`, `npm audit`, `tests/Arsitektur.test.ts`.
2. **Unit test**: 315 test (sebelumnya 285). Test baru untuk setiap perbaikan logika; test #45 dan aturan baru dibuktikan **gagal sebelum perbaikan** lalu lulus sesudahnya.
3. **API testing manual** per peran (mahasiswa, staf IT, admin): input kosong, tidak valid (Id `abc`, Id > INT, `UnitId=1.5`, JSON array), ekstrem (password 100.000 karakter, kata kunci 5.000 karakter, halaman 999.999.999), akses tanpa token, akses lintas peran/unit, tiket anonim dan rahasia.
4. **Database testing**: `prisma migrate deploy` dari nol, `prisma migrate diff` (skema = database, tidak ada selisih), `EXPLAIN` sebelum/sesudah index, foreign key yang salah.
5. **Kegagalan server/database**: database dimatikan saat aplikasi berjalan lalu dinyalakan kembali (API → 503, web → pesan + Coba lagi).
6. **Browser testing** (Playwright): semua halaman tiap peran pada lebar 320, 360, 768, dan 1366 px, memeriksa console error, overflow horizontal, dan jumlah request API; plus alur pindah kategori, dashboard, menu User.
7. **Regression testing**: semua skrip verifikasi putaran sebelumnya dijalankan ulang (database di-seed ulang sebelum tiap skrip).

## 10. Testing Results

| Pengujian | Hasil | Bukti |
| --- | --- | --- |
| Unit test (Vitest) | **315/315 lulus** (45 file) | `docs/audit-menyeluruh/bukti/unit-test-semua.txt` |
| Typecheck shared + api + web | Lulus (exit 0) | `bukti/typecheck.txt` |
| Build produksi | Lulus; bundle web 354 KB (106 KB gzip) | `bukti/build.txt` |
| Verifikasi API audit ini (`verify-audit.mjs`) | **15 PASS, 0 FAIL** | `bukti/verifikasi-api.txt` |
| Verifikasi UI audit ini (`verify-ui.cjs`) | **8 PASS, 0 FAIL** | `bukti/verifikasi-ui.txt`, 4 screenshot |
| E2E API lama (`docs/e2e-test.mjs`) | 42 lulus, 0 gagal | `bukti/regresi-skrip-lama.txt` |
| Uji keamanan (`docs/security/verify-security.mjs`) | 39 PASS, 0 FAIL | idem |
| Review Desember API + UI | 27 PASS + 16 PASS | idem |
| MVP v1 fitur 1 & 2, user story, MVP final | 13 + 13 + 29 + 20 PASS | idem |
| Pindai UI produksi 3 peran × 3 lebar layar | Tidak ada overflow; satu-satunya console error adalah 404 yang memang diharapkan (staf IT membuka tiket unit lain, halaman menampilkan pesan) | dijalankan manual |
| `EXPLAIN` daftar tiket | `ALL + filesort` → `range` pada `Ticket_CreatedAt_idx` | `bukti/explain-index-createdat.txt` |
| `npm audit` | 5 temuan (1 critical) → 4 high (Prisma CLI, lihat bagian 11) | `bukti/npm-audit.txt` |

Cara menjalankan ulang ada di bagian atas tiap skrip di `praditacare/docs/audit-menyeluruh/`.

## 11. Remaining Issues

Tidak ada bug yang diketahui masih terbuka dari audit ini. Hal berikut sengaja **tidak diubah** dan dicatat agar transparan:

| Catatan | Severity | Alasan tidak diubah | Rekomendasi |
| --- | --- | --- | --- |
| 4 advisory *high* `npm audit` (`deepmerge-ts`, `effect`) dari Prisma CLI | Low (hanya CLI migrasi, bukan kode yang melayani pengguna) | Perbaikannya Prisma 7 = upgrade major; perlu keputusan dan pengujian tersendiri. | Rencanakan upgrade Prisma 7 setelah presentasi. |
| `SEED_DEMO_DATA=true` pada deploy membuat akun demo berpassword publik `Pradita123!` (termasuk admin) | Medium bila dipakai untuk data nyata | Disengaja untuk demo dosen; mengubah credential/konfigurasi produksi butuh izin. | Setelah penilaian, ganti password admin lewat Akun Saya atau deploy dengan `SEED_DEMO_DATA=false`. |
| Token login disimpan di `localStorage` | Low | React meng-escape semua output, tidak ada `dangerouslySetInnerHTML`, dan CSP helmet aktif; pindah ke cookie httpOnly adalah perubahan arsitektur auth. | Pertimbangkan cookie httpOnly + CSRF bila aplikasi dipakai luas. |
| Rate limit login disimpan di memori satu proses | Low | Cukup untuk satu server; sudah terdokumentasi di kode. | Redis bila memakai lebih dari satu instance. |
| Badge "Perlu tindakan" hanya diperbarui saat pindah halaman | Low | Bukan kesalahan data; perlu mekanisme penyegaran baru. | Segarkan setelah aksi tiket atau berkala. |
| Jumlah lampiran per tiket tidak dibatasi (per unggahan maks. 5 file × 5 MB) | Low | Butuh keputusan batas yang wajar untuk kampus. | Batas total lampiran per tiket, mis. 20 file. |
| Bundle web satu file 354 KB | Low | Masih wajar (106 KB gzip). | Code splitting per halaman bila halaman bertambah. |

Tidak diuji ulang di audit ini: stack Docker + Nginx (`verify-bug-deploy.mjs`), karena perbaikan tidak menyentuh konfigurasi deploy. Mode produksi satu port (API menyajikan web) tetap diuji.

Catatan bagi pengguna data lama: aturan kode unit baru (#53) membuat unit lama yang kodenya mengandung spasi harus diperbaiki kodenya saat diedit. Data seed tidak terpengaruh.

## 12. Security Assessment

Diperiksa ulang dan **sudah aman** (tidak ada temuan baru):

- **SQL Injection**: semua query lewat Prisma; dua query mentah memakai tagged template (terparameter). Tidak ada `$queryRawUnsafe`. Karakter `%`/`_` pada pencarian di-escape (#17).
- **XSS**: tidak ada `dangerouslySetInnerHTML`/`innerHTML`; helmet mengirim CSP, `X-Content-Type-Options`, `X-Frame-Options`. Lampiran diunduh sebagai `attachment` dengan isi file dicek per signature (bukan sekadar ekstensi). CSV export menetralkan formula injection.
- **Autentikasi**: bcrypt cost 10, batas 72 byte (#23), pesan login sama untuk email salah/terdaftar + hash pembanding (anti enumerasi), rate limit login dan ganti password, token dicabut setelah password diganti (#30), JWT HS256 dengan algoritma dikunci, `JWT_SECRET` contoh/pendek ditolak di produksi.
- **Access control**: cakupan tiket per peran (`TicketScope`), konten rahasia disembunyikan dari admin, komentar internal tidak dikirim ke mahasiswa, path lampiran dijaga dari path traversal. Diuji ulang lintas peran dan lintas unit.
- **Kebocoran informasi**: error 500 tanpa stack/pesan internal di produksi, log tanpa body/token/query, versi server disembunyikan.
- **Credential**: `.env` di-`.gitignore`, contoh konfigurasi tanpa rahasia asli.

Diperbaiki pada audit ini: kebocoran identitas pelapor anonim (#45), reset password akun sendiri tanpa password lama (#51), validasi input (#47, #53), dependensi rentan (#55).

## 13. Performance Assessment

- Query daftar tiket dan dashboard kini memakai index `CreatedAt` (#54). Filter umum lain sudah ber-index.
- Dashboard tidak lagi dimuat dua kali per kunjungan (#50).
- Dashboard menghitung statistik di memori untuk tiket dalam rentang yang dipilih: sangat cukup untuk skala satu kampus (ribuan tiket); bila puluhan ribu, pindahkan agregasi ke SQL `GROUP BY`.
- Tidak ditemukan polling berulang, interval yang tidak dibersihkan, atau listener yang bocor. Job auto-close berjalan per jam dan hanya menyentuh tiket Selesai > 7 hari.
- Aset: favicon SVG 8 KB, CSS 25 KB, JS 354 KB (106 KB gzip), file hasil build di-cache lama karena nama berisi hash.

## 14. Final Project Status

**Siap dipakai dan didemokan.** Aplikasi berjalan di mode pengembangan dan produksi, database dan API terhubung, semua alur utama tiap peran berfungsi, tampilan responsif dari 320 px sampai desktop, dan tidak ada error kritis yang diketahui. 11 temuan baru sudah diperbaiki dan dibuktikan dengan pengujian; seluruh skrip verifikasi putaran sebelumnya tetap lulus.

## 15. Recommendations for Future Development

1. Upgrade ke Prisma 7 (menutup sisa advisory `npm audit` dan menghilangkan peringatan `package.json#prisma`).
2. Tambah test integrasi route (Supertest + database uji) agar `TicketRoutes.ts` aman dipecah menjadi beberapa file.
3. Notifikasi email ke pelapor dan staf saat status berubah (field email unit sudah ada).
4. Segarkan badge "Perlu tindakan" setelah aksi dan secara berkala.
5. Batasi total lampiran per tiket dan tambahkan pembersihan file yatim secara berkala.
6. Sebelum dipakai untuk data nyata: matikan `SEED_DEMO_DATA`, ganti semua password demo, pertimbangkan cookie httpOnly untuk token.
7. Code splitting per halaman (`React.lazy`) bila jumlah halaman bertambah.
