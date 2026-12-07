import { describe, expect, it } from "vitest";
import { WithCurrentOption } from "./SelectOptions.js";

const Options = [
  { Value: 1, Label: "Agus" },
  { Value: 2, Label: "Rina" }
];

describe("WithCurrentOption (issue #33)", () => {
  it("nilai saat ini ada di daftar: daftar tidak berubah", () => {
    expect(WithCurrentOption(Options, 2, "Rina")).toBe(Options);
  });
  it("tanpa nilai (belum ditugaskan): daftar tidak berubah", () => {
    expect(WithCurrentOption(Options, null, null)).toBe(Options);
  });
  it("nilai saat ini sudah nonaktif: ditambahkan di depan, ditandai nonaktif dan tidak bisa dipilih", () => {
    expect(WithCurrentOption(Options, 9, "Budi Staf")[0]).toEqual({ Value: 9, Label: "Budi Staf (nonaktif)", Disabled: true });
    expect(WithCurrentOption(Options, 9, null)[0].Label).toBe("#9 (nonaktif)");
  });
});
