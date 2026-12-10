import { describe, expect, it } from "vitest";
import { AssigneeChangeNote, AssignmentReleaseReason, CanViewTicket, CheckCategoryMove, MovedOutNotice, PriorityChangeNote } from "./TicketHandlingRules.js";

describe("CheckCategoryMove (issue #28)", () => {
  const target = { Id: 5, IsActive: true, UnitIsActive: true };
  it("kategori aktif di unit aktif boleh menjadi tujuan", () => {
    expect(CheckCategoryMove(target, 1).Allowed).toBe(true);
  });
  it("kategori tidak ada, nonaktif, atau unitnya nonaktif ditolak", () => {
    for (const t of [null, { ...target, IsActive: false }, { ...target, UnitIsActive: false }]) {
      expect(CheckCategoryMove(t, 1)).toEqual({ Allowed: false, Reason: "Kategori tidak tersedia" });
    }
  });
  it("kategori yang sama dengan kategori sekarang ditolak", () => {
    expect(CheckCategoryMove(target, 5)).toEqual({ Allowed: false, Reason: "Tiket sudah berada di kategori tersebut" });
  });
});

describe("AssignmentReleaseReason (issue #29)", () => {
  const staff = { Role: "STAFF", UnitId: 4, IsActive: true };
  it("staf dinonaktifkan, pindah unit, atau berganti peran: tiketnya dilepas", () => {
    expect(AssignmentReleaseReason(staff, { ...staff, IsActive: false })).toBe("akun staf dinonaktifkan");
    expect(AssignmentReleaseReason(staff, { ...staff, UnitId: 2 })).toBe("staf dipindahkan ke unit lain");
    expect(AssignmentReleaseReason(staff, { Role: "ADMIN", UnitId: null, IsActive: true })).toBe("peran akun bukan staf lagi");
  });
  it("perubahan nama/email saja, atau akun bukan staf: tidak ada yang dilepas", () => {
    expect(AssignmentReleaseReason(staff, { ...staff })).toBeNull();
    expect(AssignmentReleaseReason({ Role: "STUDENT", UnitId: null, IsActive: true }, { Role: "STUDENT", UnitId: null, IsActive: false })).toBeNull();
  });
});

describe("Catatan perubahan prioritas & petugas (issue #35)", () => {
  it("prioritas berubah dicatat dengan label Indonesia, sama tidak dicatat", () => {
    expect(PriorityChangeNote("MEDIUM", "HIGH")).toBe("Prioritas diubah dari Sedang ke Tinggi.");
    expect(PriorityChangeNote("LOW", "LOW")).toBeNull();
  });
  it("petugas ditugaskan, diganti, dan dilepas dicatat", () => {
    const agus = { Id: 4, Name: "Agus" };
    const rina = { Id: 9, Name: "Rina" };
    expect(AssigneeChangeNote(null, agus)).toBe("Petugas diubah dari belum ditugaskan ke Agus.");
    expect(AssigneeChangeNote(agus, rina)).toBe("Petugas diubah dari Agus ke Rina.");
    expect(AssigneeChangeNote(rina, null)).toBe("Petugas diubah dari Rina ke belum ditugaskan.");
  });
  it("petugas sama tidak dicatat", () => {
    expect(AssigneeChangeNote({ Id: 4, Name: "Agus" }, { Id: 4, Name: "Agus" })).toBeNull();
    expect(AssigneeChangeNote(null, null)).toBeNull();
  });
});

describe("CanViewTicket (issue #48: staf setelah memindahkan tiket ke unit lain)", () => {
  const Staff = { Id: 5, Role: "STAFF", UnitId: 4 };
  it("staf unit asal tidak berhak lagi setelah tiket pindah unit", () => {
    expect(CanViewTicket({ ReporterId: 7, UnitId: 1, AssigneeId: null }, Staff)).toBe(false);
  });
  it("staf tetap berhak bila tiket di unitnya atau ditugaskan kepadanya", () => {
    expect(CanViewTicket({ ReporterId: 7, UnitId: 4, AssigneeId: null }, Staff)).toBe(true);
    expect(CanViewTicket({ ReporterId: 7, UnitId: 1, AssigneeId: 5 }, Staff)).toBe(true);
  });
  it("admin selalu berhak; mahasiswa hanya tiketnya sendiri (termasuk tiket anonim lewat IsMine)", () => {
    expect(CanViewTicket({ ReporterId: 7, UnitId: 1, AssigneeId: null }, { Id: 1, Role: "ADMIN", UnitId: null })).toBe(true);
    expect(CanViewTicket({ ReporterId: null, UnitId: 1, AssigneeId: null, IsMine: true }, { Id: 7, Role: "STUDENT", UnitId: null })).toBe(true);
    expect(CanViewTicket({ ReporterId: 8, UnitId: 1, AssigneeId: null }, { Id: 7, Role: "STUDENT", UnitId: null })).toBe(false);
  });
  it("pesan antrian menyebut nomor tiket dan unit tujuan", () => {
    expect(MovedOutNotice("PC-2026-000014", "Akademik")).toBe("Tiket PC-2026-000014 dipindahkan ke unit Akademik dan kini ditangani unit tersebut.");
  });
});
