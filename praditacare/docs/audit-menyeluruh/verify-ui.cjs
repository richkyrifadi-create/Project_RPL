// Verifikasi UI audit menyeluruh 10 Des 2026 (issue #46, #48, #50, #51, #52) dengan Playwright + screenshot ke bukti/.
// Pemakaian (dari folder praditacare/, database baru di-seed, `npm run dev:api` dan `npm run dev:web` jalan):
//   node docs/audit-menyeluruh/verify-ui.cjs
// #46 butuh perintah untuk mematikan/menyalakan database, mis.:
//   DB_STOP_CMD="docker stop praditacare-db" DB_START_CMD="docker start praditacare-db" node docs/audit-menyeluruh/verify-ui.cjs
const path = require("node:path");
const { execSync } = require("node:child_process");
const { chromium } = require("playwright");
const Web = process.env.WEB_URL ?? "http://localhost:5173";
const Out = path.join(__dirname, "bukti");
let pass = 0, fail = 0, skip = 0;
const Check = (name, ok, detail = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}  -> ${detail}`); };
const Sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function LoginPage(browser, email, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${Web}/login`);
  await page.fill("input[type=email]", email);
  await page.fill("input[type=password]", "Pradita123!");
  await page.click("button[type=submit]");
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
  return page;
}

async function WaitHealthy() {
  for (let i = 0; i < 60; i++) {
    const ok = await fetch(`${Web}/api/health`).then((r) => r.ok).catch(() => false);
    if (ok) return;
    await Sleep(1000);
  }
}

(async () => {
  const browser = await chromium.launch();

  // #46: sesi tidak hilang saat database mati sementara
  if (process.env.DB_STOP_CMD && process.env.DB_START_CMD) {
    const page = await LoginPage(browser, "budi@student.pradita.ac.id");
    execSync(process.env.DB_STOP_CMD);
    await page.reload();
    await page.getByRole("button", { name: "Coba lagi" }).waitFor({ timeout: 15000 });
    const tokenKept = await page.evaluate(() => !!localStorage.getItem("praditacare.token"));
    await page.screenshot({ path: path.join(Out, "ui-46-server-tidak-terhubung.png") });
    Check("[#46] Database mati: pesan + tombol Coba lagi, token tetap tersimpan", tokenKept && !page.url().endsWith("/login"), page.url());
    execSync(process.env.DB_START_CMD);
    await WaitHealthy();
    await page.getByRole("button", { name: "Coba lagi" }).click();
    await page.getByText("Tiket Saya").first().waitFor({ timeout: 15000 });
    Check("[#46] Setelah database pulih, Coba lagi langsung masuk tanpa login ulang", page.url().includes("/tiket-saya"), page.url());
    await page.close();
  } else {
    skip++;
    console.log("SKIP  [#46] DB_STOP_CMD/DB_START_CMD tidak diisi");
  }

  // #48: staf memindahkan tiket ke unit lain
  const student = await LoginPage(browser, "siti@student.pradita.ac.id");
  const token = await student.evaluate(() => localStorage.getItem("praditacare.token"));
  const categories = await (await fetch(`${Web}/api/categories`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const itCategory = categories.find((c) => c.UnitName === "IT" && !c.IsConfidential && !c.RequiresLocation);
  const body = new FormData();
  body.append("Title", "Email kampus tidak bisa login"); body.append("Description", "Sejak kemarin email kampus menolak password saya");
  body.append("CategoryId", String(itCategory.Id));
  const ticket = await (await fetch(`${Web}/api/tickets`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body })).json();
  await student.close();
  const staff = await LoginPage(browser, "staf.it@pradita.ac.id");
  await staff.goto(`${Web}/tiket/${ticket.Id}`);
  const categorySelect = staff.locator("select").last();
  await categorySelect.waitFor();
  const target = (await categorySelect.locator("option").allTextContents()).find((o) => o.includes("(Akademik)"));
  await categorySelect.selectOption({ label: target });
  await staff.locator("[role=dialog] button.btn-primary, .fixed button.btn-primary").last().click();
  await staff.waitForURL(/\/antrian$/, { timeout: 10000 });
  await staff.getByText(`Tiket ${ticket.TicketNumber} dipindahkan`).waitFor({ timeout: 10000 });
  await staff.locator("table, .card p").last().waitFor();
  const text = await staff.innerText("main");
  await staff.screenshot({ path: path.join(Out, "ui-48-pindah-unit-kembali-ke-antrian.png") });
  Check("[#48] Setelah pindah unit: kembali ke Antrian dengan pesan, tanpa 'Tiket tidak ditemukan'",
    text.includes(`Tiket ${ticket.TicketNumber} dipindahkan ke unit Akademik`) && !text.includes("Tiket tidak ditemukan"), staff.url());

  // #50: dashboard satu request (dev StrictMode menjalankan effect 2x, jadi yang dihitung adalah variasi URL)
  const urls = [];
  staff.on("request", (r) => { if (/\/api\/dashboard(\?|$)/.test(r.url())) urls.push(r.url().split("/api")[1]); });
  await staff.goto(`${Web}/dashboard`);
  await staff.getByText("Total tiket").waitFor();
  await Sleep(1000);
  Check("[#50] Dashboard dibuka: semua request memakai rentang yang sama (tidak ada request ulang tanpa/ dengan tanggal lain)",
    new Set(urls).size === 1 && urls[0].includes("From="), JSON.stringify(urls));
  await staff.close();

  // #51 dan #52
  const admin = await LoginPage(browser, "admin@pradita.ac.id");
  await admin.goto(`${Web}/admin/user`);
  const ownRow = admin.locator("tr", { hasText: "admin@pradita.ac.id" });
  await ownRow.waitFor();
  Check("[#51] Baris akun sendiri tanpa tombol Reset Password/Nonaktifkan",
    (await ownRow.getByText("Reset Password").count()) === 0 && (await ownRow.getByText("Akun Anda").count()) === 1);
  await admin.close();
  for (const [email, width] of [["staf.it@pradita.ac.id", 360], ["admin@pradita.ac.id", 320], ["admin@pradita.ac.id", 768]]) {
    const page = await LoginPage(browser, email, width);
    await page.goto(`${Web}/antrian`);
    await page.locator(".card.grid").waitFor();
    const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, width: document.documentElement.clientWidth }));
    if (width === 360) await page.screenshot({ path: path.join(Out, "ui-52-antrian-ponsel-360.png") });
    if (width === 768) await page.screenshot({ path: path.join(Out, "ui-52-antrian-admin-tablet-768.png") });
    Check(`[#52] Antrian ${email.split("@")[0]} ${width}px tidak bisa digeser ke samping`, size.scroll <= size.width, JSON.stringify(size));
    await page.close();
  }

  await browser.close();
  console.log(`\nHasil: ${pass} PASS, ${fail} FAIL${skip ? `, ${skip} SKIP` : ""}`);
  process.exit(fail ? 1 : 0);
})();
