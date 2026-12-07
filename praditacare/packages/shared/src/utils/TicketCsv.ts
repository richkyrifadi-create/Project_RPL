// Export antrian tiket ke CSV (fitur #38). Dipakai API; datanya Ticket yang sudah difilter privasinya oleh MapTicket.
import { AppTimeZone, SlaStatusLabels, TicketPriorityLabels, TicketStatusLabels } from "../constants/Labels.js";
import type { Ticket } from "../models/Ticket.js";

/** Excel versi Indonesia memakai ; sebagai pemisah kolom; BOM agar huruf non-ASCII terbaca UTF-8. */
export const CsvSeparator = ";";
export const CsvBom = "﻿";
export const MaxExportRows = 5000;

export const TicketCsvHeader = [
  "Nomor", "Judul", "Kategori", "Unit", "Pelapor", "Prioritas", "Status", "SLA",
  "Dibuat", "Batas SLA", "Selesai", "Petugas", "Lokasi"
];

/**
 * Satu sel CSV: dikutip bila perlu, dan sel yang diawali = + - @ (rumus) diberi awalan ' agar tidak dieksekusi
 * spreadsheet (CSV/formula injection), karena judul dan lokasi ditulis bebas oleh mahasiswa.
 */
export function CsvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function ToCsv(rows: (string | number | null | undefined)[][]): string {
  return CsvBom + rows.map((row) => row.map(CsvCell).join(CsvSeparator)).join("\r\n") + "\r\n";
}

/** Tanggal WIB yang bisa diurutkan di spreadsheet: 2026-12-07 16:40. */
export function FormatCsvDateTime(value: string | Date | null | undefined): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: AppTimeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false
  }).format(new Date(value));
}

export function TicketCsvRow(ticket: Ticket): string[] {
  return [
    ticket.TicketNumber,
    ticket.Title ?? "(rahasia)",
    ticket.CategoryName,
    ticket.UnitName,
    ticket.ReporterName,
    TicketPriorityLabels[ticket.Priority],
    TicketStatusLabels[ticket.Status],
    SlaStatusLabels[ticket.SlaStatus],
    FormatCsvDateTime(ticket.CreatedAt),
    FormatCsvDateTime(ticket.DueAt),
    FormatCsvDateTime(ticket.ResolvedAt),
    ticket.AssigneeName ?? "",
    ticket.IsContentHidden ? "" : ticket.Location ?? ""
  ];
}

export function TicketsToCsv(tickets: Ticket[]): string {
  return ToCsv([TicketCsvHeader, ...tickets.map(TicketCsvRow)]);
}
