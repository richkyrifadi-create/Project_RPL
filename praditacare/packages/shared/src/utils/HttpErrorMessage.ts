/**
 * Pesan untuk respons error yang tidak berisi JSON dari API, mis. halaman HTML bawaan Nginx
 * (413 upload terlalu besar, 502/504 saat aplikasi restart atau sedang diperbarui).
 */
export function DefaultErrorMessage(status: number): string {
  if (status === 413) return "Ukuran file atau data terlalu besar. Maksimal 5 file dan 5 MB per file.";
  if (status === 429) return "Terlalu banyak permintaan. Coba lagi beberapa saat lagi.";
  if (status === 502 || status === 503 || status === 504) {
    return "Server sedang tidak tersedia atau sedang diperbarui. Coba lagi beberapa saat lagi.";
  }
  if (status >= 500) return "Terjadi kesalahan pada server. Coba lagi beberapa saat lagi.";
  return `Terjadi kesalahan (${status})`;
}
