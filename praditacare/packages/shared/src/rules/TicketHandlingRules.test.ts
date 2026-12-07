import { describe, expect, it } from "vitest";
import { AssigneeChangeNote, AssignmentReleaseReason, CheckCategoryMove, PriorityChangeNote } from "./TicketHandlingRules.js";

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
