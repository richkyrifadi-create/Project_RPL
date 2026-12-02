# Perbaikan bug pasca-deploy (Issue #7–#21)

Daftar masalah yang ditemukan setelah PraditaCare dijalankan dalam mode deploy (Docker: MariaDB + app Node + Nginx HTTPS di sub-path `/praditacare`, port 8080/8443), lalu dicatat sebagai GitHub Issue dan diperbaiki. Detail langkah reproduksi, perilaku salah vs benar, dan penyebab ada di masing-masing issue.

Tab Issues: https://github.com/richkyrifadi-create/Project_RPL/issues?q=is%3Aissue+label%3Abug

| Issue | Masalah | Area | Perbaikan | Bukti uji |
|---|---|---|---|---|
| #7 | Nginx 502 setelah container app dibuat ulang (IP berubah) | deploy | `resolver 127.0.0.11` + `proxy_pass` variabel | verify-bug-deploy.mjs (DOCKER_CHECKS) |
| #8 | `/api/health` tetap OK saat database mati | backend | Health menjalankan `SELECT 1`, 503 bila gagal | `Health.test.ts`, verify-bug-deploy.mjs |
| #9 | Redirect membuang port HTTPS kustom | deploy | Template Nginx `HTTPS_PORT`, `absolute_redirect off` | verify-bug-deploy.mjs |
| #10 | Versi Nginx bocor di port 80 | security | `server_tokens off` di blok HTTP | verify-bug-deploy.mjs, cek-online.sh |
| #11 | Aset hilang dijawab `index.html` 200 (halaman putih setelah redeploy) | backend | 404 untuk file statis, cache immutable/no-cache, favicon | `StaticFiles.test.ts`, verify-bug-deploy.mjs |
| #12 | Nama file lampiran non-ASCII rusak | backend | multer `defParamCharset: utf8` | `MultipartOptions.test.ts`, verify-bug-deploy.mjs |
| #13 | Nomor tiket & folder upload memakai tahun UTC | timezone | `JakartaYearMonth` (WIB) | `FormatDate.test.ts` |
| #14 | Pesan validasi bawaan berbahasa Inggris | validation | `z.config(z.locales.id())` | `ValidationLocale.test.ts` |
| #15 | Rentang tanggal terbalik diterima diam-diam | validation | Skema menolak From > To, web memberi pesan | `DateRange.test.ts`, verify-ui.cjs |
| #16 | Pesan duplikat menampilkan nama index DB | backend | `DuplicateMessage` per field | `DuplicateMessages.test.ts` |
| #17 | `%` dan `_` di pencarian jadi wildcard | backend | `EscapeLike` | `EscapeLike.test.ts`, verify-bug-deploy.mjs |
| #18 | (Tidak valid) form komentar dianggap tidak memvalidasi lampiran | — | Ditutup *not planned*: validasi sudah ada saat Kirim | komentar di issue |
| #19 | Error HTML Nginx tampil "Terjadi kesalahan (502)" | frontend | `DefaultErrorMessage` | `HttpErrorMessage.test.ts`, verify-ui.cjs |
| #20 | Alert error lama tidak hilang (Dashboard, Antrian) | frontend | `setError(null)` setiap memuat | verify-ui.cjs |
| #21 | `cek-online.sh` salah menilai redirect HTTP di port kustom | deploy | `CEK_HTTP_PORT`, cek tujuan redirect | cek-online.sh |

Ringkasan: 15 issue dibuat, 14 bug nyata diperbaiki, 1 laporan ternyata tidak valid dan ditutup dengan penjelasan.

## Cara menguji ulang

Dari folder `praditacare/`, stack deploy sudah jalan (`HTTP_PORT=8080`, `HTTPS_PORT=8443`, `SEED_DEMO_DATA=true`):

```bash
npm test                                                      # 156 unit test
NODE_EXTRA_CA_CERTS=deploy/nginx/certs/fullchain.pem DOCKER_CHECKS=1 \
  node docs/perbaikan-bug-deploy/verify-bug-deploy.mjs        # 26 cek API/Nginx/Docker
node docs/perbaikan-bug-deploy/verify-ui.cjs                  # 5 cek browser (Playwright)
CEK_HTTP_PORT=8080 bash deploy/scripts/cek-online.sh https://localhost:8443/praditacare
```

Hasil terakhir (2 Desember 2026) ada di folder `bukti/`: unit test 156 lulus, verifikasi deploy 26/26, UI 5/5, cek-online 15/15, dan `docs/security/verify-security.mjs` lewat Nginx 39/39.
