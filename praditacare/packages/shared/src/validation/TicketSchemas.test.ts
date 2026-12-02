import { describe, expect, it } from "vitest";
import {
  AssignTicketSchema,
  ChangeCategorySchema,
  ChangeStatusSchema,
  CreateCommentSchema,
  CreateTicketSchema,
  DashboardQuerySchema,
  FeedbackSchema,
  ReopenTicketSchema,
  TicketListQuerySchema
} from "./TicketSchemas.js";

const firstErrors = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) => {
  const errors: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) errors[issue.path.join(".")] ??= issue.message;
  return errors;
};

const ticket = { Title: "AC kelas mati", Description: "AC di ruang 301 tidak dingin sejak pagi", CategoryId: "2" };

describe("CreateTicketSchema (form buat tiket mahasiswa)", () => {
  it("data minimal diterima dengan default prioritas Sedang dan tidak anonim", () => {
    const parsed = CreateTicketSchema.parse(ticket);
    expect(parsed).toMatchObject({ CategoryId: 2, Priority: "MEDIUM", IsAnonymous: false, Location: null });
  });

  it("judul < 5 karakter dan deskripsi < 10 karakter ditolak", () => {
    const errors = firstErrors(CreateTicketSchema.safeParse({ ...ticket, Title: "AC", Description: "rusak" }));
    expect(errors).toMatchObject({ Title: "Judul minimal 5 karakter", Description: "Deskripsi minimal 10 karakter" });
  });

  it("kategori belum dipilih ditolak", () => {
    expect(firstErrors(CreateTicketSchema.safeParse({ ...ticket, CategoryId: "0" })).CategoryId).toBe("Kategori wajib dipilih");
  });

  it("lokasi dirapikan (spasi ganda) dan lokasi 2 karakter ditolak", () => {
    expect(CreateTicketSchema.parse({ ...ticket, Location: "  Gedung   A  lt 3 " }).Location).toBe("Gedung A lt 3");
    expect(firstErrors(CreateTicketSchema.safeParse({ ...ticket, Location: "A1" })).Location).toBe("Lokasi minimal 3 karakter");
  });

  it("prioritas di luar daftar ditolak, anonim dari checkbox dibaca true", () => {
    expect(firstErrors(CreateTicketSchema.safeParse({ ...ticket, Priority: "SUPER" })).Priority).toBe("Prioritas tidak valid");
    expect(CreateTicketSchema.parse({ ...ticket, IsAnonymous: "on" }).IsAnonymous).toBe(true);
  });
});

describe("ChangeStatusSchema (staf mengubah status)", () => {
  it.each(["RESOLVED", "REJECTED", "WAITING_REPORTER"])("status %s wajib catatan", (Status) => {
    expect(firstErrors(ChangeStatusSchema.safeParse({ Status })).Note).toBe("Catatan wajib diisi untuk status ini");
  });

  it("catatan berisi spasi saja dianggap kosong", () => {
    expect(ChangeStatusSchema.safeParse({ Status: "RESOLVED", Note: "    " }).success).toBe(false);
  });

  it("IN_PROGRESS boleh tanpa catatan; status asing ditolak", () => {
    expect(ChangeStatusSchema.safeParse({ Status: "IN_PROGRESS" }).success).toBe(true);
    expect(firstErrors(ChangeStatusSchema.safeParse({ Status: "DONE" })).Status).toBe("Status tidak valid");
  });
});

describe("Komentar, buka ulang, tugaskan, ubah kategori", () => {
  it("komentar kosong ditolak; IsInternal default false", () => {
    expect(firstErrors(CreateCommentSchema.safeParse({ Body: "  " })).Body).toBe("Komentar wajib diisi");
    expect(CreateCommentSchema.parse({ Body: "Sudah dicek" }).IsInternal).toBe(false);
  });

  it("alasan buka ulang minimal 5 karakter", () => {
    expect(firstErrors(ReopenTicketSchema.safeParse({ Note: "lagi" })).Note).toBe("Alasan minimal 5 karakter");
  });

  it("AssigneeId null berarti lepas penugasan; string angka diubah ke number", () => {
    expect(AssignTicketSchema.parse({ AssigneeId: null })).toEqual({ AssigneeId: null });
    expect(AssignTicketSchema.parse({ AssigneeId: "7" })).toEqual({ AssigneeId: 7 });
  });

  it("ubah kategori tanpa kategori ditolak", () => {
    expect(firstErrors(ChangeCategorySchema.safeParse({ CategoryId: "" })).CategoryId).toBe("Kategori wajib dipilih");
  });
});

describe("FeedbackSchema (rating penanganan)", () => {
  it("rating 6 ditolak", () => {
    expect(firstErrors(FeedbackSchema.safeParse({ Rating: 6 })).Rating).toBe("Rating 1 sampai 5");
  });

  it("rating rendah tanpa alasan ditolak di field Comment, rating 5 tanpa komentar diterima", () => {
    expect(firstErrors(FeedbackSchema.safeParse({ Rating: "1" })).Comment).toMatch(/mohon jelaskan alasannya/);
    expect(FeedbackSchema.parse({ Rating: "5" })).toEqual({ Rating: 5 });
  });
});

describe("TicketListQuerySchema dan DashboardQuerySchema (filter)", () => {
  it("default halaman 1, 20 per halaman, urut CreatedAt", () => {
    expect(TicketListQuerySchema.parse({})).toEqual({ SortBy: "CreatedAt", Page: 1, PageSize: 20 });
  });

  it("PageSize di atas 100 ditolak agar query tidak terlalu berat", () => {
    expect(TicketListQuerySchema.safeParse({ PageSize: "500" }).success).toBe(false);
  });

  it("AssigneeId menerima 'me', 'none', atau angka", () => {
    expect(TicketListQuerySchema.parse({ AssigneeId: "me" }).AssigneeId).toBe("me");
    expect(TicketListQuerySchema.parse({ AssigneeId: "none" }).AssigneeId).toBe("none");
    expect(TicketListQuerySchema.parse({ AssigneeId: "4" }).AssigneeId).toBe(4);
  });

  it("tanggal dengan format salah ditolak", () => {
    expect(firstErrors(DashboardQuerySchema.safeParse({ From: "02-12-2026" })).From).toBe("Tanggal awal tidak valid");
  });
});
