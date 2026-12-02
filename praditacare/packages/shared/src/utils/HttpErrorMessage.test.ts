import { describe, expect, it } from "vitest";
import { DefaultErrorMessage } from "./HttpErrorMessage.js";

describe("DefaultErrorMessage (error HTML dari Nginx)", () => {
  it("413 dari Nginx dijelaskan sebagai ukuran terlalu besar", () => {
    expect(DefaultErrorMessage(413)).toMatch(/terlalu besar/);
  });

  it("502, 503, dan 504 dijelaskan sebagai server tidak tersedia", () => {
    for (const status of [502, 503, 504]) expect(DefaultErrorMessage(status)).toMatch(/Server sedang tidak tersedia/);
  });

  it("tidak ada pesan teknis 'Terjadi kesalahan (413)' untuk kasus di atas", () => {
    for (const status of [413, 502, 503, 504]) expect(DefaultErrorMessage(status)).not.toMatch(/\(\d{3}\)/);
  });

  it("status lain tetap menyebut kodenya", () => {
    expect(DefaultErrorMessage(418)).toBe("Terjadi kesalahan (418)");
  });
});
