import type { SlaStatus } from "../enums/SlaStatus.js";

export interface SlaInput {
  DueAt: string | Date;
  SlaHours: number;
  /** Waktu tiket dibuat. Bila ada, ambang "Berisiko" memakai rentang SLA tiket itu sendiri (DueAt - CreatedAt). */
  CreatedAt?: string | Date;
  /** Status tiket. Ditutup tanpa pernah Selesai = dibatalkan pelapor (fitur #36), tidak dinilai SLA. */
  Status?: string;
  ResolvedAt?: string | Date | null;
  ClosedAt?: string | Date | null;
}

/**
 * Tiket Ditutup selalu melewati Selesai (feedback atau tutup otomatis) sehingga punya ResolvedAt.
 * Ditutup tanpa ResolvedAt hanya terjadi bila pelapor membatalkan tiket yang belum diproses (fitur #36).
 */
export function IsCancelledByReporter(ticket: { Status?: string; ResolvedAt?: string | Date | null }): boolean {
  return ticket.Status === "CLOSED" && !ticket.ResolvedAt;
}

export function GetSlaStatus(input: SlaInput, now: Date = new Date()): SlaStatus {
  if (IsCancelledByReporter(input)) return "CANCELLED";
  const dueAt = new Date(input.DueAt).getTime();
  const finishedRaw = input.ResolvedAt ?? input.ClosedAt ?? null;
  if (finishedRaw) {
    return new Date(finishedRaw).getTime() <= dueAt ? "MET" : "BREACHED";
  }
  const remainingMs = dueAt - now.getTime();
  if (remainingMs < 0) return "OVERDUE";
  // SLA kategori bisa diubah admin atau tiket dipindah kategori setelah dibuat, sedangkan DueAt tetap (issue #27).
  const ticketWindowMs = input.CreatedAt ? dueAt - new Date(input.CreatedAt).getTime() : 0;
  const slaMs = ticketWindowMs > 0 ? ticketWindowMs : input.SlaHours * 3600 * 1000;
  return remainingMs < slaMs * 0.25 ? "AT_RISK" : "ON_TRACK";
}

export function GetRemainingText(dueAt: string | Date, now: Date = new Date()): string {
  const diffMs = new Date(dueAt).getTime() - now.getTime();
  const totalMinutes = Math.round(Math.abs(diffMs) / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = days > 0 ? `${days} hari ${hours} jam` : hours > 0 ? `${hours} jam ${minutes} menit` : `${minutes} menit`;
  return diffMs >= 0 ? `Sisa ${parts}` : `Terlambat ${parts}`;
}
