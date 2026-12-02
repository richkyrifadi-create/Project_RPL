import { describe, expect, it } from "vitest";
import { BooleanLike, IdParamSchema, RequiredText } from "./Common.js";

describe("BooleanLike (nilai boolean dari form / query string)", () => {
  it.each([
    ["true", true],
    ["1", true],
    ["on", true],
    ["false", false],
    ["0", false],
    ["", false]
  ])("string %j dibaca sebagai %s", (input, expected) => {
    expect(BooleanLike.parse(input)).toBe(expected);
  });

  it("boolean asli diteruskan apa adanya, tipe lain ditolak", () => {
    expect(BooleanLike.parse(true)).toBe(true);
    expect(BooleanLike.safeParse(1).success).toBe(false);
  });
});

describe("IdParamSchema (parameter :Id di URL)", () => {
  it("angka dari URL diubah ke number", () => {
    expect(IdParamSchema.parse({ Id: "15" })).toEqual({ Id: 15 });
  });

  it("Id nol, negatif, atau bukan angka ditolak", () => {
    for (const Id of ["0", "-3", "abc", "1.5"]) expect(IdParamSchema.safeParse({ Id }).success).toBe(false);
  });
});

describe("RequiredText (teks wajib dengan batas panjang)", () => {
  const Title = RequiredText("Judul", 5, 10);

  it("spasi di awal/akhir dibuang sebelum panjang dihitung", () => {
    expect(Title.safeParse("  abc  ").error?.issues[0]?.message).toBe("Judul minimal 5 karakter");
    expect(Title.parse("  abcde  ")).toBe("abcde");
  });

  it("batas minimal 1 memakai pesan 'wajib diisi' dan batas maksimal dicek", () => {
    expect(RequiredText("Komentar").safeParse("   ").error?.issues[0]?.message).toBe("Komentar wajib diisi");
    expect(Title.safeParse("abcdefghijk").error?.issues[0]?.message).toBe("Judul maksimal 10 karakter");
  });
});
