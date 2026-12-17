import { describe, expect, it } from "vitest";
import { IsSessionRejected, TokenChangeActionFor } from "./SessionRules.js";

describe("IsSessionRejected (issue #46: jangan logout saat server sementara mati)", () => {
  it("401 berarti sesi tidak berlaku: token dihapus", () => {
    expect(IsSessionRejected(401)).toBe(true);
  });

  it.each([0, 500, 502, 503, 504, 429, 403])("status %i adalah gangguan/penolakan lain: token tetap disimpan", (status) => {
    expect(IsSessionRejected(status)).toBe(false);
  });
});

describe("TokenChangeActionFor (403 di Kelola Pengguna saat tab lain login dengan akun lain)", () => {
  const key = "praditacare.token";

  it("tab lain login dengan akun lain: sesi tab ini dimuat ulang dari server", () => {
    expect(TokenChangeActionFor(key, key, "token-admin", "token-staf")).toBe("Reload");
  });

  it("tab lain login padahal tab ini belum login: sesi dimuat", () => {
    expect(TokenChangeActionFor(key, key, null, "token-admin")).toBe("Reload");
  });

  it("tab lain logout: tab ini ikut logout", () => {
    expect(TokenChangeActionFor(key, key, "token-admin", null)).toBe("Logout");
  });

  it("localStorage dikosongkan seluruhnya: tab ini ikut logout", () => {
    expect(TokenChangeActionFor(null, key, null, null)).toBe("Logout");
  });

  it("perubahan key lain di localStorage diabaikan", () => {
    expect(TokenChangeActionFor("tema", key, "gelap", "terang")).toBe("Ignore");
  });

  it("token sama (tidak berubah) diabaikan", () => {
    expect(TokenChangeActionFor(key, key, "token-admin", "token-admin")).toBe("Ignore");
  });
});
