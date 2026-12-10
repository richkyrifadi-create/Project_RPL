import { describe, expect, it } from "vitest";
import { ResolveDashboardRange } from "./DashboardRange.js";
import { DateRangeError } from "../validation/TicketSchemas.js";

// 10 Des 2026 08.00 WIB
const Today = new Date("2026-12-10T01:00:00Z");

describe("ResolveDashboardRange (issue #49/#50)", () => {
  it("tanpa tanggal: 30 hari terakhir sampai hari ini (WIB)", () => {
    expect(ResolveDashboardRange(undefined, undefined, Today)).toEqual({ From: "2026-11-11", To: "2026-12-10" });
  });

  it("hari ini menurut WIB, bukan UTC (00.30 WIB masih tanggal baru)", () => {
    expect(ResolveDashboardRange(undefined, undefined, new Date("2026-12-09T17:30:00Z")).To).toBe("2026-12-10");
  });

  it("hanya Sampai di masa lalu: Dari dihitung dari Sampai, bukan dari hari ini", () => {
    expect(ResolveDashboardRange(undefined, "2025-01-01", Today)).toEqual({ From: "2024-12-03", To: "2025-01-01" });
  });

  it("hanya Dari: Sampai = hari ini", () => {
    expect(ResolveDashboardRange("2026-12-01", "", Today)).toEqual({ From: "2026-12-01", To: "2026-12-10" });
  });

  it("hanya Dari di masa depan: error rentang terbalik, bukan 0 data diam-diam", () => {
    expect(ResolveDashboardRange("2030-01-01", undefined, Today)).toEqual({ Error: DateRangeError });
  });

  it("kedua tanggal diisi tetap dipakai apa adanya; terbalik tetap ditolak", () => {
    expect(ResolveDashboardRange("2026-01-01", "2026-03-31", Today)).toEqual({ From: "2026-01-01", To: "2026-03-31" });
    expect(ResolveDashboardRange("2026-03-31", "2026-01-01", Today).Error).toBe(DateRangeError);
  });

  it("melewati pergantian bulan dan tahun kabisat dengan benar", () => {
    expect(ResolveDashboardRange(undefined, "2028-03-01", Today).From).toBe("2028-02-01");
  });
});
