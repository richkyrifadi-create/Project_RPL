// Verifikasi bug & fitur putaran review Desember 2026 lewat API (tanpa browser).
// Pemakaian (dari folder praditacare/, database sudah di-seed, API jalan di :4000 lewat `npm run dev:api`):
//   node docs/review-desember/verify-review.mjs
// Setiap cek menguji perilaku yang BENAR: sebelum perbaikan cek bug FAIL, sesudah perbaikan semuanya PASS.
const Api = process.env.API_URL ?? "http://localhost:4000/api";
const Password = "Pradita123!";
let pass = 0, fail = 0;
const Check = (id, name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  [${id}] ${name}${detail ? `  -> ${detail}` : ""}`);
  ok ? pass++ : fail++;
};
const Sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const Run = `${Date.now().toString(36)}`;

async function Call(token, method, path, body) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (body !== undefined) headers["content-type"] = "application/json";
  const r = await fetch(`${Api}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* bukan JSON (mis. CSV) */ }
  return { Status: r.status, Body: json, Text: text, Type: r.headers.get("content-type") ?? "" };
}
async function Login(email, password = Password) {
  const r = await Call(null, "POST", "/auth/login", { Email: email, Password: password });
  if (r.Status !== 200) throw new Error(`Login ${email} gagal: ${r.Status} ${r.Text}`);
  return r.Body.AccessToken;
}

const admin = await Login("admin@pradita.ac.id");
const staffIt = await Login("staf.it@pradita.ac.id");
const budi = await Login("budi@student.pradita.ac.id");
const categories = (await Call(admin, "GET", "/categories?IncludeInactive=true")).Body;
const itCategory = categories.find((c) => c.Name === "Akun & Email Kampus");
const itUnitId = itCategory.UnitId;
const otherUnitId = categories.find((c) => c.UnitId !== itUnitId).UnitId;

async function NewTicket(title) {
  const r = await Call(budi, "POST", "/tickets", { Title: `${title} ${Run}`, Description: "Tiket uji otomatis putaran review Desember.", CategoryId: itCategory.Id });
  if (r.Status !== 201) throw new Error(`Buat tiket gagal: ${r.Status} ${r.Text}`);
  return r.Body;
}
const SetStatus = (token, id, Status, Note = "Catatan uji") => Call(token, "PUT", `/tickets/${id}/status`, { Status, Note });
const History = async (token, id) => (await Call(token, "GET", `/tickets/${id}/history`)).Body;

console.log(`Verifikasi review Desember: ${Api}  (${new Date().toISOString()})`);

// B1: perubahan status bersamaan tidak boleh sama-sama berhasil
{
  const t = await NewTicket("Uji status bersamaan");
  await SetStatus(staffIt, t.Id, "IN_PROGRESS");
  const results = await Promise.all([SetStatus(staffIt, t.Id, "RESOLVED"), SetStatus(admin, t.Id, "REJECTED")]);
  const codes = results.map((r) => r.Status).sort();
  const fromInProgress = (await History(admin, t.Id)).filter((h) => h.FromStatus === "IN_PROGRESS").length;
  Check("B1", "Dua perubahan status bersamaan: satu berhasil, satu 409", codes.join(",") === "200,409", codes.join(","));
  Check("B1", "Riwayat hanya mencatat satu perubahan dari Diproses", fromInProgress === 1, `${fromInProgress} entri`);

  const t2 = await NewTicket("Uji feedback ganda");
  await SetStatus(staffIt, t2.Id, "IN_PROGRESS");
  await SetStatus(staffIt, t2.Id, "RESOLVED");
  const fb = await Promise.all([1, 2].map(() => Call(budi, "POST", `/tickets/${t2.Id}/feedback`, { Rating: 5 })));
  const fbCodes = fb.map((r) => r.Status).sort();
  const rejected = fb.find((r) => r.Status !== 201);
  const closed = (await History(admin, t2.Id)).filter((h) => h.ToStatus === "CLOSED").length;
  Check("B1", "Feedback dikirim dua kali bersamaan: 201 + 409", fbCodes.join(",") === "201,409", fbCodes.join(","));
  Check("B1", "Pesan feedback ganda jelas (409, bukan error server)", rejected?.Status === 409 && !/TicketId|_key|server/.test(rejected.Body?.Message ?? ""), rejected?.Body?.Message);
  Check("B1", "Riwayat Ditutup hanya satu", closed === 1, `${closed} entri`);
}

// B2: status SLA memakai SLA tiket, bukan SLA kategori terbaru
{
  const t = await NewTicket("Uji SLA kategori diubah");
  const original = { ...itCategory };
  const body = (c, SlaHours) => ({ UnitId: c.UnitId, Name: c.Name, Description: c.Description, SlaHours, IsConfidential: c.IsConfidential, RequiresLocation: c.RequiresLocation, IsActive: c.IsActive });
  await Call(admin, "PUT", `/categories/${itCategory.Id}`, body(original, 720));
  const after = (await Call(staffIt, "GET", `/tickets/${t.Id}`)).Body;
  await Call(admin, "PUT", `/categories/${itCategory.Id}`, body(original, original.SlaHours));
  Check("B2", "Tiket baru (sisa ~24 jam dari SLA 24 jam) tetap Aman walau SLA kategori diubah ke 720 jam", after.SlaStatus === "ON_TRACK", after.SlaStatus);
}

// B3: tidak boleh pindah ke kategori yang unitnya nonaktif
{
  const unit = await Call(admin, "POST", "/units", { Code: `U${Run}`.slice(0, 20), Name: `Unit Uji ${Run}`, Email: `uji${Run}@pradita.ac.id`, IsActive: true });
  const cat = await Call(admin, "POST", "/categories", { UnitId: unit.Body.Id, Name: `Kategori Uji ${Run}`, Description: "", SlaHours: 24 });
  await Call(admin, "PUT", `/units/${unit.Body.Id}`, { Code: unit.Body.Code, Name: unit.Body.Name, Email: unit.Body.Email, IsActive: false });
  const t = await NewTicket("Uji pindah ke unit nonaktif");
  const r = await Call(staffIt, "PUT", `/tickets/${t.Id}/category`, { CategoryId: cat.Body.Id });
  Check("B3", "Pindah ke kategori di unit nonaktif ditolak 422", r.Status === 422, `${r.Status} ${r.Body?.Message ?? ""}`);
}

// B4: staf nonaktif / pindah unit dilepas dari tiket aktif
{
  const mk = async (label) => {
    const email = `staf.${label}.${Run}@pradita.ac.id`;
    await Call(admin, "POST", "/users", { Name: `Staf ${label} ${Run}`, Email: email, Role: "STAFF", UnitId: itUnitId, Password });
    const user = (await Call(admin, "GET", `/users?Keyword=${encodeURIComponent(email)}`)).Body[0];
    return { User: user, Token: await Login(email) };
  };
  const a = await mk("nonaktif");
  const t = await NewTicket("Uji staf dinonaktifkan");
  await SetStatus(a.Token, t.Id, "IN_PROGRESS");
  await Call(admin, "PUT", `/users/${a.User.Id}`, { Name: a.User.Name, Email: a.User.Email, Role: "STAFF", UnitId: itUnitId, IsActive: false });
  const ta = (await Call(admin, "GET", `/tickets/${t.Id}`)).Body;
  Check("B4", "Staf dinonaktifkan: petugas tiket aktif dilepas", ta.AssigneeId === null, `AssigneeId=${ta.AssigneeId}`);

  const b = await mk("pindah");
  const t2 = await NewTicket("Uji staf pindah unit");
  await SetStatus(b.Token, t2.Id, "IN_PROGRESS");
  await Call(admin, "PUT", `/users/${b.User.Id}`, { Name: b.User.Name, Email: b.User.Email, Role: "STAFF", UnitId: otherUnitId, IsActive: true });
  const tb = (await Call(admin, "GET", `/tickets/${t2.Id}`)).Body;
  const access = await Call(b.Token, "GET", `/tickets/${t2.Id}`);
  Check("B4", "Staf pindah unit: petugas tiket unit lama dilepas", tb.AssigneeId === null, `AssigneeId=${tb.AssigneeId}`);
  Check("B4", "Staf pindah unit tidak bisa lagi membuka tiket unit lama", access.Status === 404, String(access.Status));
}

// B5: token lama tidak berlaku setelah password diganti / direset
{
  const old = await Login("andi@student.pradita.ac.id");
  await Sleep(1100);
  const change = await Call(old, "PUT", "/auth/password", { CurrentPassword: Password, NewPassword: "Pradita456!" });
  const oldAfter = await Call(old, "GET", "/auth/me");
  const fresh = change.Body?.AccessToken;
  const freshAfter = fresh ? await Call(fresh, "GET", "/auth/me") : { Status: 0 };
  // kembalikan password seed
  const back = await Login("andi@student.pradita.ac.id", "Pradita456!");
  await Sleep(1100);
  await Call(back, "PUT", "/auth/password", { CurrentPassword: "Pradita456!", NewPassword: Password });
  Check("B5", "Ganti password: token lama ditolak 401", oldAfter.Status === 401, String(oldAfter.Status));
  Check("B5", "Ganti password: sesi yang mengganti tetap login (token baru dikirim)", freshAfter.Status === 200, String(freshAfter.Status));

  const siti = await Login("siti@student.pradita.ac.id");
  await Sleep(1100);
  const users = (await Call(admin, "GET", "/users?Keyword=siti@student")).Body;
  await Call(admin, "POST", `/users/${users[0].Id}/reset-password`, { NewPassword: Password });
  const sitiAfter = await Call(siti, "GET", "/auth/me");
  Check("B5", "Reset password oleh admin: token lama user ditolak 401", sitiAfter.Status === 401, String(sitiAfter.Status));
}

// B10: perubahan prioritas & petugas tercatat
{
  const t = await NewTicket("Uji catatan prioritas");
  await Call(staffIt, "PUT", `/tickets/${t.Id}/priority`, { Priority: "HIGH" });
  const staff = (await Call(staffIt, "GET", `/tickets/${t.Id}/assignees`)).Body;
  await Call(staffIt, "PUT", `/tickets/${t.Id}/assign`, { AssigneeId: staff[0].Id });
  const comments = (await Call(staffIt, "GET", `/tickets/${t.Id}/comments`)).Body;
  const studentView = (await Call(budi, "GET", `/tickets/${t.Id}/comments`)).Body;
  Check("B10", "Perubahan prioritas tercatat", comments.some((c) => c.IsInternal && /Prioritas diubah dari Sedang ke Tinggi/.test(c.Body)), comments.map((c) => c.Body).join(" | "));
  Check("B10", "Perubahan petugas tercatat", comments.some((c) => c.IsInternal && /Petugas diubah dari/.test(c.Body)));
  Check("B10", "Catatan tersebut internal (tidak terlihat mahasiswa)", studentView.every((c) => !c.IsInternal) && studentView.length === 0, `${studentView.length} komentar`);
}

// F1: mahasiswa membatalkan tiket sendiri selama masih Terbuka
{
  const t = await NewTicket("Uji batal tiket");
  const staffTry = await Call(staffIt, "POST", `/tickets/${t.Id}/cancel`, { Note: "Coba batalkan" });
  const r = await Call(budi, "POST", `/tickets/${t.Id}/cancel`, { Note: "Masalah sudah selesai sendiri" });
  const last = (await History(budi, t.Id)).at(-1);
  Check("F1", "Staf tidak bisa memakai pembatalan pelapor (403)", staffTry.Status === 403, String(staffTry.Status));
  Check("F1", "Pelapor membatalkan tiket Terbuka -> Ditutup", r.Status === 200 && r.Body.Status === "CLOSED", `${r.Status} ${r.Body?.Status}`);
  Check("F1", "Tiket batal tidak dinilai 'SLA Terpenuhi' (SlaStatus CANCELLED)", r.Body?.SlaStatus === "CANCELLED", r.Body?.SlaStatus);
  Check("F1", "Riwayat mencatat alasan pembatalan", last?.ToStatus === "CLOSED" && /Dibatalkan oleh pelapor: Masalah sudah selesai sendiri/.test(last?.Note ?? ""), last?.Note);
  const t2 = await NewTicket("Uji batal tiket diproses");
  await SetStatus(staffIt, t2.Id, "IN_PROGRESS");
  const r2 = await Call(budi, "POST", `/tickets/${t2.Id}/cancel`, { Note: "Tidak jadi" });
  Check("F1", "Tiket yang sudah Diproses tidak bisa dibatalkan (409)", r2.Status === 409, `${r2.Status} ${r2.Body?.Message}`);
  const r3 = await Call(budi, "POST", `/tickets/${t2.Id}/cancel`, { Note: "" });
  Check("F1", "Alasan pembatalan wajib (422)", r3.Status === 422, String(r3.Status));
}

// F3: export CSV antrian
{
  const r = await Call(staffIt, "GET", "/tickets/export?Status=OPEN");
  const lines = r.Text.trim().split(/\r?\n/);
  Check("F3", "Staf mengunduh CSV (text/csv)", r.Status === 200 && r.Type.startsWith("text/csv"), `${r.Status} ${r.Type}`);
  Check("F3", "Baris judul kolom CSV", lines[0].replace(/^﻿/, "").startsWith("Nomor;Judul;Kategori;Unit;Pelapor;Prioritas;Status;SLA"), lines[0]);
  Check("F3", "Filter ikut diterapkan (semua baris berstatus Terbuka)", lines.slice(1).every((l) => l.includes(";Terbuka;")), `${lines.length - 1} baris`);
  const student = await Call(budi, "GET", "/tickets/export");
  Check("F3", "Mahasiswa tidak bisa export (403)", student.Status === 403, String(student.Status));
  const adminCsv = await Call(admin, "GET", "/tickets/export");
  Check("F3", "Admin: judul tiket rahasia tidak ikut di CSV", adminCsv.Status === 200 && adminCsv.Text.includes("(rahasia)"), `${adminCsv.Status}`);
}

console.log(`\nHasil: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
