import { describe, expect, it } from "vitest";
import { JakartaYearMonth, ToJakartaDateInput } from "./FormatDate.js";

describe("JakartaYearMonth (tahun/bulan WIB untuk nomor tiket & folder upload)", () => {
  it("1 Jan 2027 pukul 03.00 WIB (masih 31 Des 2026 di UTC) dihitung tahun 2027", () => {
    expect(JakartaYearMonth(new Date("2026-12-31T20:00:00Z"))).toEqual({ Year: 2027, Month: 1 });
  });

  it("31 Des 2026 pukul 23.59 WIB tetap tahun 2026", () => {
    expect(JakartaYearMonth(new Date("2026-12-31T16:59:59Z"))).toEqual({ Year: 2026, Month: 12 });
  });

  it("pergantian bulan ikut WIB", () => {
    expect(JakartaYearMonth(new Date("2026-11-30T18:30:00Z"))).toEqual({ Year: 2026, Month: 12 });
  });

  it("ToJakartaDateInput memakai tanggal WIB", () => {
    expect(ToJakartaDateInput(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
  });
});
