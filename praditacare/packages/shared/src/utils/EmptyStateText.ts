import { TicketStatusLabels } from "../constants/Labels.js";
import type { TicketStatus } from "../enums/TicketStatus.js";

export interface EmptyStateText {
  Title: string;
  Description: string;
  /** true: daftar kosong karena filter, tampilkan tombol reset (bukan ajakan membuat tiket). */
  IsFiltered: boolean;
}

/**
 * Teks daftar kosong di Tiket Saya (issue #32): "belum pernah membuat tiket" berbeda dengan "filter tidak cocok".
 */
export function MyTicketsEmptyState(filter: { Status?: TicketStatus | ""; Keyword?: string }): EmptyStateText {
  const keyword = filter.Keyword?.trim();
  if (keyword) {
    return {
      Title: `Tidak ada tiket yang cocok dengan "${keyword}"`,
      Description: "Coba cari dengan nomor tiket (mis. PC-2026-000123), kata lain dari judul, atau lokasi.",
      IsFiltered: true
    };
  }
  if (filter.Status) {
    return {
      Title: `Tidak ada tiket berstatus ${TicketStatusLabels[filter.Status]}`,
      Description: "Tiket Anda yang lain tetap ada. Pilih status lain atau tampilkan semua tiket.",
      IsFiltered: true
    };
  }
  return {
    Title: "Belum ada tiket",
    Description: "Ada kendala akademik, keuangan, fasilitas, IT, atau butuh konseling? Kirim tiket dan unit terkait akan membantu.",
    IsFiltered: false
  };
}
