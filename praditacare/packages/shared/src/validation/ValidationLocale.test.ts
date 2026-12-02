import { describe, expect, it } from "vitest";
import { IdParamSchema } from "./Common.js";
import { TicketListQuerySchema } from "./TicketSchemas.js";
import { UserListQuerySchema } from "./UserSchemas.js";

const firstMessage = (result: { success: boolean; error?: { issues: { message: string }[] } }) => result.error?.issues[0]?.message ?? "";

describe("Pesan validasi bawaan dalam bahasa Indonesia", () => {
  it("angka di bawah batas (PageSize=0)", () => {
    const message = firstMessage(TicketListQuerySchema.safeParse({ PageSize: "0" }));
    expect(message).toMatch(/^Terlalu kecil/);
    expect(message).not.toMatch(/Too small/);
  });

  it("id bukan angka (/tickets/abc)", () => {
    expect(firstMessage(IdParamSchema.safeParse({ Id: "abc" }))).toMatch(/^Input tidak valid/);
  });

  it("pilihan enum salah (Role=X)", () => {
    expect(firstMessage(UserListQuerySchema.safeParse({ Role: "X" }))).toMatch(/^Pilihan tidak valid/);
  });

  it("pesan kustom tetap dipakai", () => {
    expect(firstMessage(TicketListQuerySchema.safeParse({ From: "2026-02-31" }))).toBe("Tanggal awal tidak valid");
  });
});
