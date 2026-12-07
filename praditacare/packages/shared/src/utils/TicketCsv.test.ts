import { describe, expect, it } from "vitest";
import type { Ticket } from "../models/Ticket.js";
import { CsvBom, CsvCell, FormatCsvDateTime, TicketCsvRow, TicketsToCsv } from "./TicketCsv.js";

const Base = {
  Id: 1, TicketNumber: "PC-2026-000001", ReporterId: null, ReporterName: "Anonim", CategoryId: 1, CategoryName: "Kerusakan Fasilitas",
  UnitId: 3, UnitName: "Sarana Prasarana", AssigneeId: null, AssigneeName: null, Title: "AC mati", Description: "AC ruang 301 mati",
  Location: "Gedung A; Ruang 301", Priority: "HIGH", Status: "OPEN", IsAnonymous: true, IsConfidential: false, IsContentHidden: false,
  IsMine: false, SlaHours: 48, SlaStatus: "ON_TRACK", DueAt: "2026-12-09T09:40:00.000Z", FirstResponseAt: null, ResolvedAt: null,
  ClosedAt: null, CreatedAt: "2026-12-07T09:40:00.000Z", UpdatedAt: "2026-12-07T09:40:00.000Z", Feedback: null, Attachments: []
} as unknown as Ticket;

describe("Fitur #38 export CSV", () => {
  it("sel berisi ; tanda kutip atau baris baru dikutip dengan benar", () => {
    expect(CsvCell("Gedung A; Ruang 301")).toBe('"Gedung A; Ruang 301"');
    expect(CsvCell('Kata "rusak"')).toBe('"Kata ""rusak"""');
    expect(CsvCell("baris1\nbaris2")).toBe('"baris1\nbaris2"');
    expect(CsvCell(null)).toBe("");
  });

  it("mencegah CSV/formula injection dari judul yang ditulis mahasiswa", () => {
    expect(CsvCell("=HYPERLINK(\"http://x\")")).toBe("\"'=HYPERLINK(\"\"http://x\"\")\"");
    expect(CsvCell("+62 812")).toBe("'+62 812");
    expect(CsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("tanggal ditulis dalam WIB dan bisa diurutkan", () => {
    expect(FormatCsvDateTime("2026-12-07T09:40:00.000Z")).toBe("2026-12-07 16:40");
    expect(FormatCsvDateTime(null)).toBe("");
  });

  it("baris tiket memakai label Indonesia dan data yang sudah difilter privasi", () => {
    expect(TicketCsvRow(Base)).toEqual([
      "PC-2026-000001", "AC mati", "Kerusakan Fasilitas", "Sarana Prasarana", "Anonim", "Tinggi", "Terbuka", "Sesuai Jadwal",
      "2026-12-07 16:40", "2026-12-09 16:40", "", "", "Gedung A; Ruang 301"
    ]);
  });

  it("tiket rahasia yang disembunyikan dari admin: judul dan lokasi tidak ikut", () => {
    const row = TicketCsvRow({ ...Base, Title: null, Location: null, IsContentHidden: true });
    expect(row[1]).toBe("(rahasia)");
    expect(row[12]).toBe("");
  });

  it("file diawali BOM + baris judul kolom, dipisah ;", () => {
    const csv = TicketsToCsv([Base]);
    expect(csv.startsWith(`${CsvBom}Nomor;Judul;Kategori;Unit;Pelapor;Prioritas;Status;SLA;Dibuat;Batas SLA;Selesai;Petugas;Lokasi\r\n`)).toBe(true);
    expect(csv.trim().split("\r\n")).toHaveLength(2);
  });
});
