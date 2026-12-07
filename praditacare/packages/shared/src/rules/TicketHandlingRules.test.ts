import { describe, expect, it } from "vitest";
import { CheckCategoryMove } from "./TicketHandlingRules.js";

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
