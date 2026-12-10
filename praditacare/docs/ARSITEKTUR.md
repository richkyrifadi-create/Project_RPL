# PraditaCare: Arsitektur Folder Kode dan Alasannya

Dokumen ini menjelaskan **bagaimana kode PraditaCare disusun, bagaimana sebuah request mengalir, dan kenapa susunannya dipilih seperti ini**. Spesifikasi kebutuhan (entitas, aturan bisnis, daftar endpoint) tetap ada di [`Dok_Arsitektur.md`](../../Dok_Arsitektur.md); dokumen ini adalah penjelasan *implementasinya*. Log error dan perbaikan selama pengembangan ada di [`PENJELASAN.md`](PENJELASAN.md).

Isi:

1. [Ringkasan dalam satu menit](#1-ringkasan-dalam-satu-menit)
2. [Peta folder](#2-peta-folder)
3. [Lapisan dan arah ketergantungan](#3-lapisan-dan-arah-ketergantungan)
4. [Alur satu request: dari halaman web sampai database](#4-alur-satu-request-dari-halaman-web-sampai-database)
5. [Alasan setiap keputusan, alternatif, dan trade-off](#5-alasan-setiap-keputusan-alternatif-dan-trade-off)
6. [Menambah fitur baru: file ditaruh di mana](#6-menambah-fitur-baru-file-ditaruh-di-mana)
7. [Aturan yang dijaga otomatis oleh test](#7-aturan-yang-dijaga-otomatis-oleh-test)
8. [Kelemahan yang disadari](#8-kelemahan-yang-disadari)
9. [Lampiran: isi tiap komponen dan alur lain](#9-lampiran-isi-tiap-komponen-dan-alur-lain)

---

## 1. Ringkasan dalam satu menit

- PraditaCare adalah **monorepo** (satu repository, beberapa paket) dengan **npm workspaces**: `apps/web` (tampilan React), `apps/api` (server Express + Prisma), dan `packages/shared` (kontrak dan aturan bisnis yang dipakai keduanya).
- Pemisahan utamanya **berdasarkan tempat kode berjalan**: browser (`web`), server (`api`), atau di keduanya (`shared`). Di dalam `api`, kode dipisah **berdasarkan tanggung jawab** (layer): `routes` menerima request, `middleware` memeriksa request, `services` berisi logika yang dipakai ulang, `security` berisi utilitas keamanan murni, `jobs` berisi tugas terjadwal, `prisma` berisi skema database.
- **Aturan bisnis ditulis sebagai fungsi murni di `packages/shared/src/rules`**, tanpa database dan tanpa Express. Akibatnya aturan itu bisa diuji dengan cepat (242 unit test jalan dalam ~3 detik tanpa database) dan dipakai sama persis oleh frontend dan backend.
- Hal yang **bukan kode aplikasi** dipisah ke folder sendiri: `deploy/` (cara menjalankan di server) dan `docs/` (penjelasan dan bukti tiap tugas).
- Arah ketergantungan dijaga satu arah dan **diperiksa otomatis** oleh [`tests/Arsitektur.test.ts`](../tests/Arsitektur.test.ts): kalau seseorang melanggar (misalnya `web` mengimpor kode `api`), pipeline CI langsung merah.

Hasil audit Desember 2026: struktur yang sudah ada **dipertahankan** karena konsisten. Perubahan yang dilakukan hanya (a) menambah test arsitektur di atas, dan (b) menyatukan penjelasan arsitektur yang sebelumnya tersebar di `PENJELASAN.md` ke dokumen ini.

## 2. Peta folder

Satu baris keterangan per folder. Folder `node_modules/`, `dist/`, dan `uploads/` tidak masuk git.

```text
Project_RPL/                          root repository (yang dibaca dosen pertama kali)
├── README.md                         gambaran proyek, latar belakang, cara instal ringkas
├── HowToRun.md                       cara menjalankan lengkap langkah demi langkah
├── Dok_Arsitektur.md                 spesifikasi kebutuhan awal (entitas, aturan, endpoint)
├── checklist_mvp.md, demo.mp4        deliverable MVP yang diminta tugas
├── .github/workflows/                pipeline CI/CD (wajib di root agar dibaca GitHub Actions)
└── praditacare/                      seluruh kode aplikasi (root monorepo npm workspaces)
    ├── package.json                  daftar workspace + skrip gabungan (dev, build, test, db:*)
    ├── tsconfig.base.json            pengaturan TypeScript yang diwarisi semua paket
    ├── vitest.config.mts             lokasi unit test (shared, api, tests/)
    ├── .env.example                  contoh variabel lingkungan (DATABASE_URL, JWT_SECRET, ...)
    ├── docker-compose.yml            MySQL untuk development lokal
    ├── Dockerfile                    image production: satu proses Node menyajikan API + web
    │
    ├── packages/
    │   └── shared/src/               @praditacare/shared: dipakai web DAN api
    │       ├── enums/                daftar nilai tetap: UserRole, TicketStatus, TicketPriority, SlaStatus
    │       ├── models/               bentuk JSON data yang dikirim API (kontrak web <-> api)
    │       ├── dto/                  bentuk request/response khusus (LoginResponse, PagedResponse, ...)
    │       ├── validation/           skema Zod untuk validasi input (form di web, body di api)
    │       ├── rules/                aturan bisnis murni per user story (boleh/tidak + alasannya)
    │       ├── constants/            tabel tetap: transisi status, batas upload, label Bahasa Indonesia
    │       ├── utils/                fungsi bantu murni: SLA, format tanggal Jakarta, base path, ...
    │       └── index.ts              pintu keluar tunggal paket (semua impor lewat sini)
    │
    ├── apps/
    │   ├── api/                      @praditacare/api: REST API Express (port 4000)
    │   │   ├── prisma/               skema database, migration SQL berurutan, data seed
    │   │   └── src/
    │   │       ├── index.ts          titik mulai: baca config, nyalakan server dan job
    │   │       ├── App.ts            rakit aplikasi: pasang middleware global + semua routes
    │   │       ├── Config.ts         baca .env sekali, tolak konfigurasi tidak aman di production
    │   │       ├── Prisma.ts         satu instance koneksi database untuk seluruh API
    │   │       ├── HttpError.ts      jenis error HTTP (404, 403, 409) yang dilempar dari mana saja
    │   │       ├── routes/           satu file per resource URL: Auth, Ticket, Category, Unit, User, ...
    │   │       ├── middleware/       pemeriksa request sebelum/sesudah handler: login, peran, validasi, upload, error
    │   │       ├── services/         logika yang dipakai ulang beberapa route: hak akses tiket, mapper, health
    │   │       ├── security/         utilitas keamanan murni: log aman, batas percobaan login, cek config
    │   │       ├── jobs/             tugas terjadwal (auto-close tiket 7 hari)
    │   │       └── types/            tambahan tipe Express (req.AuthUser)
    │   │
    │   └── web/                      @praditacare/web: aplikasi React (Vite, port 5173 saat dev)
    │       ├── public/               file statis apa adanya (favicon)
    │       └── src/
    │           ├── main.tsx          titik mulai: pasang React, router, AuthProvider
    │           ├── App.tsx           daftar halaman (route) + penjaga peran di sisi UI
    │           ├── api/              satu-satunya tempat memanggil fetch ke API
    │           ├── auth/             status login (token, user) yang dibagi ke semua halaman
    │           ├── components/       potongan UI yang dipakai banyak halaman (Layout, Badge, Modal)
    │           └── pages/            satu file per layar (LoginPage, TicketDetailPage, ...)
    │
    ├── tests/                        test lintas paket: aturan arsitektur folder
    │
    ├── deploy/                       semua yang dibutuhkan untuk menjalankan di server
    │   ├── docker-compose.prod.yml   susunan production: app + MySQL + Nginx
    │   ├── docker/                   entrypoint container (migrate lalu start)
    │   ├── nginx/                    konfigurasi reverse proxy HTTPS di sub-path /praditacare
    │   ├── systemd/                  jalur alternatif tanpa Docker
    │   ├── scripts/                  buat sertifikat, cek aplikasi online
    │   └── ci/                       skrip bantu pipeline (ringkasan dan gating jumlah test)
    │
    └── docs/                         penjelasan + bukti, dikelompokkan per tugas/pertemuan
        ├── ARSITEKTUR.md             dokumen ini
        ├── PENJELASAN.md             log menjalankan, error, dan perbaikan
        ├── mvp-v1/, mvp-penyempurnaan/, mvp-final/, security/, deployment/, review-desember/,
        │   perbaikan-bug-deploy/, verifikasi-fresh-clone/, p11/
        │                             satu folder per tugas: README + skrip verifikasi + bukti/
        ├── demo/, screenshots/       skrip perekam video demo dan tangkapan layar
        └── e2e-test.mjs              tes end-to-end API (42 cek) yang dipakai ulang tiap tugas
```

## 3. Lapisan dan arah ketergantungan

Panah berarti "boleh mengimpor". Tidak ada panah balik.

```text
          ┌──────────────── apps/web ────────────────┐        ┌──────────────────── apps/api ─────────────────────┐
          │ pages ─► components                      │  HTTP  │ App.ts ─► routes ─► services ─► Prisma.ts ─► DB   │
          │   │  └──► auth ─► api/Client ────────────┼───────►│            │  │        │                          │
          │   │                                      │  JSON  │            │  └──► middleware ─► security          │
          └───┼──────────────────────────────────────┘        │            │                                       │
              │                                               │ jobs ──────┴──► services                            │
              ▼                                               └────────────┬──────────────────────────────────────┘
      ┌────────────────────────── packages/shared ──────────────────────────┐
      │ rules ─► utils, constants      validation      models, enums, dto    │   (hanya bergantung pada zod)
      └──────────────────────────────────────────────────────────────────────┘
```

Aturan intinya:

| Lapisan | Boleh mengimpor | Tidak boleh mengimpor | Kenapa |
| --- | --- | --- | --- |
| `packages/shared` | `zod` saja | Express, Prisma, React, `apps/*` | Harus bisa jalan di browser dan di server. |
| `apps/web` | React, router, `shared` | kode `api`, Prisma, library server | Browser tidak boleh tahu soal database; semua lewat HTTP. |
| `routes/` | middleware, services, security, shared, Prisma | (tidak diimpor siapa pun selain `App.ts`) | Route adalah ujung luar; tidak ada logika lain yang bergantung padanya. |
| `services/` | Prisma, shared, `HttpError` | Express, `middleware/`, `routes/` | Bisa dipakai route *dan* job (yang tidak punya request HTTP). |
| `security/` | modul bawaan Node saja | Prisma, library luar | Fungsi murni yang mudah diuji dan diaudit. |

## 4. Alur satu request: dari halaman web sampai database

Contoh: **mahasiswa membuat tiket baru** (user story US1). Nama file ditulis agar bisa ditelusuri saat presentasi.

```text
[Browser]
 1. pages/CreateTicketPage.tsx    Mahasiswa mengisi form. Sebelum dikirim, form dicek dengan CreateTicketSchema
                                  dari @praditacare/shared (pesan error langsung muncul di bawah field).
 2. api/Client.ts                 Mengirim POST /api/tickets (multipart/form-data) + header Authorization: Bearer <JWT>.
                                  Saat dev, Vite meneruskan /api ke :4000; saat production, Nginx yang meneruskan.
[Server]
 3. App.ts                        Middleware global: helmet (header keamanan) -> RequestLogger -> CORS -> JSON parser.
                                  Lalu app.use("/api/tickets", Authenticate, TicketRoutes).
 4. middleware/Auth.ts            Authenticate: verifikasi JWT, muat user aktif ke req.AuthUser (401 bila gagal).
 5. routes/TicketRoutes.ts        POST "/" memasang rantai: RequireRole("STUDENT") -> UploadFiles -> ValidateBody -> handler.
    middleware/Auth.ts            RequireRole: selain mahasiswa ditolak 403. Peran TIDAK dicek di dalam handler.
    middleware/Upload.ts          Multer menyimpan lampiran ke uploads/YYYY/MM/<uuid>.ext, cek tipe & ukuran.
    middleware/Validate.ts        Menjalankan CreateTicketSchema yang SAMA dengan di browser (422 bila tidak valid).
 6. handler di TicketRoutes.ts    Ambil kategori dari database, lalu tanya aturan bisnis:
    shared/rules/TicketCreationRules.ts   CheckNewTicket(): kategori aktif? lokasi wajib diisi? -> Allowed / Reason.
 7. prisma.$transaction           Dalam SATU transaksi:
    services/TicketService.ts       NextTicketNumber() -> PC-2026-000042 (aman dari tabrakan)
    shared/rules/...                CalculateDueAt()   -> batas SLA = sekarang + SlaHours kategori
                                    INSERT Ticket, INSERT TicketStatusHistory (null -> OPEN), INSERT TicketAttachment
 8. Prisma.ts -> MySQL/MariaDB    Prisma menerjemahkan ke SQL sesuai prisma/schema.prisma.
 9. services/Mappers.ts           MapTicket(): ubah baris database menjadi model Ticket (shared/models) sambil
                                  menyaring data sesuai peran (pelapor anonim, kategori rahasia, tanpa PasswordHash).
10. Response 201 JSON             Browser menerima Ticket dan pindah ke halaman detail tiket.
[Bila gagal di langkah mana pun]
    middleware/ErrorHandler.ts    Semua error diubah ke satu format { Message, Errors? } dengan status yang tepat,
                                  file yang sudah terunggah dihapus, dan detail teknis hanya masuk log (security/SafeLog.ts).
    api/Client.ts                 Mengubahnya menjadi ApiError sehingga halaman bisa menampilkan pesan per field.
```

Poin yang layak ditekankan saat presentasi: **skema validasi dan aturan bisnis hanya ditulis sekali** di `shared`, lalu dipakai di langkah 1 (browser) dan langkah 5-7 (server). Validasi browser untuk kenyamanan pengguna; validasi server untuk keamanan, karena request bisa dikirim tanpa lewat browser.

## 5. Alasan setiap keputusan, alternatif, dan trade-off

### 5.1 Kenapa monorepo (satu repository, npm workspaces)?

**Alasan.** Frontend dan backend PraditaCare berbagi banyak hal: bentuk data tiket, daftar status, aturan transisi status, aturan SLA, skema validasi. Dalam satu repository, perubahan kontrak (misalnya menambah field `Location` pada tiket) dilakukan di satu commit yang sekaligus mengubah shared, api, dan web, lalu satu pipeline CI menguji semuanya. npm workspaces sudah bawaan npm, jadi tidak perlu alat tambahan.

**Alternatif yang tidak dipilih.**

| Alternatif | Kenapa tidak dipilih |
| --- | --- |
| Dua repository terpisah (frontend dan backend) | Tipe data harus disalin dua kali dan mudah tidak sinkron; satu fitur butuh dua PR yang harus di-merge bersamaan. Cocok untuk tim besar terpisah, bukan tim kecil tugas kuliah. |
| Satu folder datar tanpa pemisahan (mis. Next.js full-stack) | Lebih sedikit konfigurasi, tetapi batas "kode browser" vs "kode server" menjadi kabur, dan spesifikasi meminta Express + React terpisah. |
| Alat monorepo khusus (Nx, Turborepo) | Fitur cache/build graph tidak dibutuhkan untuk 3 paket; menambah konsep yang harus dipelajari. |

**Trade-off.** Ada satu langkah ekstra: `npm run build:shared` harus jalan dulu sebelum api/web, karena keduanya mengimpor hasil build shared (`dist/`). Skrip `npm run dev` dan `npm run build` sudah mengurus urutan ini.

### 5.2 Kenapa dipisah `apps/api` dan `apps/web`?

**Alasan.** Keduanya berjalan di tempat berbeda (server Node vs browser), punya dependency berbeda (Express, Prisma, bcrypt vs React, Tailwind), dan dibangun dengan alat berbeda (`tsc` vs Vite). Dengan dipisah, dependency server seperti `bcryptjs` atau `@prisma/client` tidak mungkin ikut terbawa ke bundle browser, dan rahasia seperti `JWT_SECRET` hanya ada di sisi api.

**Alternatif.** Menaruh React di dalam folder Express (`server/public`). Tidak dipilih karena build dan dependency tercampur. **Trade-off:** saat development ada dua proses (port 4000 dan 5173); diatasi dengan proxy Vite. Saat production, `Dockerfile` menggabungkan keduanya menjadi satu proses (API ikut menyajikan hasil build web), jadi pemisahan ini tidak menambah beban saat deploy.

### 5.3 Kenapa ada `packages/shared`, dan kenapa dibagi `models/enums/dto/validation/rules/constants/utils`?

**Alasan.** Spesifikasi mewajibkan model domain hanya didefinisikan sekali. Pembagian subfolder mengikuti **jenis isinya**, sehingga orang baru langsung tahu ke mana mencari:

| Subfolder | Isi | Pertanyaan yang dijawabnya |
| --- | --- | --- |
| `enums/` | nilai tetap | "Status tiket apa saja yang ada?" |
| `models/` | bentuk data API | "JSON tiket berisi field apa?" |
| `dto/` | bentuk request/response khusus | "Response login bentuknya apa?" |
| `validation/` | skema Zod | "Input apa yang dianggap valid?" |
| `rules/` | aturan bisnis per user story | "Boleh tidak aksi ini dilakukan, dan kenapa?" |
| `constants/` | tabel tetap | "Dari status X boleh pindah ke status apa?" |
| `utils/` | fungsi bantu murni | "Bagaimana menghitung status SLA / format tanggal?" |

`rules/` sengaja dipisah dari `validation/`: validasi memeriksa **bentuk** input (judul minimal 5 karakter), sedangkan rules memeriksa **keputusan bisnis** yang butuh konteks (tiket rahasia tidak boleh dilihat admin, rating rendah wajib alasan). Semua rules adalah fungsi murni yang mengembalikan `RuleResult` (`Allowed` + `Reason`), sehingga bisa diuji tanpa database.

**Alternatif.** Mengelompokkan per fitur (`shared/ticket/`, `shared/user/`). Tidak dipilih karena jumlah fitur masih sedikit dan hampir semua berkaitan dengan tiket, sehingga satu folder `ticket/` akan berisi hampir segalanya. **Trade-off:** satu fitur menyentuh beberapa subfolder (mis. model + schema + rule); daftar di bagian 6 membantu mengingatnya.

### 5.4 Kenapa di dalam api dipisah `routes/`, `middleware/`, `services/`, `security/`, `jobs/`?

Setiap folder menjawab satu pertanyaan berbeda:

| Folder | Tanggung jawab | Contoh | Kenapa dipisah |
| --- | --- | --- | --- |
| `routes/` | URL apa ada, urutan pemeriksaannya, dan apa yang dilakukan | `TicketRoutes.ts` | Satu file per resource memudahkan mencari "endpoint X ada di mana" (mengikuti pola REST: `/api/tickets` -> `TicketRoutes.ts`). |
| `middleware/` | Pemeriksaan yang sama untuk banyak endpoint | `Authenticate`, `RequireRole`, `ValidateBody`, `UploadFiles`, `ErrorHandler` | Spesifikasi mewajibkan peran dicek **di middleware, bukan di handler**. Pemeriksaan ditulis sekali, dipasang di banyak route, dan terlihat jelas dari deklarasi route. |
| `services/` | Logika non-HTTP yang dipakai ulang | `TicketScope` (hak akses per peran), `ApplyStatusChange`, `MapTicket` | Dipakai oleh beberapa route **dan** oleh job auto-close yang tidak punya request HTTP. Karena tidak bergantung Express, bisa diuji langsung. |
| `security/` | Utilitas keamanan murni | `SafeLog` (menyamarkan password/token di log), `AttemptLimiter`, `ConfigChecks`, `TokenRevocation` (token lama ditolak setelah ganti password) | Dipisah supaya mudah diaudit sebagai satu kelompok dan tidak tercampur logika bisnis. Murni (tanpa database), jadi mudah diuji. |
| `jobs/` | Proses yang berjalan sendiri, bukan karena request | `AutoCloseJob.ts` | Menegaskan bahwa kode ini dipicu waktu (cron), bukan pengguna. |

File di akar `src/` (`Config.ts`, `Prisma.ts`, `HttpError.ts`, `App.ts`, `index.ts`) adalah fondasi yang dipakai semua folder, jadi sengaja tidak dimasukkan ke salah satunya.

**Alternatif yang tidak dipilih.**

| Alternatif | Kenapa tidak dipilih |
| --- | --- |
| MVC klasik dengan `controllers/` + `models/` | Model data sudah dibuat Prisma dari `schema.prisma` dan model API ada di `shared`, sehingga folder `models/` di api akan kosong atau duplikat. Route Express sudah berperan sebagai controller. |
| Layer penuh `controllers/` + `services/` + `repositories/` | Untuk 7 resource, tiga lapis tambahan banyak berisi fungsi "oper saja" ke Prisma. Prisma sendiri sudah berperan sebagai repository yang type-safe. |
| Per fitur (`features/tickets/{routes,service,schema}`) | Bagus untuk aplikasi besar; untuk ukuran ini, pemisahan per lapisan lebih mudah dijelaskan dan sesuai pola yang dipelajari di kelas. Bisa dipindah ke pola ini nanti tanpa mengubah perilaku. |

**Trade-off.** Handler di `routes/` masih memanggil Prisma secara langsung untuk query yang hanya dipakai di satu tempat (lihat bagian 8). Itu pilihan sadar: logika yang dipakai ulang naik ke `services/`, keputusan bisnis naik ke `shared/rules`, sisanya tetap dekat dengan endpoint-nya.

### 5.5 Kenapa `prisma/` berbentuk seperti itu?

```text
apps/api/prisma/
├── schema.prisma          satu sumber kebenaran struktur tabel, relasi, index, enum
├── migrations/
│   ├── 20261103182703_init/migration.sql
│   └── 20261103185319_tambah_lokasi_laporan/migration.sql
└── seed.ts                data contoh (akun tiap peran, unit, kategori, tiket dengan timeline konsisten)
```

**Alasan.** Ini konvensi bawaan Prisma, jadi perintah `prisma migrate` dan `prisma generate` bekerja tanpa konfigurasi tambahan. Folder ini ada di dalam `apps/api` (bukan di root) karena **hanya api yang boleh menyentuh database**. Migration disimpan sebagai file SQL bertimestamp agar perubahan database bisa direview, diulang persis di laptop/CI/server (`npm run db:deploy`), dan menjadi riwayat (terlihat kapan kolom `Location` ditambahkan untuk fitur lokasi). Nama field di `schema.prisma` memakai PascalCase yang sama dengan JSON, sehingga mapper tidak perlu mengganti nama.

**Alternatif.** SQL manual tanpa ORM (lebih bebas, tetapi rawan SQL injection dan tidak ada tipe otomatis), atau `prisma db push` tanpa migration (cepat, tetapi tidak ada riwayat dan berbahaya di production). **Trade-off:** setiap ubah schema wajib membuat migration baru dan menjalankan `prisma generate`; versi Prisma dikunci (6.19.3) agar hasil generate sama di semua mesin.

### 5.6 Kenapa `deploy/` dan `docs/` dipisah dari kode aplikasi?

**`deploy/`.** Berisi cara *menjalankan* aplikasi di server (Docker Compose production, Nginx, systemd, sertifikat, skrip cek online, skrip CI), bukan cara aplikasi *bekerja*. Dipisah supaya (a) mengganti server (VPS, Raspberry Pi, Azure) tidak menyentuh kode aplikasi, (b) file sensitif seperti `deploy/.env` dan `deploy/nginx/certs` bisa di-ignore di satu tempat, dan (c) reviewer kode tidak terganggu konfigurasi server. `Dockerfile` dan `docker-compose.yml` tetap di root `praditacare/` karena Docker membutuhkan seluruh monorepo sebagai konteks build dan itu lokasi standar yang dicari orang.

**`docs/`.** Berisi penjelasan dan **bukti** (log test, screenshot, hasil verifikasi). Dikelompokkan **per tugas/pertemuan** (`mvp-v1/`, `security/`, `p11/`, ...) karena setiap tugas dinilai terpisah, sehingga dosen bisa membuka satu folder dan menemukan README, skrip verifikasi, dan bukti tugas itu bersama-sama. Skrip verifikasi sengaja disimpan bersama buktinya agar bukti bisa direproduksi.

**Alternatif.** Menaruh dokumentasi di wiki GitHub (terpisah dari versi kode, tidak ikut ter-review di PR) atau menaruh skrip deploy di root (bercampur dengan kode). **Trade-off:** `docs/` bertambah seiring tugas; untuk itu dokumen inti (ARSITEKTUR, PENJELASAN) diletakkan langsung di `docs/`, sedangkan arsip tugas di subfolder.

### 5.7 Kenapa susunan `apps/web/src` seperti itu?

| Folder | Alasan |
| --- | --- |
| `pages/` | Satu file per layar, diberi akhiran `Page` sehingga cocok dengan daftar route di `App.tsx`. |
| `components/` | Potongan UI yang dipakai lebih dari satu halaman; halaman boleh memakai komponen, tidak sebaliknya. |
| `api/Client.ts` | Satu-satunya tempat `fetch`. Token, base path deploy, logout otomatis saat 401, dan konversi error dikerjakan sekali di sini. |
| `auth/` | Status login dibutuhkan hampir semua halaman, jadi disediakan lewat React Context, bukan dioper dari halaman ke halaman. |

**Alternatif.** State manager (Redux/Zustand) atau React Query. Belum dibutuhkan: state global hanya user login, dan data lain dimuat per halaman. **Trade-off:** beberapa halaman besar (mis. `TicketDetailPage.tsx`) memuat logika tampilan dan pemanggilan API sekaligus; bila bertambah, bagian-bagiannya bisa dipecah ke `components/`.

### 5.8 Kenapa ada folder `tests/` di root monorepo?

Unit test biasa diletakkan **di sebelah file yang diuji** (`StatusChangeRules.ts` + `StatusChangeRules.test.ts`) agar mudah ditemukan dan ikut terlihat saat file diubah. Folder `tests/` hanya untuk test yang **memeriksa lintas paket**, yaitu aturan arsitektur di bagian 7, karena test itu tidak milik satu paket tertentu.

## 6. Menambah fitur baru: file ditaruh di mana

Urutan kerja yang disarankan, dari dalam ke luar. Contoh: fitur "pengumuman dari unit" (hipotetis).

| Langkah | Yang ditambah | Lokasi |
| --- | --- | --- |
| 1 | Tabel/kolom baru | `apps/api/prisma/schema.prisma`, lalu `npm run db:migrate` (membuat folder baru di `prisma/migrations/`). Tambah data contoh di `prisma/seed.ts` bila perlu. |
| 2 | Bentuk data API | `packages/shared/src/models/Announcement.ts` (+ enum baru di `enums/` bila ada) |
| 3 | Validasi input | `packages/shared/src/validation/AnnouncementSchemas.ts` |
| 4 | Aturan bisnis ("siapa boleh apa") | `packages/shared/src/rules/AnnouncementRules.ts` **+ `AnnouncementRules.test.ts` di sebelahnya** |
| 5 | Ekspor | tambahkan baris di `packages/shared/src/index.ts` |
| 6 | Endpoint | `apps/api/src/routes/AnnouncementRoutes.ts`, lalu pasang di `App.ts` (`app.use("/api/announcements", Authenticate, AnnouncementRoutes)`) |
| 7 | Logika yang dipakai >1 route/job | `apps/api/src/services/` (mis. mapper di `Mappers.ts`) |
| 8 | Pemeriksaan umum baru (bukan untuk satu endpoint saja) | `apps/api/src/middleware/` |
| 9 | Tugas terjadwal | `apps/api/src/jobs/` |
| 10 | Pemanggilan API dari web | lewat fungsi di `apps/web/src/api/Client.ts` |
| 11 | Layar baru | `apps/web/src/pages/AnnouncementsPage.tsx`, daftarkan di `App.tsx`, tambah menu di `components/Layout.tsx` |
| 12 | UI yang dipakai ulang | `apps/web/src/components/` |
| 13 | Penjelasan + bukti tugas | `docs/<nama-tugas>/README.md` dan `docs/<nama-tugas>/bukti/` |

Aturan singkat yang mudah diingat:

1. **Dipakai web dan api?** Taruh di `packages/shared`. **Hanya server?** `apps/api`. **Hanya tampilan?** `apps/web`.
2. **Keputusan bisnis** ("boleh/tidak") selalu jadi fungsi murni di `shared/rules` dan wajib punya unit test.
3. **Cek peran di middleware** (`RequireRole`), bukan `if (user.Role === ...)` di handler.
4. **Route tidak diimpor siapa pun** selain `App.ts`. Kalau ada logika route yang ingin dipakai di tempat lain, pindahkan ke `services/`.
5. **Nama file PascalCase**, route berakhiran `Routes.ts`, halaman berakhiran `Page.tsx`, test berakhiran `.test.ts` di sebelah file yang diuji.
6. Konfigurasi server baru masuk `deploy/`, bukan `src/`.

## 7. Aturan yang dijaga otomatis oleh test

[`tests/Arsitektur.test.ts`](../tests/Arsitektur.test.ts) membaca semua file sumber dan memeriksa:

| Test | Yang dicegah |
| --- | --- |
| `packages/shared` hanya bergantung pada `zod` | shared tidak sengaja mengimpor Express/Prisma sehingga web gagal build |
| `packages/shared` tidak mengimpor `apps/` | ketergantungan melingkar |
| `apps/web` hanya memakai React, router, shared | kode server atau rahasia ikut ke browser |
| `apps/api` tidak mengimpor kode frontend | backend bergantung pada UI |
| hanya `App.ts` yang memasang `routes/` | logika penting tersembunyi di dalam route lalu diimpor dari mana-mana |
| `services/` dan `security/` tanpa Express | logika tidak bisa dipakai job / tidak bisa diuji tanpa server |
| `security/` murni | utilitas keamanan bergantung pada database |
| konvensi nama file | `Routes.ts`, `Page.tsx`, PascalCase |

Test ini ikut dihitung di pipeline CI (job "Unit test"). Saat diuji dengan sengaja menambah `import express` ke `security/SafeLog.ts` dan mengimpor route dari `services/Health.ts`, 3 test langsung gagal; setelah dikembalikan, semuanya lulus lagi. Total unit test saat itu **242** (234 sebelumnya + 8 test arsitektur); setelah review Desember (issue #26-#40) menjadi **285**.

## 8. Kelemahan yang disadari

Bagian ini sengaja ditulis supaya keputusan di atas bisa dipertanggungjawabkan, bukan diklaim sempurna.

- **`routes/TicketRoutes.ts` paling besar (±370 baris)** karena tiket adalah inti aplikasi (daftar, buat, detail, assign, status, komentar, feedback, buka kembali). Keputusan bisnisnya sudah di `shared/rules` dan diuji, tetapi penyusunan query Prisma masih di handler. Bila endpoint tiket bertambah, langkah berikutnya adalah memecahnya (mis. `TicketCommentRoutes.ts`) atau memindahkan query ke `services/TicketService.ts`. Tidak dilakukan sekarang karena tidak ada test integrasi untuk route, sehingga risiko mengubah perilaku lebih besar daripada manfaatnya.
- **`docs/` berisi skrip** (`*.mjs`, `*.cjs`) selain dokumen. Itu disengaja (bukti harus bisa diulang), tetapi berarti `docs/` bukan "hanya teks". `docs/e2e-test.mjs` tetap di akar `docs/` karena dirujuk oleh banyak bukti tugas lama; memindahkannya akan merusak rujukan itu.
- **Build shared harus lebih dulu** (bagian 5.1). Sudah diotomatiskan di skrip `dev`, `build`, `typecheck`, dan pipeline.

## 9. Lampiran: isi tiap komponen dan alur lain

### packages/shared

| File | Fungsi |
| --- | --- |
| `enums/*` | Daftar nilai `UserRole`, `TicketStatus`, `TicketPriority`, `SlaStatus` sebagai array `as const` plus tipe. |
| `models/*` | Bentuk JSON yang dikirim API (PascalCase). Kontrak antara backend dan frontend. Tidak ada `PasswordHash`. |
| `dto/*` | Bentuk request/response: `LoginResponse`, `PagedResponse<T>`, `DashboardResponse`, `ErrorResponse`. |
| `validation/*` | Skema Zod. Backend memakainya di `ValidateBody`; frontend untuk validasi form sebelum kirim. Pesan error berbahasa Indonesia. |
| `rules/*` | Aturan per user story: `TicketCreationRules`, `StatusChangeRules`, `ReporterInteractionRules`, `FeedbackRules`, `PrivacyRules`, `UploadRules`, `FileSignatureRules`, `TicketHandlingRules` (pindah kategori, catatan perubahan, lepas penugasan staf; review Desember; `CanViewTicket` sama dengan `TicketScope` API), `AccountRules` (admin tidak mereset password akun sendiri). |
| `constants/TicketStatusTransitions.ts` | Tabel alur status yang boleh dilakukan staf/admin, status yang wajib catatan, batas 7 hari. |
| `utils/GetSlaStatus.ts` | Satu-satunya tempat aturan SLA (ON_TRACK, AT_RISK, OVERDUE, MET, BREACHED, CANCELLED). Ambang Berisiko memakai rentang SLA tiket (`DueAt - CreatedAt`). Dipakai backend dan frontend. |
| `utils/TicketCsv.ts`, `utils/CharCount.ts`, `utils/EmptyStateText.ts`, `utils/SelectOptions.ts` | Fungsi murni untuk fitur review Desember: export CSV, penghitung karakter, teks daftar kosong, pilihan dropdown nonaktif. |
| `utils/FormatDate.ts` | Menampilkan waktu UTC dalam zona `Asia/Jakarta`. |
| `utils/DashboardRange.ts`, `utils/SessionRules.ts` | Rentang tanggal default dashboard yang sama di web dan API; aturan kapan sesi login dianggap tidak berlaku (hanya 401). Audit 10 Desember. |

### apps/api

| Bagian | Fungsi |
| --- | --- |
| `prisma/schema.prisma` | Model database. Nama field PascalCase sama dengan JSON. Index untuk filter umum (UnitId+Status, DueAt, CreatedAt). |
| `prisma/seed.ts` | Data contoh. Timeline tiket (history, komentar, feedback) dibuat konsisten dengan waktu mundur dari sekarang. |
| `middleware/Auth.ts` | `Authenticate` memverifikasi JWT dan memuat user aktif ke `req.AuthUser`. `RequireRole(...)` menolak peran yang tidak cocok (403). |
| `middleware/Validate.ts` | Menjalankan skema Zod pada body; gagal -> 422. |
| `middleware/Upload.ts` | Multer: simpan ke `uploads/YYYY/MM/<uuid>.ext`, filter JPG/PNG/PDF, batas ukuran dan jumlah. |
| `middleware/ErrorHandler.ts` | Mengubah semua error ke format `{ Message, Errors? }` (400/401/403/404/409/413/422) dan menghapus file yang sudah terunggah bila request gagal. |
| `middleware/Handle.ts` | Pembungkus handler async agar error otomatis diteruskan ke `ErrorHandler`. |
| `services/TicketService.ts` | `TicketScope` (filter hak akses per peran), `LoadTicket`, `NextTicketNumber`, `ApplyStatusChange` (ubah status + tulis history dalam satu transaksi). |
| `services/Mappers.ts` | Mengubah entitas Prisma ke model shared sambil menyaring data (pelapor anonim, tiket rahasia dari admin). |
| `services/MasterData.ts` | Pemeriksaan data master yang dipakai lebih dari satu route (unit harus ada sebelum dipakai kategori atau staf). |
| `services/Includes.ts` | Daftar relasi Prisma yang selalu dimuat untuk tiket/komentar, agar mapper selalu menerima bentuk yang sama. |
| `services/Health.ts`, `StaticFiles.ts` | Cek kesehatan (termasuk database) dan aturan cache file web hasil build. |
| `security/*` | `SafeLog` (log terstruktur tanpa data sensitif), `AttemptLimiter` (batas percobaan login), `ConfigChecks` (tolak config lemah di production). |
| `jobs/AutoCloseJob.ts` | node-cron tiap jam menutup tiket RESOLVED tanpa feedback lebih dari 7 hari. |

### apps/web

| Bagian | Fungsi |
| --- | --- |
| `api/Client.ts` | Wrapper `fetch`: token, base path, `ApiError` berisi `Errors` per field, logout otomatis saat 401, unduh lampiran sebagai blob. |
| `auth/AuthContext.tsx` | Menyimpan user login dan token, `Login`, `Logout`, arah halaman awal sesuai peran. |
| `App.tsx` | Routing + guard `RequireRole` di sisi UI (backend tetap memeriksa ulang). |
| `components/Layout.tsx` | Navbar per peran + badge "Perlu tindakan". Menu hamburger di ponsel. |
| `components/Badges.tsx`, `Ui.tsx` | Badge status/SLA; Modal, ConfirmDialog, EmptyState, Alert, Pagination, StatCard. |
| `pages/*` | Login, Tiket Saya, Buat Tiket, Detail Tiket, Antrian Staf, Dashboard, Admin Unit/Kategori/User, Akun. |

### Alur lain

**Login.** Form mengirim `{ Email, Password }` (dicek `LoginSchema` di browser) -> `POST /api/auth/login` -> `ValidateBody(LoginSchema)` -> batas percobaan (`AttemptLimiter`) -> cari user, `bcrypt.compare` -> update `LastLoginAt` -> response `{ AccessToken, User }`. Mahasiswa diarahkan ke Tiket Saya, staf ke Antrian, admin ke Dashboard.

**Staf menangani.** Antrian `GET /api/tickets?AssigneeId=none&ActiveOnly=true&SortBy=DueAt` (`TicketScope` membatasi ke unit staf). Ubah status `PUT /api/tickets/:Id/status` -> `PlanStatusChange` (shared/rules) -> `ApplyStatusChange` mengisi `FirstResponseAt` sekali dan menulis history. Komentar internal tidak pernah dikirim ke mahasiswa. Mahasiswa membalas saat `WAITING_REPORTER` -> otomatis kembali `IN_PROGRESS`.

**Mahasiswa menutup.** Feedback `POST /api/tickets/:Id/feedback` (rating 1-5, rating rendah wajib alasan) -> `TicketFeedback` + status `CLOSED` dalam satu transaksi. Atau "Buka Kembali" dalam 7 hari. Tanpa tindakan 7 hari -> job auto-close.

**Dashboard.** `GET /api/dashboard?From&To&UnitId` -> hitung `GetSlaStatus` per tiket -> ringkasan per unit, per kategori, dan lokasi rawan. Staf dipaksa ke unitnya sendiri.

### Aturan privasi yang diterapkan di Mappers

| Kasus | Mahasiswa pelapor | Staf unit | Admin |
| --- | --- | --- | --- |
| Tiket anonim | Lihat nama sendiri | "Anonim" | "Anonim" |
| Tiket kategori rahasia | Lihat semua | Lihat semua | Hanya nomor, status, SLA |
| Komentar internal | Tidak pernah dikirim | Terlihat | Terlihat |
