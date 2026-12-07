import { describe, expect, it, vi } from "vitest";
import { ApplyStatusChange, StatusChangedMessage } from "./TicketService.js";

// Transaksi palsu: updateMany mengembalikan jumlah baris yang cocok dengan syarat status lama (seperti MariaDB).
function FakeTx(matchedRows: number) {
  return {
    ticket: { updateMany: vi.fn().mockResolvedValue({ count: matchedRows }) },
    ticketStatusHistory: { create: vi.fn().mockResolvedValue({}) }
  };
}
const Ticket = { Id: 7, Status: "IN_PROGRESS" as const, FirstResponseAt: null };

describe("ApplyStatusChange (issue #26: perubahan status bersamaan)", () => {
  it("update hanya bila status di database masih sama dengan yang dibaca", async () => {
    const tx = FakeTx(1);
    expect(await ApplyStatusChange(tx as never, { Ticket, ToStatus: "RESOLVED", ChangedById: 3, Note: "Beres" })).toBe(true);
    expect(tx.ticket.updateMany.mock.calls[0][0].where).toEqual({ Id: 7, Status: "IN_PROGRESS" });
    expect(tx.ticketStatusHistory.create).toHaveBeenCalledWith({
      data: { TicketId: 7, FromStatus: "IN_PROGRESS", ToStatus: "RESOLVED", ChangedById: 3, Note: "Beres" }
    });
  });

  it("status sudah diubah request lain: 409 dan riwayat tidak dicatat dua kali", async () => {
    const tx = FakeTx(0);
    await expect(ApplyStatusChange(tx as never, { Ticket, ToStatus: "REJECTED", ChangedById: 1, Note: "x" })).rejects.toMatchObject({
      Status: 409,
      message: StatusChangedMessage
    });
    expect(tx.ticketStatusHistory.create).not.toHaveBeenCalled();
  });

  it("OnConflict skip (job auto-close, balasan pelapor): tidak error, mengembalikan false", async () => {
    const tx = FakeTx(0);
    expect(await ApplyStatusChange(tx as never, { Ticket, ToStatus: "CLOSED", ChangedById: null, OnConflict: "skip" })).toBe(false);
    expect(tx.ticketStatusHistory.create).not.toHaveBeenCalled();
  });
});
