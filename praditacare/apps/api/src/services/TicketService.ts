import type { Prisma, TicketStatus } from "@prisma/client";
import { FinalStatuses, FormatTicketNumber, JakartaYearMonth, StatusTimestampsFor } from "@praditacare/shared";
import { Conflict, Forbidden, NotFound } from "../HttpError.js";
import { prisma } from "../Prisma.js";
import type { AuthUser } from "../types/express.js";
import { IsContentHidden } from "./Mappers.js";
import { TicketInclude, type TicketWithRelations } from "./Includes.js";

export function TicketScope(user: AuthUser): Prisma.TicketWhereInput {
  if (user.Role === "STUDENT") return { ReporterId: user.Id };
  if (user.Role === "STAFF") return { OR: [{ UnitId: user.UnitId ?? -1 }, { AssigneeId: user.Id }] };
  return {};
}

export async function LoadTicket(id: number, user: AuthUser): Promise<TicketWithRelations> {
  const ticket = await prisma.ticket.findFirst({ where: { AND: [{ Id: id }, TicketScope(user)] }, include: TicketInclude });
  if (!ticket) throw NotFound("Tiket");
  return ticket;
}

export async function LoadTicketContent(id: number, user: AuthUser): Promise<TicketWithRelations> {
  const ticket = await LoadTicket(id, user);
  if (IsContentHidden(ticket, user)) throw Forbidden("Isi tiket rahasia hanya dapat dilihat oleh unit terkait");
  return ticket;
}

export function EnsureNotFinal(ticket: { Status: TicketStatus }) {
  if (FinalStatuses.includes(ticket.Status)) throw Conflict("Tiket sudah ditutup dan tidak dapat diubah");
}

export async function NextTicketNumber(tx: Prisma.TransactionClient, now: Date): Promise<string> {
  // Tahun menurut WIB: tiket 1 Januari 00.00-06.59 WIB tidak boleh masuk urutan tahun sebelumnya.
  const year = JakartaYearMonth(now).Year;
  await tx.$executeRaw`INSERT INTO TicketSequence (Year, LastNumber) VALUES (${year}, 1) ON DUPLICATE KEY UPDATE LastNumber = LastNumber + 1`;
  const sequence = await tx.ticketSequence.findUniqueOrThrow({ where: { Year: year } });
  return FormatTicketNumber(year, sequence.LastNumber);
}

/** Pesan bila status tiket sudah diubah orang lain (atau sistem) sejak halaman dimuat. */
export const StatusChangedMessage = "Status tiket sudah berubah. Muat ulang halaman lalu coba lagi.";

interface StatusChange {
  Ticket: { Id: number; Status: TicketStatus; FirstResponseAt: Date | null };
  ToStatus: TicketStatus;
  ChangedById: number | null;
  Note?: string | null;
  CountsAsFirstResponse?: boolean;
  Extra?: Prisma.TicketUncheckedUpdateInput;
  /** "throw" (default): 409 bila status sudah berubah. "skip": abaikan diam-diam (dipakai job dan balasan pelapor). */
  OnConflict?: "throw" | "skip";
}

type StatusTx = Pick<Prisma.TransactionClient, "ticket" | "ticketStatusHistory">;

/**
 * Mengubah status hanya bila status di database masih sama dengan yang dibaca sebelumnya
 * (optimistic locking). Dua request bersamaan tidak bisa sama-sama berhasil dan riwayat tidak ganda.
 * Mengembalikan true bila status benar-benar diubah.
 */
export async function ApplyStatusChange(tx: StatusTx, change: StatusChange): Promise<boolean> {
  const now = new Date();
  const data: Prisma.TicketUncheckedUpdateInput = {
    ...change.Extra,
    Status: change.ToStatus,
    ...StatusTimestampsFor(change.ToStatus, now, change.CountsAsFirstResponse ?? false, !!change.Ticket.FirstResponseAt)
  };
  const updated = await tx.ticket.updateMany({ where: { Id: change.Ticket.Id, Status: change.Ticket.Status }, data });
  if (updated.count === 0) {
    if (change.OnConflict === "skip") return false;
    throw Conflict(StatusChangedMessage);
  }
  await tx.ticketStatusHistory.create({
    data: {
      TicketId: change.Ticket.Id,
      FromStatus: change.Ticket.Status,
      ToStatus: change.ToStatus,
      ChangedById: change.ChangedById,
      Note: change.Note ?? null
    }
  });
  return true;
}
