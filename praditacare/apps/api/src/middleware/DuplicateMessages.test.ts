import { describe, expect, it } from "vitest";
import { DuplicateMessage } from "./DuplicateMessages.js";

describe("DuplicateMessage (data duplikat tanpa nama index database)", () => {
  it("kode unit duplikat", () => {
    expect(DuplicateMessage("Unit_Code_key")).toEqual({ Message: "Kode unit sudah digunakan", Errors: { Code: ["Kode unit sudah digunakan"] } });
  });

  it("email user duplikat", () => {
    expect(DuplicateMessage("User_Email_key")).toEqual({ Message: "Email sudah terdaftar", Errors: { Email: ["Email sudah terdaftar"] } });
  });

  it("NIM duplikat, target berupa daftar kolom", () => {
    expect(DuplicateMessage(["StudentNumber"]).Errors).toEqual({ StudentNumber: ["NIM sudah terdaftar"] });
  });

  it("index tidak dikenal: pesan umum tanpa nama index", () => {
    const result = DuplicateMessage("Something_Secret_key");
    expect(result.Message).toBe("Data yang sama sudah ada");
    expect(JSON.stringify(result)).not.toContain("_key");
  });
});
