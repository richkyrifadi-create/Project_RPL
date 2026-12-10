import { describe, expect, it } from "vitest";
import { ChangePasswordSchema, CreateUserSchema, UpdateUserSchema, UserListQuerySchema } from "./UserSchemas.js";

const errorsOf = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]));

const student = { Name: "Budi Santoso", Email: "budi@student.pradita.ac.id", Role: "STUDENT", StudentNumber: "2023001", Password: "Pradita123!" };

describe("CreateUserSchema / UpdateUserSchema (form admin kelola user)", () => {
  it("mahasiswa lengkap diterima dan nama/email dirapikan", () => {
    const parsed = CreateUserSchema.parse({ ...student, Name: "  Budi Santoso ", Email: " budi@student.pradita.ac.id " });
    expect(parsed.Name).toBe("Budi Santoso");
    expect(parsed.Email).toBe("budi@student.pradita.ac.id");
  });

  it("mahasiswa tanpa NIM ditolak di field StudentNumber", () => {
    expect(errorsOf(CreateUserSchema.safeParse({ ...student, StudentNumber: "" })).StudentNumber).toBe("NIM wajib diisi untuk mahasiswa");
  });

  it("staf tanpa unit ditolak di field UnitId", () => {
    const result = CreateUserSchema.safeParse({ ...student, Role: "STAFF", StudentNumber: null });
    expect(errorsOf(result).UnitId).toBe("Unit wajib dipilih untuk staf");
  });

  it("staf dengan UnitId dari form (string) diterima dan diubah menjadi angka", () => {
    const parsed = CreateUserSchema.parse({ ...student, Role: "STAFF", StudentNumber: null, UnitId: "3" });
    expect(parsed.UnitId).toBe(3);
  });

  it("admin tidak wajib NIM maupun unit", () => {
    expect(CreateUserSchema.safeParse({ ...student, Role: "ADMIN", StudentNumber: null }).success).toBe(true);
  });

  it("peran di luar STUDENT/STAFF/ADMIN ditolak", () => {
    expect(errorsOf(CreateUserSchema.safeParse({ ...student, Role: "DOSEN" })).Role).toBe("Peran tidak valid");
  });

  it("nama kurang dari 3 karakter ditolak", () => {
    expect(errorsOf(CreateUserSchema.safeParse({ ...student, Name: "Bu" })).Name).toBe("Nama minimal 3 karakter");
  });

  it("edit user tidak meminta password, tetapi aturan peran tetap berlaku", () => {
    const { Password: _password, ...withoutPassword } = student;
    expect(UpdateUserSchema.safeParse(withoutPassword).success).toBe(true);
    expect(UpdateUserSchema.safeParse({ ...withoutPassword, Role: "STAFF" }).success).toBe(false);
  });
});

describe("ChangePasswordSchema dan UserListQuerySchema", () => {
  it("password baru sama dengan password lama ditolak", () => {
    const result = ChangePasswordSchema.safeParse({ CurrentPassword: "Pradita123!", NewPassword: "Pradita123!" });
    expect(errorsOf(result).NewPassword).toBe("Password baru harus berbeda dari password lama");
  });

  it("filter daftar user: UnitId dari query string diubah ke angka, peran salah ditolak", () => {
    expect(UserListQuerySchema.parse({ UnitId: "2", Keyword: "  budi " })).toEqual({ UnitId: 2, Keyword: "budi" });
    expect(UserListQuerySchema.safeParse({ Role: "GUEST" }).success).toBe(false);
  });
});

describe("UserListQuerySchema batas kata kunci (issue #53)", () => {
  it("kata kunci lebih dari 100 karakter ditolak", () => {
    expect(UserListQuerySchema.safeParse({ Keyword: "a".repeat(101) }).success).toBe(false);
    expect(UserListQuerySchema.safeParse({ Keyword: "a".repeat(100) }).success).toBe(true);
  });
});
