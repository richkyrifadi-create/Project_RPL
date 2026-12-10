// Verifikasi perbaikan audit menyeluruh 10 Des 2026 (issue #45, #47, #49, #51, #53) lewat API.
// Pemakaian (dari folder praditacare/, database baru di-seed, `npm run dev:api` jalan di :4000):
//   node docs/audit-menyeluruh/verify-audit.mjs
const Api = process.env.API_URL ?? "http://localhost:4000/api";
let pass = 0, fail = 0;
const Check = (name, ok, detail = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}  -> ${detail}`); };

async function Call(method, path, { token, body } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await fetch(Api + path, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json };
}
async function Login(email) {
  const r = await Call("POST", "/auth/login", { body: { Email: email, Password: "Pradita123!" } });
  if (r.status !== 200) throw new Error(`login ${email} gagal: ${r.status}`);
  return r.json.AccessToken;
}

const admin = await Login("admin@pradita.ac.id");
const staf = await Login("staf.it@pradita.ac.id");
const budi = await Login("budi@student.pradita.ac.id");

// #45 lampiran tiket anonim
const cats = (await Call("GET", "/categories", { token: budi })).json;
const it = cats.find((c) => c.UnitName === "IT" && !c.IsConfidential);
const png = Buffer.from("89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000D4944415478DA63F8FFFF3F0005FE02FEA7D6A4520000000049454E44AE426082", "hex");
const form = new FormData();
form.append("Title", "Wifi lab mati total"); form.append("Description", "Wifi di lab komputer lantai 3 mati sejak pagi");
form.append("CategoryId", String(it.Id)); form.append("Location", "Lab Komputer 3"); form.append("IsAnonymous", "true");
form.append("Files", new Blob([png], { type: "image/png" }), "bukti.png");
const created = await Call("POST", "/tickets", { token: budi, body: form });
const ticketId = created.json.Id;
const commentForm = new FormData(); commentForm.append("Body", "Foto tambahan"); commentForm.append("Files", new Blob([png], { type: "image/png" }), "tambahan.png");
await Call("POST", `/tickets/${ticketId}/comments`, { token: budi, body: commentForm });
for (const [who, token] of [["admin", admin], ["staf IT", staf]]) {
  const t = (await Call("GET", `/tickets/${ticketId}`, { token })).json;
  const c = (await Call("GET", `/tickets/${ticketId}/comments`, { token })).json;
  const ids = [...t.Attachments, ...c.flatMap((x) => x.Attachments)].map((a) => a.UploadedById);
  Check(`[#45] ${who}: UploadedById lampiran pelapor anonim disembunyikan`, ids.length === 2 && ids.every((id) => id === null), JSON.stringify(ids));
}
const own = (await Call("GET", `/tickets/${ticketId}`, { token: budi })).json;
Check("[#45] Pelapor sendiri tetap melihat id pengunggah", own.Attachments[0].UploadedById !== null, String(own.Attachments[0].UploadedById));

// #47 unit tidak ada
let r = await Call("POST", "/users", { token: admin, body: { Name: "Staf Uji", Email: "uji.fk@pradita.ac.id", Role: "STAFF", UnitId: 99999, Password: "Pradita123!" } });
Check("[#47] Buat staf dengan unit tidak ada -> 422 (bukan 500)", r.status === 422 && !!r.json.Errors?.UnitId, `${r.status} ${r.json.Message}`);
r = await Call("PUT", "/users/5", { token: admin, body: { Name: "Agus Setiawan", Email: "staf.it@pradita.ac.id", Role: "STAFF", UnitId: 99999 } });
Check("[#47] Ubah staf ke unit tidak ada -> 422", r.status === 422, `${r.status} ${r.json.Message}`);

// #49 dashboard satu tanggal
r = await Call("GET", "/dashboard?To=2025-01-01", { token: admin });
Check("[#49] Hanya Sampai=2025-01-01 -> Dari dihitung dari Sampai", r.status === 200 && r.json.From === "2024-12-03" && r.json.To === "2025-01-01", `${r.status} ${r.json.From}..${r.json.To}`);
r = await Call("GET", "/dashboard?From=2030-01-01", { token: admin });
Check("[#49] Hanya Dari di masa depan -> 422 rentang terbalik", r.status === 422, `${r.status} ${r.json.Message}`);
r = await Call("GET", "/dashboard", { token: admin });
Check("[#49] Tanpa tanggal tetap 30 hari terakhir", r.status === 200 && r.json.Summary.TotalTickets > 0, `${r.json.From}..${r.json.To} total=${r.json.Summary?.TotalTickets}`);

// #51 reset password akun sendiri
r = await Call("POST", "/users/1/reset-password", { token: admin, body: { NewPassword: "Pradita123!" } });
Check("[#51] Admin reset password akun sendiri -> 409", r.status === 409, `${r.status} ${r.json.Message}`);
r = await Call("GET", "/auth/me", { token: admin });
Check("[#51] Sesi admin tetap berlaku", r.status === 200, String(r.status));
const andi = (await Call("GET", "/users?Keyword=andi", { token: admin })).json[0];
r = await Call("POST", `/users/${andi.Id}/reset-password`, { token: admin, body: { NewPassword: "Pradita123!" } });
Check("[#51] Reset password user lain tetap bisa", r.status === 200, String(r.status));

// #53 validasi
r = await Call("GET", "/categories?UnitId=abc", { token: budi });
Check("[#53] Filter kategori UnitId=abc -> 422", r.status === 422, String(r.status));
r = await Call("GET", "/users?Keyword=" + "a".repeat(5000), { token: admin });
Check("[#53] Kata kunci user 5000 karakter -> 422", r.status === 422, String(r.status));
r = await Call("POST", "/units", { token: admin, body: { Code: "AB CD<SCRIPT>", Name: "Uji", Email: "u@x.id" } });
Check("[#53] Kode unit dengan spasi/HTML -> 422", r.status === 422, `${r.status} ${JSON.stringify(r.json.Errors)}`);
r = await Call("POST", "/units", { token: admin, body: { Code: "perpus", Name: "Perpustakaan", Email: "perpus@pradita.ac.id" } });
Check("[#53] Kode unit valid tetap diterima (huruf besar)", r.status === 201 && r.json.Code === "PERPUS", `${r.status} ${r.json.Code}`);

console.log(`\nHasil: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
