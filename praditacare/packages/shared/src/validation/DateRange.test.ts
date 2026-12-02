import { describe, expect, it } from "vitest";
import { DashboardQuerySchema, DateRangeError, TicketListQuerySchema } from "./TicketSchemas.js";

describe("Rentang tanggal Dari/Sampai (dashboard & antrian)", () => {
  it("Dari > Sampai ditolak dengan pesan pada field To", () => {
    for (const schema of [DashboardQuerySchema, TicketListQuerySchema]) {
      const result = schema.safeParse({ From: "2026-12-31", To: "2026-01-01" });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]).toMatchObject({ path: ["To"], message: DateRangeError });
    }
  });

  it("tanggal sama dan rentang normal diterima", () => {
    expect(DashboardQuerySchema.safeParse({ From: "2026-12-01", To: "2026-12-01" }).success).toBe(true);
    expect(TicketListQuerySchema.safeParse({ From: "2026-11-01", To: "2026-12-01" }).success).toBe(true);
  });

  it("hanya salah satu tanggal diisi tetap diterima", () => {
    expect(DashboardQuerySchema.safeParse({ From: "2026-12-31" }).success).toBe(true);
    expect(TicketListQuerySchema.safeParse({ To: "2026-01-01" }).success).toBe(true);
  });
});
