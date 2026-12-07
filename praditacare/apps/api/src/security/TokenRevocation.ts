/**
 * Token login (JWT) yang terbit sebelum password diganti/direset tidak berlaku lagi (issue #30).
 * `iat` JWT dalam detik, jadi perbandingan memakai detik: token baru yang dibuat pada detik yang sama
 * dengan perubahan password (sesi yang mengganti password) tetap berlaku.
 */
export function IsTokenRevoked(issuedAtSeconds: number | undefined, passwordChangedAt: Date | null): boolean {
  if (!passwordChangedAt) return false;
  if (issuedAtSeconds === undefined) return true;
  return issuedAtSeconds < Math.floor(passwordChangedAt.getTime() / 1000);
}
