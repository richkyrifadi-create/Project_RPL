/**
 * Sesi login hanya dianggap tidak berlaku bila server menjawab 401 (token kedaluwarsa, dicabut, atau akun nonaktif).
 * Gangguan sementara (status 0 = jaringan/backend mati, 5xx, 503 database) TIDAK boleh menghapus token (issue #46):
 * pengguna cukup menekan "Coba lagi" setelah server pulih tanpa login ulang.
 */
export function IsSessionRejected(status: number): boolean {
  return status === 401;
}

export const ServerUnavailableMessage = "Server PraditaCare sedang tidak dapat dihubungi. Sesi Anda tetap tersimpan; coba lagi beberapa saat lagi.";
