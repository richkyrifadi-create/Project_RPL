export interface SelectOption {
  Value: number;
  Label: string;
  Disabled?: boolean;
}

/**
 * Pastikan nilai saat ini selalu ada di pilihan dropdown (issue #33).
 * Tanpa ini, <select> yang nilainya tidak ada di daftar (petugas/kategori nonaktif) menampilkan pilihan lain.
 */
export function WithCurrentOption(options: SelectOption[], currentValue: number | null, currentLabel: string | null): SelectOption[] {
  if (currentValue === null || options.some((o) => o.Value === currentValue)) return options;
  return [{ Value: currentValue, Label: `${currentLabel ?? `#${currentValue}`} (nonaktif)`, Disabled: true }, ...options];
}
