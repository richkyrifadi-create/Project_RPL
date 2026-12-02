# Tugas P11: Branch, 200+ Unit Test, dan Pipeline CI/CD

Ringkasan: pengembangan dilakukan di branch `v1.0_dev`, fokus pada satu bug (issue #23). Setiap push otomatis menjalankan **unit test (234 test, target minimal 200)**. Jika semua hijau, pipeline lanjut **build** lalu **deploy**, dan aplikasi **live** siap dites. Jika ada satu saja test yang gagal, pipeline merah dan build serta deploy **tidak dijalankan**.

## 1. Struktur branch

| Branch | Fungsi |
|---|---|
| `v1.0` | Rilis stabil v1.0 (isi `main` sebelum tugas P11, commit `7ce6ef9`). Tidak diubah langsung. |
| `v1.0_dev` | Tempat menambah fitur dan memperbaiki bug. Semua perubahan P11 dikerjakan di sini. |
| `v1.1` | Rilis berikutnya. Dibuat dari `v1.0_dev` setelah pipeline hijau. |
| `p11/demo-gagal` | Branch percobaan untuk memperlihatkan efek unit test gagal. |

Alur kerja:

```
v1.0 (stabil) ──► v1.0_dev (fix bug / fitur) ──push──► Pipeline: unit test ──hijau──► build ──► deploy ──► LIVE (siap dites)
                                                                    │
                                                                  merah ──► STOP (build & deploy di-skip)
v1.0_dev yang sudah hijau ──► v1.1 (rilis berikutnya) ──► main
```

## 2. Bug yang difokuskan: issue #23

**Password baru lebih dari 72 byte dipotong diam-diam oleh bcrypt.** bcrypt hanya memakai 72 byte pertama, jadi password lain dengan 72 byte awal yang sama ikut diterima saat login.
Perbaikan: `PasswordRule` di `packages/shared/src/validation/UserSchemas.ts` menolak password baru di atas 72 byte (berlaku untuk buat user, reset password admin, dan ganti password sendiri), dengan pesan Bahasa Indonesia. Test: `PasswordRule.test.ts` (7 test).

## 3. Unit test: 156 → 234

| File test baru | Jumlah | Yang diuji |
|---|---:|---|
| `validation/PasswordRule.test.ts` | 7 | Bug #23: batas 72 byte, emoji/huruf beraksen dihitung per byte |
| `validation/TicketSchemas.test.ts` | 20 | Form buat tiket, ubah status wajib catatan, komentar, feedback, filter |
| `validation/UserSchemas.test.ts` | 10 | Aturan per peran (NIM mahasiswa, unit staf), ganti password |
| `validation/MasterSchemas.test.ts` | 10 | Form unit dan kategori (SLA 1-720 jam, kode huruf besar) |
| `validation/Common.test.ts` | 11 | Boolean dari form, Id di URL, teks wajib |
| `constants/Labels.test.ts` | 6 | Setiap status/prioritas/peran punya label Indonesia |
| `api/middleware/ErrorHandler.test.ts` | 8 | Format error API: 422, 403, 429 + Retry-After, 400, 413, 503, 500, 404 |
| `api/middleware/Auth.test.ts` | 6 | Hak akses per peran, token JWT HS256 |

Jalankan sendiri: `cd praditacare && npm ci && npm run build:shared && npm test`

## 4. Pipeline GitHub Actions

File: [`.github/workflows/praditacare-ci-cd.yml`](../../../.github/workflows/praditacare-ci-cd.yml). Berjalan otomatis saat push ke `main`, `v1.0`, `v1.0_dev`, `v1.1`, dan `p11/**`.

1. **Unit test**: `npx vitest run`, lalu `deploy/ci/ringkasan-test.mjs` memastikan semua lulus **dan** jumlahnya minimal 200.
2. **Build** (`needs: unit-test`): typecheck, build web/API, build image Docker.
3. **Deploy dan cek live** (`needs: build`): image dijalankan dengan `docker-compose.prod.yml` (MariaDB + app + Nginx HTTPS) di runner sebagai staging, lalu `cek-online.sh` menguji 15 hal (halaman, API, login, header keamanan). Jika secret `VM_HOST`, `VM_USER`, `VM_SSH_KEY` sudah diisi, pipeline juga deploy ke VM Azure lewat SSH. Selama belum diisi, langkah VM dilewati dengan pemberitahuan.

Run nyata di GitHub:

| Run | Branch | Hasil |
|---|---|---|
| [46880756236](https://github.com/richkyrifadi-create/Project_RPL/actions/runs/46880756236) | `v1.0_dev` | Hijau: test, build, deploy sukses |
| [46880862246](https://github.com/richkyrifadi-create/Project_RPL/actions/runs/46880862246) | `p11/demo-gagal` | Merah: unit test gagal, build dan deploy **skipped** |
| [46881440456](https://github.com/richkyrifadi-create/Project_RPL/actions/runs/46881440456) | `p11/demo-gagal` | Hijau lagi setelah revert |

## 5. Penjelasan screenshot (`bukti/`)

| File | Isi |
|---|---|
| `01-branch.png` | Daftar branch `v1.0`, `v1.0_dev`, `v1.1`, `p11/demo-gagal` beserta commit terakhirnya, dan diagram alurnya. |
| `02-pipeline-hijau.png` | Run hijau di `v1.0_dev`: ketiga job sukses (test → build → deploy) dan output **234 passed (234)**. |
| `03-pipeline-merah.png` | Demo gagal: batas password sengaja diubah ke 100, sehingga 5 test bug #23 gagal. Job unit test **failure**, build dan deploy **skipped**. Versi bermasalah tidak pernah di-build atau di-deploy. |
| `04-pipeline-pulih.png` | Setelah perubahan di-revert, pipeline hijau lagi dan deploy jalan kembali. |
| `05-deploy-live.png` | Stack produksi berjalan (3 container sehat) dan smoke test **15 PASS, 0 FAIL**. |
| `06-live-login.png` | Aplikasi live di `https://localhost/praditacare/login`. |
| `07-live-tiket-saya.png` | Login sebagai mahasiswa, halaman Tiket Saya. |
| `08-live-bug23-password-73-ditolak.png` | Bug #23 sudah diperbaiki di aplikasi live: password baru 73 karakter ditolak. |

File teks pendukung: `02-unit-test-hijau.txt`, `03-unit-test-merah.txt`, `05-cek-online.txt`.

**Catatan kejujuran tentang screenshot.** Status job pada screenshot 01 sampai 04 diambil langsung dari GitHub API (`check-runs`) untuk run nyata di atas, lalu ditampilkan ulang sebagai halaman bukti karena halaman log Actions di github.com hanya bisa dibuka dengan akun yang login. Output test pada 02 dan 03 dijalankan ulang secara lokal dengan perintah yang sama dengan job 1 pada commit yang sama. Screenshot 05 sampai 08 diambil dari stack deploy yang sama (`docker-compose.prod.yml`, image hasil build) yang dijalankan di container, karena belum ada server publik. Script pembuatnya ada di `tools/`.

Untuk melengkapi, mahasiswa sebaiknya juga mengambil screenshot langsung dari halaman GitHub (sudah login): halaman Branches, dan ketiga link run di atas. Simpan di `bukti/github/`.
