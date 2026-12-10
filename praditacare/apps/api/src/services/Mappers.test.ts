import { describe, expect, it } from "vitest";
import { MapComment, MapTicket } from "./Mappers.js";

const D = new Date("2026-12-10T03:00:00Z");
const ReporterId = 7;
const Attachment = (id: number, uploadedById: number, commentId: number | null = null) => ({
  Id: id, TicketId: 14, CommentId: commentId, UploadedById: uploadedById, FileName: "bukti.png",
  StoredPath: "2026/12/x.png", MimeType: "image/png", SizeBytes: 100, CreatedAt: D
});
const User = (id: number, name: string, role: "STUDENT" | "STAFF" | "ADMIN") => ({
  Id: id, Name: name, Email: `${id}@x.id`, PasswordHash: "x", Role: role, StudentNumber: null, StudyProgram: null,
  UnitId: null, IsActive: true, LastLoginAt: null, PasswordChangedAt: null, CreatedAt: D, UpdatedAt: D
});

function Ticket(isAnonymous: boolean) {
  return {
    Id: 14, TicketNumber: "PC-2026-000014", ReporterId, CategoryId: 1, UnitId: 4, AssigneeId: null, Title: "Wifi mati",
    Description: "Wifi lab mati", Location: "Lab 3", Priority: "MEDIUM", Status: "OPEN", IsAnonymous: isAnonymous,
    DueAt: D, FirstResponseAt: null, ResolvedAt: null, ClosedAt: null, CreatedAt: D, UpdatedAt: D,
    Category: { Id: 1, UnitId: 4, Name: "Wi-Fi", Description: "", SlaHours: 24, IsConfidential: false, RequiresLocation: false, IsActive: true, CreatedAt: D, UpdatedAt: D },
    Unit: { Id: 4, Code: "IT", Name: "IT", Email: "it@x.id", IsActive: true, CreatedAt: D, UpdatedAt: D },
    Reporter: User(ReporterId, "Budi", "STUDENT"),
    Assignee: null,
    Feedback: null,
    Attachments: [Attachment(1, ReporterId), Attachment(2, 5)]
  } as never;
}
const Comment = (authorId: number) =>
  ({ Id: 3, TicketId: 14, AuthorId: authorId, Body: "Foto tambahan", IsInternal: false, CreatedAt: D,
     Author: User(authorId, authorId === ReporterId ? "Budi" : "Agus", authorId === ReporterId ? "STUDENT" : "STAFF"),
     Attachments: [Attachment(9, authorId, 3)] }) as never;

const Admin = { Id: 1, Name: "Admin", Role: "ADMIN" as const, UnitId: null };
const Staff = { Id: 5, Name: "Agus", Role: "STAFF" as const, UnitId: 4 };
const Reporter = { Id: ReporterId, Name: "Budi", Role: "STUDENT" as const, UnitId: null };

describe("Identitas pelapor anonim tidak bocor lewat lampiran", () => {
  it("tiket anonim: UploadedById lampiran pelapor disembunyikan dari admin dan staf", () => {
    for (const viewer of [Admin, Staff]) {
      const mapped = MapTicket(Ticket(true), viewer);
      expect(mapped.ReporterId).toBeNull();
      expect(mapped.Attachments.map((a) => a.UploadedById)).toEqual([null, 5]);
    }
  });

  it("komentar pelapor anonim: UploadedById lampiran komentar ikut disembunyikan", () => {
    const mapped = MapComment(Comment(ReporterId), Ticket(true), Admin);
    expect(mapped.AuthorId).toBeNull();
    expect(mapped.Attachments[0].UploadedById).toBeNull();
  });

  it("lampiran dari staf tetap menampilkan pengunggahnya", () => {
    expect(MapComment(Comment(5), Ticket(true), Admin).Attachments[0].UploadedById).toBe(5);
  });

  it("pelapor sendiri dan tiket tidak anonim tetap melihat id pengunggah", () => {
    expect(MapTicket(Ticket(true), Reporter).Attachments[0].UploadedById).toBe(ReporterId);
    expect(MapTicket(Ticket(false), Admin).Attachments[0].UploadedById).toBe(ReporterId);
  });
});
