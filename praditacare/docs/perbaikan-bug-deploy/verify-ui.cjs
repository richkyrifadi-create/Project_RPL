// Verifikasi UI untuk #15, #19, #20 lewat browser (Playwright) pada stack deploy sub-path.
// Pemakaian (dari folder praditacare/): node docs/perbaikan-bug-deploy/verify-ui.cjs
const { execSync } = require("node:child_process");
const { chromium } = require("playwright");
const Base = process.env.DEPLOY_URL ?? "https://localhost:8443/praditacare";
let pass = 0, fail = 0;
const Check = (issue, name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  #${issue} ${name}${detail ? `  -> ${detail}` : ""}`); ok ? pass++ : fail++; };

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1366, height: 820 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  await page.goto(`${Base}/login`, { waitUntil: "networkidle" });
  await page.fill("input[type=email]", "admin@pradita.ac.id");
  await page.fill("input[type=password]", "Pradita123!");
  await page.click("button[type=submit]");
  await page.waitForURL("**/dashboard");
  await page.getByText("Total tiket").waitFor();

  // #15 rentang terbalik di dashboard
  await page.fill("input[aria-label='Sampai tanggal']", "2026-01-01");
  await page.fill("input[aria-label='Dari tanggal']", "2026-12-31");
  await page.getByText("Tanggal awal tidak boleh setelah tanggal akhir").waitFor({ timeout: 10000 });
  Check(15, "Dashboard menampilkan pesan rentang tanggal terbalik", true);

  // #20 setelah tanggal diperbaiki, alert lama hilang dan data tampil
  await page.fill("input[aria-label='Dari tanggal']", "2026-01-01");
  await page.fill("input[aria-label='Sampai tanggal']", "2026-12-31");
  await page.getByText("Total tiket").waitFor();
  await page.waitForLoadState("networkidle");
  const left = await page.getByText("Tanggal awal tidak boleh setelah tanggal akhir").count();
  Check(20, "Alert error lama hilang setelah data berhasil dimuat", left === 0, `alert tersisa: ${left}`);

  // #19 app mati -> pesan jelas (502 dari Nginx), bukan 'Terjadi kesalahan (502)'
  execSync("docker stop praditacare-app-1", { stdio: "ignore" });
  await page.fill("input[aria-label='Dari tanggal']", "2026-02-01");
  await page.getByText("Server sedang tidak tersedia").first().waitFor({ timeout: 20000 });
  const texts = (await page.locator("body").innerText());
  Check(19, "App mati: pesan 'Server sedang tidak tersedia...'", !/Terjadi kesalahan \(50\d\)/.test(texts));
  execSync("docker start praditacare-app-1", { stdio: "ignore" });
  for (let i = 0; i < 60; i++) {
    if (execSync("docker inspect -f '{{.State.Health.Status}}' praditacare-app-1").toString().trim() === "healthy") break;
    await page.waitForTimeout(2000);
  }
  await page.fill("input[aria-label='Dari tanggal']", "2026-03-01");
  await page.getByText("Total tiket").waitFor({ timeout: 20000 });
  const stale = await page.getByText("Server sedang tidak tersedia").count();
  Check(20, "Setelah app hidup lagi, alert 'tidak tersedia' hilang", stale === 0, `alert tersisa: ${stale}`);
  Check(11, "Tidak ada error JavaScript di halaman", consoleErrors.length === 0, consoleErrors.join("; "));
  await browser.close();
  console.log(`Hasil: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
