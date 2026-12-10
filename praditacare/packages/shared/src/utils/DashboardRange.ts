// Rentang tanggal dashboard (YYYY-MM-DD, WIB). Dipakai API dan web agar nilai default selalu sama (issue #49, #50).
import { DateRangeError } from "../validation/TicketSchemas.js";
import { ToJakartaDateInput } from "./FormatDate.js";

/** Panjang rentang default: 30 hari termasuk hari ini/tanggal akhir. */
export const DashboardDefaultDays = 30;

export type DashboardRange = { From: string; To: string; Error?: undefined } | { From?: undefined; To?: undefined; Error: string };

function ShiftDate(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Melengkapi tanggal yang kosong:
 * - keduanya kosong: 30 hari terakhir sampai hari ini;
 * - hanya "Sampai": "Dari" = 29 hari sebelum "Sampai" (bukan dihitung dari hari ini, yang bisa membuat rentang terbalik);
 * - hanya "Dari": "Sampai" = hari ini.
 * Rentang yang tetap terbalik setelah dilengkapi dikembalikan sebagai Error.
 */
export function ResolveDashboardRange(from: string | undefined, to: string | undefined, today: Date): DashboardRange {
  const resolvedTo = to || ToJakartaDateInput(today);
  const resolvedFrom = from || ShiftDate(resolvedTo, -(DashboardDefaultDays - 1));
  if (resolvedFrom > resolvedTo) return { Error: DateRangeError };
  return { From: resolvedFrom, To: resolvedTo };
}
