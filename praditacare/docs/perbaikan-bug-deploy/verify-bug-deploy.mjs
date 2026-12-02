// Verifikasi perbaikan issue #7-#21 pada stack deploy (Docker + Nginx HTTPS sub-path).
// Pemakaian (dari folder praditacare/, stack sudah jalan dengan HTTP_PORT=8080 HTTPS_PORT=8443, SEED_DEMO_DATA=true):
//   NODE_EXTRA_CA_CERTS=deploy/nginx/certs/fullchain.pem DOCKER_CHECKS=1 node docs/perbaikan-bug-deploy/verify-bug-deploy.mjs
// DOCKER_CHECKS=1 ikut menguji #7 (container app dibuat ulang) dan #8 (database dimatikan sebentar).
import { execSync } from "node:child_process";

const Origin = process.env.DEPLOY_ORIGIN ?? "https://localhost:8443";
const HttpOrigin = process.env.DEPLOY_HTTP_ORIGIN ?? "http://localhost:8080";
const Base = `${Origin}/praditacare`;
const Api = `${Base}/api`;
const Compose = "docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env";
let pass = 0, fail = 0;
const Check = (issue, name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  #${issue} ${name}${detail ? `  -> ${detail}` : ""}`);
  ok ? pass++ : fail++;
};
const Sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const Sh = (cmd) => execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
async function WaitHealthy(container) {
  for (let i = 0; i < 90; i++) {
    if (Sh(`docker inspect -f '{{.State.Health.Status}}' ${container}`) === "healthy") return;
    await Sleep(2000);
  }
  throw new Error(`${container} tidak healthy`);
}
async function Login(email) {
  const r = await fetch(`${Api}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ Email: email, Password: "Pradita123!" }) });
  return (await r.json()).AccessToken;
}
const Auth = (t, extra = {}) => ({ headers: { Authorization: `Bearer ${t}`, ...extra } });

console.log(`Verifikasi bug pasca-deploy: ${Base}  (${new Date().toISOString()})`);

// #10 versi Nginx di port HTTP, #9 redirect mempertahankan port
{
  const r = await fetch(`${HttpOrigin}/praditacare/`, { redirect: "manual" });
  Check(10, "Header Server port HTTP tanpa versi", r.headers.get("server") === "nginx", r.headers.get("server"));
  Check(9, "HTTP -> HTTPS mempertahankan port 8443", r.headers.get("location") === `${Origin}/praditacare/`, r.headers.get("location"));
  for (const path of ["/", "/praditacare"]) {
    const x = await fetch(`${Origin}${path}`, { redirect: "manual" });
    Check(9, `Redirect ${path} relatif (port tidak hilang)`, x.headers.get("location") === "/praditacare/", x.headers.get("location"));
  }
}

// #8 health memeriksa database
{
  const r = await fetch(`${Api}/health`);
  Check(8, "Health normal: 200 + Database UP", r.status === 200 && (await r.json()).Database === "UP");
}

// #11 file statis hilang -> 404, cache header
{
  const missing = await fetch(`${Base}/assets/index-LAMA123.js`);
  Check(11, "Chunk JS lama -> 404 (bukan index.html)", missing.status === 404, `${missing.status} ${missing.headers.get("content-type")}`);
  const ico = await fetch(`${Base}/favicon.ico`);
  Check(11, "/favicon.ico yang tidak ada -> 404", ico.status === 404, String(ico.status));
  const html = await (await fetch(`${Base}/`)).text();
  const asset = html.match(/\/praditacare\/assets\/[^"]+\.js/)?.[0];
  const a = await fetch(`${Origin}${asset}`);
  Check(11, "Aset ber-hash di-cache immutable", /immutable/.test(a.headers.get("cache-control") ?? ""), a.headers.get("cache-control"));
  const index = await fetch(`${Base}/tiket/1`);
  Check(11, "Route React tetap index.html, no-cache", index.status === 200 && index.headers.get("cache-control") === "no-cache", index.headers.get("cache-control"));
  Check(11, "favicon.svg tersedia lewat sub-path", (await fetch(`${Base}/favicon.svg`)).status === 200 && html.includes("/praditacare/favicon.svg"));
}

const student = await Login("budi@student.pradita.ac.id");
const admin = await Login("admin@pradita.ac.id");

// #12 nama file UTF-8, #13 nomor tiket tahun WIB
let ticketId;
{
  const cats = await (await fetch(`${Api}/categories`, Auth(student))).json();
  const cat = cats.find((c) => !c.RequiresLocation);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const name = "Foto kerusakan – ruang 301 (é).png";
  const fd = new FormData();
  fd.set("Title", "Verifikasi nama file UTF-8");
  fd.set("Description", "Tiket uji untuk memverifikasi issue #12 dan #13.");
  fd.set("CategoryId", String(cat.Id));
  fd.append("Files", new Blob([png], { type: "image/png" }), name);
  const r = await fetch(`${Api}/tickets`, { method: "POST", body: fd, ...Auth(student) });
  const t = await r.json();
  ticketId = t.Id;
  Check(12, "Nama lampiran tersimpan utuh", t.Attachments?.[0]?.FileName === name, t.Attachments?.[0]?.FileName);
  const d = await fetch(`${Api}/attachments/${t.Attachments[0].Id}/download`, Auth(student));
  Check(12, "Header unduhan memakai nama UTF-8 yang benar", (d.headers.get("content-disposition") ?? "").includes(encodeURIComponent("–")), d.headers.get("content-disposition"));
  const jakartaYear = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric" }).format(new Date());
  Check(13, "Nomor tiket memakai tahun WIB", t.TicketNumber.startsWith(`PC-${jakartaYear}-`), t.TicketNumber);
}

// #14 pesan validasi Indonesia, #15 rentang tanggal terbalik
{
  const r = await (await fetch(`${Api}/tickets?PageSize=0`, Auth(admin))).json();
  Check(14, "Pesan validasi PageSize=0 berbahasa Indonesia", /^Terlalu kecil/.test(r.Errors?.PageSize?.[0] ?? ""), r.Errors?.PageSize?.[0]);
  const id = await (await fetch(`${Api}/tickets/abc`, Auth(admin))).json();
  Check(14, "Pesan validasi Id bukan angka berbahasa Indonesia", /^Input tidak valid/.test(id.Errors?.Id?.[0] ?? ""), id.Errors?.Id?.[0]);
  for (const path of ["dashboard", "tickets"]) {
    const x = await fetch(`${Api}/${path}?From=2026-12-31&To=2026-01-01`, Auth(admin));
    const body = await x.json();
    Check(15, `/${path} Dari > Sampai ditolak 422`, x.status === 422 && body.Errors?.To?.[0] === "Tanggal awal tidak boleh setelah tanggal akhir", `${x.status} ${body.Errors?.To?.[0]}`);
  }
}

// #16 pesan duplikat
{
  const unit = await fetch(`${Api}/units`, { method: "POST", ...Auth(admin, { "content-type": "application/json" }), body: JSON.stringify({ Code: "IT", Name: "IT lagi", Email: "it2@pradita.ac.id" }) });
  const u = await unit.json();
  Check(16, "Kode unit duplikat -> pesan ramah + field Code", unit.status === 409 && u.Message === "Kode unit sudah digunakan" && !!u.Errors?.Code, JSON.stringify(u));
  const user = await fetch(`${Api}/users`, { method: "POST", ...Auth(admin, { "content-type": "application/json" }), body: JSON.stringify({ Name: "Budi Dua", Email: "BUDI@student.pradita.ac.id", Role: "STUDENT", StudentNumber: "2099999999", Password: "Pradita123!" }) });
  const v = await user.json();
  Check(16, "Email duplikat -> 'Email sudah terdaftar'", user.status === 409 && v.Message === "Email sudah terdaftar" && !JSON.stringify(v).includes("_key"), JSON.stringify(v));
}

// #17 wildcard pencarian
{
  const total = async (q) => (await (await fetch(`${Api}/tickets?Keyword=${encodeURIComponent(q)}`, Auth(admin))).json()).TotalItems;
  Check(17, "Keyword '%' tidak mengembalikan semua tiket", (await total("%")) === 0);
  Check(17, "Keyword 'nama_file' tidak cocok dengan 'nama file'", (await total("Verifikasi_nama")) === 0);
  Check(17, "Pencarian normal tetap jalan", (await total("Verifikasi nama")) >= 1);
  const users = await (await fetch(`${Api}/users?Keyword=${encodeURIComponent("%")}`, Auth(admin))).json();
  Check(17, "Pencarian user '%' tidak mengembalikan semua user", users.length === 0, String(users.length));
}

// #21 cek-online.sh dengan port kustom
{
  const out = Sh(`CEK_HTTP_PORT=${new URL(HttpOrigin).port || 80} bash deploy/scripts/cek-online.sh ${Base} || true`);
  Check(21, "cek-online.sh: semua cek PASS dengan port kustom", /Hasil: \d+ PASS, 0 FAIL/.test(out), out.split("\n").pop());
}

if (process.env.DOCKER_CHECKS === "1") {
  // #8 database mati -> 503
  Sh(`docker stop praditacare-db-1`);
  const down = await fetch(`${Api}/health`);
  Check(8, "Database mati: health 503 + Database DOWN", down.status === 503 && (await down.json()).Database === "DOWN", String(down.status));
  Sh(`docker start praditacare-db-1`);
  await WaitHealthy("praditacare-db-1");
  // #7 container app dibuat ulang dengan IP berbeda -> Nginx tetap meneruskan
  const ip = (c) => Sh(`docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' ${c}`);
  const before = ip("praditacare-app-1");
  Sh(`docker rm -f praditacare-app-1`);
  // Isi IP lama dengan container lain agar app pasti mendapat IP baru.
  const net = Sh(`docker network ls --filter name=praditacare_default -q`);
  const fillers = [];
  for (let i = 0; i < 3; i++) fillers.push(Sh(`docker run -d --rm --network ${net} nginx:1.27-alpine`));
  Sh(`${Compose} up -d --no-build app`);
  const after = ip("praditacare-app-1");
  await WaitHealthy("praditacare-app-1");
  await Sleep(1000);
  const r = await fetch(`${Api}/health`);
  Check(7, "App dibuat ulang (IP berubah), Nginx tanpa restart tetap 200", before !== after && r.status === 200, `${before} -> ${after}, status ${r.status}`);
  for (const f of fillers) Sh(`docker rm -f ${f}`);
}

console.log(`Hasil: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
