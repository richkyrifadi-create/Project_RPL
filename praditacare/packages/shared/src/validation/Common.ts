import { z } from "zod";

// Pesan bawaan Zod (tipe salah, angka di luar batas, pilihan tidak valid) dalam bahasa Indonesia, bukan Inggris.
z.config(z.locales.id());

export const BooleanLike = z.preprocess((value) => {
  if (typeof value === "string") return value === "true" || value === "1" || value === "on";
  return value;
}, z.boolean());

export const IdParamSchema = z.object({ Id: z.coerce.number().int().positive("Id tidak valid") });

export const RequiredText = (label: string, min = 1, max = 255) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(min, min <= 1 ? `${label} wajib diisi` : `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);
