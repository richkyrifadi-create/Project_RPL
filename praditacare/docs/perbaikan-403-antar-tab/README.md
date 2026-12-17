# Perbaikan 403 di Manajemen User saat ganti akun di tab lain (issue #60)

## Gejala
Login sebagai admin, buka menu **User**: muncul "Data gagal dimuat — Anda tidak memiliki akses untuk aksi ini" (403).

## Penyebab
Token login disimpan di `localStorage`, yang dipakai bersama oleh semua tab di browser yang sama. Bila di tab lain
pengguna keluar lalu login sebagai staf atau mahasiswa, token berganti, tetapi tab admin yang sudah terbuka masih
menyimpan data user admin di memori. Tab itu tetap menampilkan menu admin, padahal request-nya membawa token staf,
sehingga API (`RequireRole("ADMIN")`) menolak dengan 403. Aturan hak akses di server sudah benar dan tidak diubah.

## Perbaikan
- `packages/shared/src/utils/SessionRules.ts`: `TokenChangeActionFor` menentukan tindakan saat token di tab lain berubah
  (muat ulang sesi, logout, atau abaikan).
- `apps/web/src/auth/AuthContext.tsx`: mendengarkan event `storage`. Token berganti → sesi dimuat ulang dari `/auth/me`
  sehingga menu dan halaman mengikuti akun yang sebenarnya (admin yang ternyata kini staf diarahkan ke Antrian).
  Token dihapus → tab ikut logout.

## Verifikasi
- 6 unit test baru di `SessionRules.test.ts` (total 323 unit test lulus).
- Reproduksi dua tab dengan Playwright (`reproduksi-dua-tab.cjs`, butuh `npm run dev` + database seed):
  sebelum perbaikan 403 muncul, sesudah perbaikan tab admin ikut berpindah ke akun staf. Lihat `bukti/`.
