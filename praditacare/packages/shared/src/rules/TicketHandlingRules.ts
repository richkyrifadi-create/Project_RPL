// Aturan penanganan tiket oleh staf/admin di luar perubahan status: pindah kategori, catatan perubahan, penugasan.
import { TicketPriorityLabels } from "../constants/Labels.js";
import type { TicketPriority } from "../enums/TicketPriority.js";
import { Allow, Deny, type RuleResult } from "./RuleResult.js";

export interface CategoryMoveTarget {
  Id: number;
  IsActive: boolean;
  UnitIsActive: boolean;
}

/** Tujuan pindah kategori harus aktif dan unitnya aktif (sama dengan aturan membuat tiket, issue #28). */
export function CheckCategoryMove(target: CategoryMoveTarget | null, currentCategoryId: number): RuleResult {
  if (!target || !target.IsActive || !target.UnitIsActive) return Deny("Kategori tidak tersedia");
  if (target.Id === currentCategoryId) return Deny("Tiket sudah berada di kategori tersebut");
  return Allow();
}

export interface StaffAccountState {
  Role: string;
  UnitId: number | null;
  IsActive: boolean;
}

/**
 * Alasan tiket aktif seorang staf harus dilepas setelah admin mengubah akunnya, atau null bila tidak perlu (issue #29).
 * Staf nonaktif, pindah unit, atau bukan staf lagi tidak boleh tetap menjadi petugas (dan tetap punya akses ke tiket unit lama).
 */
export function AssignmentReleaseReason(before: StaffAccountState, after: StaffAccountState): string | null {
  if (before.Role !== "STAFF") return null;
  if (!after.IsActive) return "akun staf dinonaktifkan";
  if (after.Role !== "STAFF") return "peran akun bukan staf lagi";
  if (after.UnitId !== before.UnitId) return "staf dipindahkan ke unit lain";
  return null;
}

/** Catatan internal perubahan prioritas, atau null bila tidak berubah (issue #35). */
export function PriorityChangeNote(from: TicketPriority, to: TicketPriority): string | null {
  return from === to ? null : `Prioritas diubah dari ${TicketPriorityLabels[from]} ke ${TicketPriorityLabels[to]}.`;
}

/** Catatan internal perubahan petugas (null = belum ditugaskan), atau null bila tidak berubah (issue #35). */
export function AssigneeChangeNote(from: { Id: number; Name: string } | null, to: { Id: number; Name: string } | null): string | null {
  if ((from?.Id ?? null) === (to?.Id ?? null)) return null;
  const name = (user: { Name: string } | null) => user?.Name ?? "belum ditugaskan";
  return `Petugas diubah dari ${name(from)} ke ${name(to)}.`;
}

export interface TicketAccessViewer {
  Id: number;
  Role: string;
  UnitId: number | null;
}

/**
 * Apakah user masih boleh membuka tiket ini (sama dengan TicketScope di API): mahasiswa hanya tiketnya sendiri,
 * staf tiket unitnya atau yang ditugaskan kepadanya, admin semua tiket.
 * Dipakai web setelah pindah kategori: staf unit asal tidak berhak lagi melihat tiket yang pindah unit (issue #48).
 */
export function CanViewTicket(ticket: { ReporterId: number | null; UnitId: number; AssigneeId: number | null; IsMine?: boolean }, viewer: TicketAccessViewer): boolean {
  if (viewer.Role === "ADMIN") return true;
  if (viewer.Role === "STAFF") return ticket.UnitId === viewer.UnitId || ticket.AssigneeId === viewer.Id;
  return ticket.IsMine ?? ticket.ReporterId === viewer.Id;
}

/** Pesan di antrian setelah tiket dipindahkan keluar dari unit staf. */
export const MovedOutNotice = (ticketNumber: string, unitName: string) =>
  `Tiket ${ticketNumber} dipindahkan ke unit ${unitName} dan kini ditangani unit tersebut.`;
