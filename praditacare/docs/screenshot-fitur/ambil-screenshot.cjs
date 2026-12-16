// Ambil screenshot seluruh fitur PraditaCare per peran (Playwright).
// Pemakaian (dari folder praditacare/, database baru di-seed, `npm run dev:api` dan `npm run dev:web` jalan):
//   node docs/screenshot-fitur/ambil-screenshot.cjs
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");
const Web = process.env.WEB_URL ?? "http://localhost:5173";
const Out = path.join(__dirname, "gambar");
const Password = "Pradita123!";
let n = 0;
const Shot = async (page, name, full = true) => {
  n++;
  const file = `${String(n).padStart(2, "0")}-${name}.png`;
  // Gulir ke atas dulu supaya header sticky tidak ikut tergambar di tengah halaman.
  if (full) await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(Out, file), fullPage: full });
  console.log("OK ", file);
};

async function Login(browser, email, home, ctxOpts = { viewport: { width: 1366, height: 860 } }) {
  const context = await browser.newContext({ deviceScaleFactor: 1, ...ctxOpts });
  const page = await context.newPage();
  await page.goto(`${Web}/login`, { waitUntil: "networkidle" });
  await page.fill("input[type=email]", email);
  await page.fill("input[type=password]", Password);
  await page.click("button[type=submit]");
  await page.waitForURL(`**${home}`);
  await page.waitForLoadState("networkidle");
  return page;
}
const Go = async (page, p) => { await page.goto(`${Web}${p}`, { waitUntil: "networkidle" }); };

(async () => {
  fs.rmSync(Out, { recursive: true, force: true });
  fs.mkdirSync(Out, { recursive: true });
  const browser = await chromium.launch();

  // ---------- Login ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    const page = await ctx.newPage();
    await Go(page, "/login");
    await Shot(page, "login", false);
    await page.fill("input[type=email]", "budi@student.pradita.ac.id");
    await page.fill("input[type=password]", "salah-password");
    await page.click("button[type=submit]");
    await page.getByText(/salah|tidak valid|gagal/i).first().waitFor();
    await Shot(page, "login-gagal-password-salah", false);
    await ctx.close();
  }

  // ---------- Mahasiswa (Budi) ----------
  const budi = await Login(browser, "budi@student.pradita.ac.id", "/tiket-saya");
  await budi.locator("table tbody tr").first().waitFor();
  await Shot(budi, "mahasiswa-tiket-saya");
  await budi.getByRole("button", { name: "Diproses", exact: true }).click();
  await budi.waitForLoadState("networkidle");
  await Shot(budi, "mahasiswa-tiket-saya-filter-status");
  await budi.getByRole("button", { name: "Semua", exact: true }).click().catch(() => {});
  await budi.fill("input[aria-label='Cari tiket']", "AC");
  await budi.getByRole("button", { name: "Cari" }).click();
  await budi.waitForLoadState("networkidle");
  await Shot(budi, "mahasiswa-tiket-saya-pencarian");

  await Go(budi, "/tiket-baru");
  await Shot(budi, "mahasiswa-buat-tiket-form");
  await budi.getByRole("button", { name: "Kirim Tiket" }).click();
  await budi.waitForTimeout(300);
  await Shot(budi, "mahasiswa-buat-tiket-validasi");
  await budi.selectOption("#category", { label: (await budi.locator("#category option", { hasText: "Kerusakan Fasilitas" }).first().textContent()).trim() });
  await budi.fill("#location", "Gedung A lantai 3, ruang 305");
  await budi.fill("#title", "Lampu ruang 305 mati");
  await budi.fill("#description", "Sejak kemarin pagi dua lampu di bagian belakang ruang 305 mati, kelas sore jadi gelap.");
  await budi.getByRole("button", { name: "Tinggi", exact: true }).click();
  await Shot(budi, "mahasiswa-buat-tiket-terisi");
  await budi.getByRole("button", { name: "Kirim Tiket" }).click();
  await budi.waitForURL(/\/tiket\/\d+/);
  await budi.waitForLoadState("networkidle");
  const newTicketUrl = new URL(budi.url()).pathname;
  await Shot(budi, "mahasiswa-tiket-berhasil-dibuat");

  // Komentar mahasiswa
  await budi.fill("textarea[placeholder='Tulis komentar...']", "Tambahan: saklar lampu juga sudah dicoba, tetap tidak menyala.");
  await budi.getByRole("button", { name: /Kirim|Komentar/ }).last().click();
  await budi.waitForLoadState("networkidle");
  await budi.getByText("saklar lampu juga").first().waitFor();
  await Shot(budi, "mahasiswa-detail-tiket-komentar");

  // Batalkan tiket (dialog konfirmasi, tidak dijalankan)
  await budi.getByRole("button", { name: "Batalkan Tiket" }).click();
  await budi.getByText("Batalkan tiket ini?").waitFor();
  await Shot(budi, "mahasiswa-dialog-batalkan-tiket", false);
  await budi.keyboard.press("Escape");
  await budi.getByRole("button", { name: "Batal", exact: true }).click().catch(() => {});

  await Go(budi, "/tiket/6");
  await Shot(budi, "mahasiswa-detail-tiket-diproses");
  await Go(budi, "/tiket/1");
  await Shot(budi, "mahasiswa-detail-tiket-selesai-dinilai");
  await Go(budi, "/akun");
  await Shot(budi, "mahasiswa-akun");

  // ---------- Mahasiswa (Siti): rating tiket RESOLVED ----------
  const siti = await Login(browser, "siti@student.pradita.ac.id", "/tiket-saya");
  await Go(siti, "/tiket/4");
  await Shot(siti, "mahasiswa-form-penilaian");
  await siti.getByRole("button", { name: "Rating 2" }).click();
  await siti.getByRole("button", { name: /Kirim Penilaian|Kirim/ }).last().click();
  await siti.waitForTimeout(400);
  await Shot(siti, "mahasiswa-penilaian-rendah-wajib-alasan");
  await siti.getByRole("button", { name: "Rating 5" }).click();
  await siti.fill("textarea[placeholder='Komentar (opsional)']", "Cepat dan jelas, terima kasih!");
  await siti.getByRole("button", { name: /Kirim Penilaian|Kirim/ }).last().click();
  await siti.getByText("Penilaian", { exact: true }).waitFor();
  await siti.waitForLoadState("networkidle");
  await Shot(siti, "mahasiswa-penilaian-terkirim");

  // ---------- Staf Sarpras ----------
  const staf = await Login(browser, "staf.sarpras@pradita.ac.id", "/antrian");
  await staf.locator("table tbody tr").first().waitFor();
  await Shot(staf, "staf-antrian");
  await Go(staf, "/dashboard");
  await Shot(staf, "staf-dashboard");
  await Go(staf, newTicketUrl);
  await Shot(staf, "staf-detail-tiket-tindakan");
  await staf.getByRole("button", { name: "Diproses", exact: true }).click();
  await Shot(staf, "staf-dialog-ubah-status", false);
  await staf.locator("[role=dialog] textarea, .fixed textarea").first().fill("Teknisi dijadwalkan cek hari ini pukul 13.00.");
  await staf.getByRole("button", { name: /Simpan|Ya|Ubah/ }).last().click();
  await staf.waitForLoadState("networkidle");
  await staf.waitForTimeout(500);
  await Shot(staf, "staf-status-diubah-diproses");
  await staf.fill("textarea[placeholder='Tulis komentar...']", "Cek stok lampu TL 36W di gudang sebelum ke lokasi.");
  await staf.getByLabel(/internal/i).check().catch(async () => { await staf.locator("label", { hasText: /internal/i }).locator("input").check(); });
  await staf.getByRole("button", { name: /Kirim|Komentar/ }).last().click();
  await staf.getByText("Cek stok lampu").first().waitFor();
  await Shot(staf, "staf-catatan-internal");
  await staf.fill("textarea[placeholder='Tulis komentar...']", "Lampu sudah diganti, silakan dicek kembali.");
  await staf.getByRole("button", { name: /Kirim|Komentar/ }).last().click();
  await staf.getByText("Lampu sudah diganti").first().waitFor();
  await staf.getByRole("button", { name: "Selesai", exact: true }).click();
  await staf.locator("[role=dialog] textarea, .fixed textarea").first().fill("Dua lampu TL diganti baru.").catch(() => {});
  await staf.getByRole("button", { name: /Simpan|Ya|Ubah/ }).last().click();
  await staf.waitForLoadState("networkidle");
  await staf.waitForTimeout(500);
  await Shot(staf, "staf-tiket-diselesaikan");

  // ---------- Admin ----------
  const admin = await Login(browser, "admin@pradita.ac.id", "/dashboard");
  await Shot(admin, "admin-dashboard");
  await Go(admin, "/antrian");
  await admin.locator("table tbody tr").first().waitFor();
  await Shot(admin, "admin-antrian-semua-tiket");
  await Go(admin, "/tiket/10");
  await Shot(admin, "admin-detail-tiket-konseling-rahasia");
  await Go(admin, "/tiket/9");
  await Shot(admin, "admin-detail-tiket-tugaskan-petugas");
  await Go(admin, "/admin/user");
  await admin.locator("table tbody tr").first().waitFor();
  await Shot(admin, "admin-kelola-user");
  await admin.getByRole("button", { name: /Tambah/ }).first().click();
  await Shot(admin, "admin-tambah-user", false);
  await admin.keyboard.press("Escape");
  await admin.getByRole("button", { name: "Batal", exact: true }).click().catch(() => {});
  await Go(admin, "/admin/unit");
  await admin.locator("table tbody tr").first().waitFor();
  await Shot(admin, "admin-kelola-unit");
  await admin.getByRole("button", { name: /Tambah/ }).first().click();
  await Shot(admin, "admin-tambah-unit", false);
  await admin.keyboard.press("Escape");
  await admin.getByRole("button", { name: "Batal", exact: true }).click().catch(() => {});
  await Go(admin, "/admin/kategori");
  await admin.locator("table tbody tr").first().waitFor();
  await Shot(admin, "admin-kelola-kategori");
  await admin.getByRole("button", { name: /Tambah/ }).first().click();
  await Shot(admin, "admin-tambah-kategori", false);

  // ---------- Mobile ----------
  const phone = devices["iPhone 13"];
  {
    const ctx = await browser.newContext({ ...phone });
    const page = await ctx.newPage();
    await Go(page, "/login");
    await Shot(page, "mobile-login", false);
    await ctx.close();
  }
  const mb = await Login(browser, "budi@student.pradita.ac.id", "/tiket-saya", { ...phone });
  await Shot(mb, "mobile-tiket-saya");
  await mb.getByRole("button", { name: "Menu", exact: true }).click();
  await Shot(mb, "mobile-menu", false);
  await Go(mb, "/tiket-baru");
  await Shot(mb, "mobile-buat-tiket");
  await Go(mb, newTicketUrl);
  await Shot(mb, "mobile-detail-tiket");
  const ma = await Login(browser, "admin@pradita.ac.id", "/dashboard", { ...phone });
  await Shot(ma, "mobile-admin-dashboard");

  await browser.close();
  console.log(`Selesai: ${n} screenshot di ${Out}`);
})().catch((e) => { console.error(e); process.exit(1); });
