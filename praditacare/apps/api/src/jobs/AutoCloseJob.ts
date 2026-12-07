import cron from "node-cron";
import { AutoCloseDays, AutoCloseThreshold } from "@praditacare/shared";
import { prisma } from "../Prisma.js";
import { Log, SafeErrorFields } from "../security/SafeLog.js";
import { ApplyStatusChange } from "../services/TicketService.js";

export async function AutoCloseResolvedTickets(): Promise<number> {
  const threshold = AutoCloseThreshold(new Date());
  const tickets = await prisma.ticket.findMany({ where: { Status: "RESOLVED", ResolvedAt: { lte: threshold }, Feedback: null } });
  let closed = 0;
  for (const ticket of tickets) {
    // "skip": tiket yang baru saja dinilai atau dibuka kembali oleh pelapor tidak ikut ditutup.
    const changed = await prisma.$transaction((tx) =>
      ApplyStatusChange(tx, {
        Ticket: ticket,
        ToStatus: "CLOSED",
        ChangedById: null,
        Note: `Ditutup otomatis oleh sistem setelah ${AutoCloseDays} hari tanpa feedback`,
        OnConflict: "skip"
      })
    );
    if (changed) closed += 1;
  }
  return closed;
}

export function StartAutoCloseJob() {
  const run = () =>
    AutoCloseResolvedTickets()
      .then((count) => count && Log.Info("job.auto_close", { closed: count }))
      .catch((err) => Log.Error("job.auto_close_failed", SafeErrorFields(err, false)));
  run();
  cron.schedule("0 * * * *", run, { timezone: "Asia/Jakarta" });
}
