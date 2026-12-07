// Verifikasi UI putaran review Desember 2026 lewat browser (Playwright) + screenshot ke bukti/.
// Pemakaian (dari folder praditacare/, database baru di-seed, `npm run dev:api` dan `npm run dev:web` jalan):
//   node docs/review-desember/verify-ui.cjs
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const Web = process.env.WEB_URL ?? "http://localhost:5173";
const Api = `${Web}/api`;
const Shots = path.join(__dirname, "bukti");
let pass = 0, fail = 0;
const Check = (id, name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  [${id}] ${name}${detail ? `  -> ${detail}` : ""}`); ok ? pass++ : fail++; };

async function Call(token, method, p, body) {
  const r = await fetch(`${Api}${p}`, { method, headers: { Authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json();
}
const Token = async (email) => (await (await fetch(`${Api}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ Email: email, Password: "Pradita123!" }) })).json()).AccessToken;

async function LoginPage(browser, email, home) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 860 }, acceptDownloads: true });
  const page = await context.newPage();
  await page.goto(`${Web}/login`, { waitUntil: "networkidle" });
  await page.fill("input[type=email]", email);
  await page.fill("input[type=password]", "Pradita123!");
  await page.click("button[type=submit]");
  await page.waitForURL(`**${home}`);
  return page;
}
const Shot = (page, name) => page.screenshot({ path: path.join(Shots, name), fullPage: false });

(async () => {
  fs.mkdirSync(Shots, { recursive: true });
  const browser = await chromium.launch();
  const admin = await Token("admin@pradita.ac.id");
  const budiToken = await Token("budi@student.pradita.ac.id");
  const cats = await Call(admin, "GET", "/categories");
  const itCat = cats.find((c) => c.Name === "Akun & Email Kampus");

  // ---------- Mahasiswa ----------
  const budi = await LoginPage(browser, "budi@student.pradita.ac.id", "/tiket-saya");
  await budi.locator("table tbody tr").first().waitFor();

  // #31 gagal memuat -> ErrorState + Coba lagi (bukan spinner), lalu pulih tanpa error lama
  await budi.route("**/api/tickets?*", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ Message: "Database sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi." }) }));
  await budi.getByRole("button", { name: "Terbuka", exact: true }).click();
  await budi.getByText("Data gagal dimuat").waitFor();
  const spinner = await budi.getByText("Memuat...").count();
  Check("#31", "Gagal memuat: pesan + tombol Coba lagi, tanpa spinner", spinner === 0 && (await budi.getByRole("button", { name: "Coba lagi" }).count()) === 1, `spinner=${spinner}`);
  await Shot(budi, "ui-31-tiket-saya-gagal-muat.png");
  await budi.unroute("**/api/tickets?*");
  await budi.getByRole("button", { name: "Coba lagi" }).click();
  await budi.locator("table tbody tr").first().waitFor();
  Check("#31", "Setelah Coba lagi: data tampil dan pesan error hilang", (await budi.getByText("Data gagal dimuat").count()) === 0);

  // #32 filter status tanpa hasil
  const counts = {};
  for (const s of ["OPEN", "IN_PROGRESS", "WAITING_REPORTER", "RESOLVED", "CLOSED", "REJECTED"]) counts[s] = (await Call(budiToken, "GET", `/tickets?Status=${s}`)).TotalItems;
  const labels = { OPEN: "Terbuka", IN_PROGRESS: "Diproses", WAITING_REPORTER: "Menunggu Pelapor", RESOLVED: "Selesai", CLOSED: "Ditutup", REJECTED: "Ditolak" };
  const emptyStatus = Object.keys(counts).find((s) => counts[s] === 0);
  await budi.getByRole("button", { name: labels[emptyStatus], exact: true }).click();
  await budi.getByText(`Tidak ada tiket berstatus ${labels[emptyStatus]}`).waitFor();
  Check("#32", `Filter ${labels[emptyStatus]} kosong: bukan 'Belum ada tiket'`, (await budi.getByText("Belum ada tiket").count()) === 0);
  await Shot(budi, "ui-32-filter-kosong.png");
  await budi.getByRole("button", { name: "Tampilkan semua tiket" }).click();
  await budi.locator("table tbody tr").first().waitFor();
  Check("#32", "Tombol 'Tampilkan semua tiket' mengembalikan daftar", true);

  // #37 pencarian Tiket Saya
  const mine = (await Call(budiToken, "GET", "/tickets?PageSize=1")).Items[0];
  await budi.fill("input[aria-label='Cari tiket']", "tidak-ada-yang-cocok");
  await budi.getByRole("button", { name: "Cari" }).click();
  await budi.getByText('Tidak ada tiket yang cocok dengan "tidak-ada-yang-cocok"').waitFor();
  Check("#37", "Pencarian tanpa hasil menyebut kata kunci", true);
  await budi.fill("input[aria-label='Cari tiket']", mine.TicketNumber);
  await budi.getByRole("button", { name: "Cari" }).click();
  await budi.locator("table tbody tr", { hasText: mine.TicketNumber }).waitFor();
  const rows = await budi.locator("table tbody tr").count();
  Check("#37", `Cari ${mine.TicketNumber}: tepat 1 tiket`, rows === 1, `${rows} baris`);
  await Shot(budi, "ui-37-cari-tiket-saya.png");

  // #39 penghitung karakter
  await budi.goto(`${Web}/tiket-baru`, { waitUntil: "networkidle" });
  await budi.fill("#title", "AC");
  const counter = await budi.locator("#title-count").innerText();
  const red = await budi.locator("#title-count").evaluate((el) => el.className.includes("text-red-600"));
  Check("#39", "Judul 2 karakter: '2 / 200 karakter · kurang 3 lagi' berwarna merah", counter === "2 / 200 karakter · kurang 3 lagi" && red, counter);
  await budi.fill("#title", "AC ruang 301 mati");
  await budi.fill("#description", "AC di ruang 301 tidak dingin sejak pagi.");
  Check("#39", "Deskripsi dihitung: 40 / 5.000 karakter", (await budi.locator("#description-count").innerText()) === "40 / 5.000 karakter");
  await Shot(budi, "ui-39-penghitung-karakter.png");

  // #36 batalkan tiket
  const created = await Call(budiToken, "POST", "/tickets", { Title: "Lupa password LMS", Description: "Tidak bisa login LMS sejak tadi pagi.", CategoryId: itCat.Id });
  await budi.goto(`${Web}/tiket/${created.Id}`, { waitUntil: "networkidle" });
  await budi.getByRole("button", { name: "Batalkan Tiket" }).click();
  await budi.locator(".fixed textarea, [role=dialog] textarea").first().fill("Sudah bisa login lagi setelah reset dari HP");
  await Shot(budi, "ui-36-dialog-batalkan.png");
  await budi.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await budi.getByText("Dibatalkan oleh pelapor: Sudah bisa login lagi setelah reset dari HP").waitFor();
  Check("#36", "Tiket dibatalkan: status Ditutup + alasan di timeline", (await budi.getByText("Ditutup").count()) > 0);
  Check("#36", "Tombol Batalkan hilang setelah ditutup", (await budi.getByRole("button", { name: "Batalkan Tiket" }).count()) === 0);
  await Shot(budi, "ui-36-tiket-dibatalkan.png");

  // ---------- Staf ----------
  const staff = await LoginPage(browser, "staf.it@pradita.ac.id", "/antrian");
  const target = await Call(budiToken, "POST", "/tickets", { Title: "Email kampus penuh", Description: "Kotak masuk email kampus penuh, tidak bisa terima email.", CategoryId: itCat.Id });

  // #34 notice hilang
  await staff.goto(`${Web}/tiket/${target.Id}`, { waitUntil: "networkidle" });
  await staff.locator("label:has-text('Prioritas') + select").selectOption("HIGH");
  await staff.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await staff.getByText("Perubahan berhasil disimpan.").waitFor();
  // #35 terlihat di UI: catatan internal perubahan prioritas
  await staff.getByText("Prioritas diubah dari Sedang ke Tinggi.").waitFor();
  Check("#35", "Timeline staf menampilkan catatan 'Prioritas diubah dari Sedang ke Tinggi.'", true);
  await Shot(staff, "ui-35-catatan-prioritas.png");
  await staff.getByRole("button", { name: "Diproses", exact: true }).click();
  Check("#34", "Notice sukses hilang saat tindakan baru dibuka", (await staff.getByText("Perubahan berhasil disimpan.").count()) === 0);
  await staff.getByRole("button", { name: "Batal" }).click();
  await staff.locator("label:has-text('Prioritas') + select").selectOption("URGENT");
  await staff.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await staff.getByText("Perubahan berhasil disimpan.").waitFor();
  await staff.waitForTimeout(5600);
  Check("#34", "Notice sukses hilang sendiri setelah 5 detik", (await staff.getByText("Perubahan berhasil disimpan.").count()) === 0);

  // #33 kategori nonaktif tetap tampil di dropdown
  const body = (c, IsActive) => ({ UnitId: c.UnitId, Name: c.Name, Description: c.Description, SlaHours: c.SlaHours, IsConfidential: c.IsConfidential, RequiresLocation: c.RequiresLocation, IsActive });
  await Call(admin, "PUT", `/categories/${itCat.Id}`, body(itCat, false));
  await staff.goto(`${Web}/tiket/${target.Id}`, { waitUntil: "networkidle" });
  await staff.waitForTimeout(500);
  const shown = await staff.locator("label:has-text('Pindah kategori') + select").evaluate((el) => el.options[el.selectedIndex].text);
  Check("#33", "Dropdown kategori menunjukkan kategori tiket walau nonaktif", shown === "Akun & Email Kampus (IT) (nonaktif)", shown);
  await staff.locator("label:has-text('Pindah kategori') + select").scrollIntoViewIfNeeded();
  await Shot(staff, "ui-33-kategori-nonaktif.png");
  await Call(admin, "PUT", `/categories/${itCat.Id}`, body(itCat, true));

  // #38 export CSV dari antrian
  await staff.goto(`${Web}/antrian`, { waitUntil: "networkidle" });
  await staff.getByRole("button", { name: "Semua Tiket Unit" }).click();
  await staff.waitForLoadState("networkidle");
  const [download] = await Promise.all([staff.waitForEvent("download"), staff.getByRole("button", { name: "Export CSV" }).click()]);
  const file = path.join(Shots, "contoh-export-antrian.csv");
  await download.saveAs(file);
  const csv = fs.readFileSync(file, "utf8");
  const lines = csv.trim().split(/\r?\n/);
  Check("#38", "File CSV terunduh dengan nama antrian-tiket-<tanggal>.csv", /^antrian-tiket-\d{4}-\d{2}-\d{2}\.csv$/.test(download.suggestedFilename()), download.suggestedFilename());
  Check("#38", "Isi CSV: BOM + judul kolom + baris tiket unit IT", csv.startsWith("﻿Nomor;Judul") && lines.length > 1 && lines.slice(1).every((l) => l.includes(";IT;")), `${lines.length - 1} baris`);
  await Shot(staff, "ui-38-tombol-export.png");

  await browser.close();
  console.log(`\nHasil: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
