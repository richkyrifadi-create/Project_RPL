import { describe, expect, it } from "vitest";
import { CategoryListQuerySchema, CategorySchema, UnitSchema } from "./MasterSchemas.js";

const firstErrors = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) => {
  const errors: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) errors[issue.path.join(".")] ??= issue.message;
  return errors;
};

describe("UnitSchema (form admin kelola unit)", () => {
  it("kode unit diubah ke huruf besar dan dirapikan", () => {
    expect(UnitSchema.parse({ Code: " baak ", Name: "Biro Akademik", Email: "baak@pradita.ac.id" }).Code).toBe("BAAK");
  });

  it("kode 1 karakter dan email salah ditolak", () => {
    const errors = firstErrors(UnitSchema.safeParse({ Code: "B", Name: "Biro Akademik", Email: "baak" }));
    expect(errors).toMatchObject({ Code: "Kode minimal 2 karakter", Email: "Format email tidak valid" });
  });

  it("kode lebih dari 20 karakter ditolak", () => {
    expect(firstErrors(UnitSchema.safeParse({ Code: "X".repeat(21), Name: "Unit Panjang", Email: "a@b.id" })).Code).toBe("Kode maksimal 20 karakter");
  });

  it("IsActive dari checkbox form ('on') dibaca sebagai true", () => {
    expect(UnitSchema.parse({ Code: "IT", Name: "Unit IT", Email: "it@pradita.ac.id", IsActive: "on" }).IsActive).toBe(true);
  });
});

describe("CategorySchema (form admin kelola kategori)", () => {
  const valid = { UnitId: "1", Name: "AC rusak", SlaHours: "24" };

  it("nilai dari form diubah ke tipe yang benar dan default diisi", () => {
    expect(CategorySchema.parse(valid)).toEqual({
      UnitId: 1,
      Name: "AC rusak",
      Description: "",
      SlaHours: 24,
      IsConfidential: false,
      RequiresLocation: false
    });
  });

  it("unit belum dipilih (nilai 0 dari dropdown) ditolak", () => {
    expect(firstErrors(CategorySchema.safeParse({ ...valid, UnitId: "0" })).UnitId).toBe("Unit wajib dipilih");
  });

  it("SLA di luar 1-720 jam ditolak", () => {
    expect(firstErrors(CategorySchema.safeParse({ ...valid, SlaHours: 0 })).SlaHours).toBe("SLA minimal 1 jam");
    expect(firstErrors(CategorySchema.safeParse({ ...valid, SlaHours: 721 })).SlaHours).toBe("SLA maksimal 720 jam");
  });

  it("SLA pecahan (1.5 jam) ditolak karena harus bilangan bulat", () => {
    expect(CategorySchema.safeParse({ ...valid, SlaHours: "1.5" }).success).toBe(false);
  });

  it("deskripsi lebih dari 500 karakter ditolak", () => {
    expect(firstErrors(CategorySchema.safeParse({ ...valid, Description: "d".repeat(501) })).Description).toBe("Deskripsi maksimal 500 karakter");
  });

  it("flag rahasia dan wajib lokasi dari string 'true'/'false'", () => {
    const parsed = CategorySchema.parse({ ...valid, IsConfidential: "true", RequiresLocation: "false" });
    expect([parsed.IsConfidential, parsed.RequiresLocation]).toEqual([true, false]);
  });
});

describe("Validasi tambahan (issue #53)", () => {
  const Unit = { Name: "Perpustakaan", Email: "perpus@pradita.ac.id" };
  it("kode unit dengan spasi atau karakter HTML ditolak", () => {
    for (const Code of ["AB CD", "<SCRIPT>", "IT'"]) expect(UnitSchema.safeParse({ ...Unit, Code }).success).toBe(false);
  });
  it("kode unit huruf/angka/-/_ diterima dan dijadikan huruf besar", () => {
    expect(UnitSchema.parse({ ...Unit, Code: "lib-01_a" }).Code).toBe("LIB-01_A");
  });
  it("UnitId filter kategori harus bilangan bulat positif", () => {
    expect(CategoryListQuerySchema.safeParse({ UnitId: "abc" }).success).toBe(false);
    expect(CategoryListQuerySchema.safeParse({ UnitId: "1.5" }).success).toBe(false);
    expect(CategoryListQuerySchema.parse({ UnitId: "3", IncludeInactive: "true" })).toEqual({ UnitId: 3, IncludeInactive: true });
  });
});
