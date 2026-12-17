/**
 * Sesi login hanya dianggap tidak berlaku bila server menjawab 401 (token kedaluwarsa, dicabut, atau akun nonaktif).
 * Gangguan sementara (status 0 = jaringan/backend mati, 5xx, 503 database) TIDAK boleh menghapus token (issue #46):
 * pengguna cukup menekan "Coba lagi" setelah server pulih tanpa login ulang.
 */
export function IsSessionRejected(status: number): boolean {
  return status === 401;
}

export const ServerUnavailableMessage = "Server PraditaCare sedang tidak dapat dihubungi. Sesi Anda tetap tersimpan; coba lagi beberapa saat lagi.";

export type TokenChangeAction = "Ignore" | "Logout" | "Reload";

/**
 * Token login disimpan di localStorage yang dipakai bersama oleh semua tab. Bila tab lain login dengan akun lain
 * (mis. staf) atau logout, tab ini harus ikut menyesuaikan; kalau tidak, tab masih menampilkan menu admin tetapi
 * mengirim token akun lain sehingga API menjawab 403 "Anda tidak memiliki akses untuk aksi ini".
 * changedKey null berarti localStorage dikosongkan seluruhnya (localStorage.clear()).
 */
export function TokenChangeActionFor(changedKey: string | null, tokenKey: string, oldToken: string | null, newToken: string | null): TokenChangeAction {
  if (changedKey !== null && changedKey !== tokenKey) return "Ignore";
  if (changedKey === null) return newToken ? "Reload" : "Logout";
  if (oldToken === newToken) return "Ignore";
  return newToken ? "Reload" : "Logout";
}
