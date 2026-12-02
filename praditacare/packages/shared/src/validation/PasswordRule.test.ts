import { describe, expect, it } from "vitest";
import { ChangePasswordSchema, CreateUserSchema, PasswordByteLength, PasswordMaxBytes, PasswordRule, ResetPasswordSchema } from "./UserSchemas.js";

// Issue #23: bcrypt hanya memakai 72 byte pertama password. Password baru yang lebih panjang harus ditolak,
// bukan dipotong diam-diam (password lain dengan 72 byte awal yang sama akan ikut diterima saat login).
const firstError = (input: unknown) => {
  const parsed = PasswordRule.safeParse(input);
  return parsed.success ? null : parsed.error.issues[0]?.message;
};

describe("PasswordRule: batas 72 byte bcrypt (issue #23)", () => {
  it("tepat 72 karakter ASCII masih diterima", () => {
    expect(PasswordRule.safeParse("a".repeat(72)).success).toBe(true);
  });

  it("73 karakter ASCII ditolak dengan pesan berbahasa Indonesia", () => {
    expect(firstError("a".repeat(73))).toMatch(/^Password maksimal 72 karakter/);
  });

  it("panjang dihitung dalam byte: 25 emoji (100 byte) ditolak walau hanya 25 karakter", () => {
    const emoji = "🔒".repeat(25);
    expect(emoji.length).toBeLessThan(PasswordMaxBytes);
    expect(PasswordByteLength(emoji)).toBe(100);
    expect(PasswordRule.safeParse(emoji).success).toBe(false);
  });

  it("huruf beraksen dihitung 2 byte: 36 x 'é' (72 byte) diterima, 37 ditolak", () => {
    expect(PasswordRule.safeParse("é".repeat(36)).success).toBe(true);
    expect(PasswordRule.safeParse("é".repeat(37)).success).toBe(false);
  });

  it("batas minimal 8 karakter tetap berlaku", () => {
    expect(firstError("1234567")).toBe("Password minimal 8 karakter");
  });

  it("berlaku juga saat admin membuat user dan mereset password", () => {
    const user = { Name: "Budi Santoso", Email: "budi@student.pradita.ac.id", Role: "STUDENT", StudentNumber: "2023001" };
    expect(CreateUserSchema.safeParse({ ...user, Password: "x".repeat(80) }).success).toBe(false);
    expect(ResetPasswordSchema.safeParse({ NewPassword: "x".repeat(80) }).success).toBe(false);
  });

  it("berlaku saat pengguna mengganti password sendiri (error di field NewPassword)", () => {
    const parsed = ChangePasswordSchema.safeParse({ CurrentPassword: "Pradita123!", NewPassword: "y".repeat(73) });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.path).toEqual(["NewPassword"]);
  });
});
