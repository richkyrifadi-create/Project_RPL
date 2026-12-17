const { chromium } = require('playwright');
const pw = 'Pradita123!';
(async () => {
  const label = process.argv[2];
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const a = await ctx.newPage(); const b = await ctx.newPage();
  async function login(p, email) {
    await p.goto('http://localhost:5173/login'); await p.fill('#email', email); await p.fill('#password', pw);
    await p.click('button[type=submit]'); await p.waitForTimeout(1500);
  }
  await login(a, 'admin@pradita.ac.id');
  await a.getByRole('link', { name: 'User', exact: true }).first().click(); await a.waitForTimeout(1000);
  console.log(label, 'tab A (admin) sebelum:', a.url(), (await a.locator('body').innerText()).includes('tidak memiliki akses') ? '403' : 'OK');
  await a.getByRole('link', { name: 'Dashboard', exact: true }).first().click(); await a.waitForTimeout(800);
  await b.goto('http://localhost:5173/'); await b.waitForTimeout(1500);
  await b.getByRole('button', { name: 'Keluar' }).first().click(); await b.waitForTimeout(800);
  await login(b, 'staf.it@pradita.ac.id');
  await a.waitForTimeout(1500);
  const link = a.getByRole('link', { name: 'User', exact: true }).first();
  if (await link.count()) { await link.click(); await a.waitForTimeout(1500); }
  else await a.waitForTimeout(500);
  const text = await a.locator('body').innerText();
  console.log(label, 'tab A setelah tab B login staf:', a.url(), text.includes('tidak memiliki akses') ? '403 "Anda tidak memiliki akses untuk aksi ini"' : 'tidak ada 403', '| menu User terlihat:', (await link.count()) > 0);
  await a.screenshot({ path: `/tmp/repro/${label}.png` });
  await browser.close();
})();
