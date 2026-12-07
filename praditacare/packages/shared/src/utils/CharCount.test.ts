import { describe, expect, it } from "vitest";
import { CreateTicketSchema } from "../validation/TicketSchemas.js";
import { CharCount, TicketTextLimits } from "./CharCount.js";

describe("Fitur #39 CharCount", () => {
  it("menampilkan jumlah karakter terhadap batas maksimal (format Indonesia)", () => {
    expect(CharCount("Wi-Fi mati", TicketTextLimits.Description)).toEqual({ Text: "10 / 5.000 karakter", IsInvalid: false });
  });
  it("kurang dari minimal: sebutkan kurang berapa", () => {
    expect(CharCount("AC", TicketTextLimits.Title)).toEqual({ Text: "2 / 200 karakter · kurang 3 lagi", IsInvalid: true });
  });
  it("lebih dari maksimal: sebutkan kelebihannya", () => {
    expect(CharCount("a".repeat(205), TicketTextLimits.Title)).toEqual({ Text: "205 / 200 karakter · kelebihan 5", IsInvalid: true });
  });
  it("kosong atau hanya spasi belum dianggap salah; spasi di tepi tidak dihitung", () => {
    expect(CharCount("   ", TicketTextLimits.Title).IsInvalid).toBe(false);
    expect(CharCount("  AC mati  ", TicketTextLimits.Title).Text).toBe("7 / 200 karakter");
  });
  it("batas sama dengan skema API", () => {
    const base = { Description: "Deskripsi cukup panjang", CategoryId: 1 };
    expect(CreateTicketSchema.safeParse({ ...base, Title: "a".repeat(TicketTextLimits.Title.Min - 1) }).success).toBe(false);
    expect(CreateTicketSchema.safeParse({ ...base, Title: "a".repeat(TicketTextLimits.Title.Max) }).success).toBe(true);
    expect(CreateTicketSchema.safeParse({ ...base, Title: "a".repeat(TicketTextLimits.Title.Max + 1) }).success).toBe(false);
  });
});
