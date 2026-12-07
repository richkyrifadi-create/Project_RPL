// Penghitung karakter form (fitur #39). Batasnya sama dengan skema API agar pesan di form dan di server selalu cocok.

export interface TextLimit {
  Min: number;
  Max: number;
}

export const TicketTextLimits = {
  Title: { Min: 5, Max: 200 },
  Description: { Min: 10, Max: 5000 }
} as const satisfies Record<string, TextLimit>;

export interface CharCountInfo {
  Text: string;
  IsInvalid: boolean;
}

/** Panjang dihitung setelah trim, sama seperti validasi server. Belum diisi tidak dianggap salah (belum disentuh). */
export function CharCount(value: string, limit: TextLimit): CharCountInfo {
  const length = value.trim().length;
  const counter = `${length.toLocaleString("id-ID")} / ${limit.Max.toLocaleString("id-ID")} karakter`;
  if (length > limit.Max) return { Text: `${counter} · kelebihan ${length - limit.Max}`, IsInvalid: true };
  if (length > 0 && length < limit.Min) return { Text: `${counter} · kurang ${limit.Min - length} lagi`, IsInvalid: true };
  return { Text: counter, IsInvalid: false };
}
