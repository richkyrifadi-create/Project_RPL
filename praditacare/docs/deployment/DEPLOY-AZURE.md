# Deploy PraditaCare ke Azure for Students (langkah demi langkah)

Panduan untuk yang **belum pernah deploy**. Hasil akhirnya: PraditaCare bisa dibuka siapa saja di
**`https://<nama>.southeastasia.cloudapp.azure.com/praditacare/`**, dengan HTTPS asli (tanpa peringatan browser),
database dan lampiran tersimpan permanen.

Waktu yang dibutuhkan: sekitar 30 menit, sebagian besar menunggu build.

## Kenapa Azure VM, bukan hosting gratis lain? (dicek 7 Desember 2026)

| Pilihan | Bisa untuk PraditaCare? | Catatan |
| --- | --- | --- |
| **Azure for Students, VM B1s** (dipakai di panduan ini) | Ya | VM Linux B1s 750 jam/bulan **gratis 12 bulan**; biaya kecil (IP publik) dipotong dari kredit US$100. Database MariaDB dan lampiran disimpan di disk VM, permanen. |
| Render (web service gratis) + database MySQL luar | Bisa, dengan kekurangan besar | Server tidur setelah 15 menit tanpa pengunjung (buka pertama ~1 menit). Disk-nya **efemeral**: file lampiran yang diunggah **hilang** setiap server tidur, restart, atau deploy ulang. Render hanya punya Postgres gratis (kedaluwarsa 30 hari), bukan MySQL. |
| Aiven MySQL gratis | Tidak lagi | Paket MySQL gratis dihapus sejak 6 November 2026. |
| InfinityFree dan hosting PHP sejenis | Tidak | Hanya PHP; tidak bisa menjalankan Node/Express. |

Kalau suatu saat tetap memakai PaaS berdisk efemeral, lampiran harus dipindah ke penyimpanan objek (mis. Azure Blob
Storage / S3) atau ke database. Itu perubahan kode di `apps/api/src/middleware/Upload.ts` dan rute lampiran, jadi tidak
dilakukan sekarang. Di VM, lampiran tersimpan di volume Docker `uploads` dan aman.

## Langkah 1. Buat VM di portal Azure

Buka [portal.azure.com](https://portal.azure.com) → cari **Virtual machines** → **Create** → **Azure virtual machine**.

| Isian | Nilai |
| --- | --- |
| Resource group | **Create new** → `praditacare-rg` |
| Virtual machine name | `praditacare-vm` |
| Region | **(Asia Pacific) Southeast Asia** (kalau B1s tidak tersedia: East Asia atau Central India) |
| Image | **Ubuntu Server 24.04 LTS - x64 Gen2** |
| Size | **Standard_B1s** (ada tanda *free services eligible*) |
| Authentication type | **SSH public key**, username `azureuser` |
| Public inbound ports | **HTTP (80), HTTPS (443), SSH (22)** |

Klik **Review + create** → **Create** → **Download private key and create resource**. File `praditacare-vm_key.pem`
tersimpan di folder Downloads. **Jangan dibagikan atau di-commit**; siapa pun yang memegangnya bisa masuk ke server.

## Langkah 2. Beri nama DNS gratis

Setelah selesai, klik **Go to resource**. Di **Overview**, klik **DNS name: Not configured** → isi *DNS name label*,
mis. `praditacare` → **Save**. Catat dua nilai dari Overview:

- **Public IP address**, mis. `20.198.x.x`
- **DNS name**, mis. `praditacare.southeastasia.cloudapp.azure.com`

Nama DNS inilah yang dipakai Let's Encrypt untuk sertifikat HTTPS gratis.

## Langkah 3. Masuk ke server lewat SSH (dari Windows)

Buka **PowerShell**, lalu (sekali saja) rapikan izin file kunci supaya SSH mau memakainya:

```powershell
cd $HOME\Downloads
icacls .\praditacare-vm_key.pem /inheritance:r
icacls .\praditacare-vm_key.pem /grant:r "$($env:USERNAME):(R)"
```

Masuk ke server (ganti dengan DNS name milikmu):

```powershell
ssh -i .\praditacare-vm_key.pem azureuser@praditacare.southeastasia.cloudapp.azure.com
```

Pertama kali akan ditanya `Are you sure you want to continue connecting?` → ketik `yes`. Berhasil bila prompt berubah
menjadi `azureuser@praditacare-vm:~$`.

## Langkah 4. Clone dan jalankan skrip sekali jalan

Masih di jendela SSH:

```bash
git clone https://github.com/richkyrifadi-create/Project_RPL.git
cd Project_RPL/praditacare
sudo bash deploy/scripts/siapkan-server.sh praditacare.southeastasia.cloudapp.azure.com
```

Skrip [`deploy/scripts/siapkan-server.sh`](../../deploy/scripts/siapkan-server.sh) mengerjakan semuanya:

1. membuat swap 2 GB (RAM B1s hanya 1 GB),
2. memasang Docker,
3. membuat `deploy/.env` dengan `JWT_SECRET` dan password database acak (tidak ditampilkan, tidak di-commit),
4. membangun dan menyalakan stack MariaDB + aplikasi + Nginx (build pertama 5–15 menit), termasuk migrasi Prisma dan akun demo,
5. meminta sertifikat HTTPS Let's Encrypt lewat [`sertifikat-letsencrypt.sh`](../../deploy/scripts/sertifikat-letsencrypt.sh) dan memasang perpanjangan otomatis mingguan,
6. menjalankan smoke test [`cek-online.sh`](../../deploy/scripts/cek-online.sh).

Hasil yang diharapkan di akhir: `Hasil: 15 PASS, 0 FAIL` dan baris `Selesai. Buka: https://.../praditacare/`.

## Langkah 5. Coba di browser

Buka `https://<DNS name>/praditacare/` dari laptop **dan** dari HP (pakai data seluler, bukan Wi-Fi yang sama, untuk
memastikan benar-benar bisa diakses dari luar). Login dengan tombol akun demo atau:

| Peran | Email | Password |
| --- | --- | --- |
| Mahasiswa | `budi@student.pradita.ac.id` | `Pradita123!` |
| Staf IT | `staf.it@pradita.ac.id` | `Pradita123!` |
| Admin | `admin@pradita.ac.id` | `Pradita123!` |

Coba: buat tiket dengan lampiran foto, lalu buka tiketnya sebagai staf IT.

## Perintah sehari-hari (di jendela SSH, dari folder `Project_RPL/praditacare`)

```bash
C="sudo docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env"
$C ps                            # status container
$C logs -f app                   # log aplikasi (Ctrl+C untuk keluar)
git pull && $C up -d --build     # update ke versi terbaru dari GitHub
$C restart app                   # restart aplikasi
```

Menjalankan ulang `siapkan-server.sh` juga aman: `deploy/.env` yang sudah ada tidak ditimpa, data tetap ada.

## Biaya dan kredit

- VM B1s: gratis 750 jam/bulan selama 12 bulan pertama (cukup untuk satu VM menyala terus).
- Disk OS: termasuk kuota gratis (2 disk SSD 64 GB).
- IP publik: dikenai biaya kecil per jam (sekitar US$3–4/bulan), dipotong dari kredit US$100.
- Cek pemakaian di portal: **Cost Management** → **Cost analysis**. Setelah UAT dan presentasi selesai, VM bisa dihapus
  dengan menghapus resource group `praditacare-rg`.

## Masalah umum

| Gejala | Solusi |
| --- | --- |
| `WARNING: UNPROTECTED PRIVATE KEY FILE!` di PowerShell | Jalankan dua perintah `icacls` di langkah 3. |
| `Connection timed out` saat SSH | Port 22 belum dibuka: VM → **Networking** → **Network settings** → tambah inbound rule port 22. |
| Size B1s tidak bisa dipilih / *not available* | Ganti region (East Asia, Central India) lalu ulangi langkah 1. |
| Skrip berhenti saat build: `Killed` | Swap gagal dibuat. Jalankan ulang skrip; bila tetap gagal kirim log-nya. |
| `PERINGATAN: Let's Encrypt gagal` | Pastikan port 80 terbuka (inbound rule) dan DNS name benar, lalu jalankan `sudo bash deploy/scripts/sertifikat-letsencrypt.sh <DNS name>`. Sementara itu aplikasi tetap jalan dengan sertifikat self-signed (browser menampilkan peringatan). |
| Halaman tidak bisa dibuka dari luar, tetapi smoke test lulus | Port 80/443 belum dibuka di **Networking** VM. |

Panduan umum VPS lain (cara tanpa Docker, domain sendiri) ada di [DEPLOY-VPS.md](DEPLOY-VPS.md).
