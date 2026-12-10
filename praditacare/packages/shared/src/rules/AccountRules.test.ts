import { describe, expect, it } from "vitest";
import { CanResetPassword } from "./AccountRules.js";

describe("CanResetPassword (issue #51)", () => {
  it("admin tidak dapat mereset password akunnya sendiri dari menu User", () => {
    expect(CanResetPassword(1, 1)).toEqual({ Allowed: false, Reason: "Gunakan menu Akun Saya untuk mengganti password akun sendiri" });
  });
  it("admin tetap dapat mereset password user lain", () => {
    expect(CanResetPassword(7, 1)).toEqual({ Allowed: true });
  });
});
