import { describe, expect, it } from "vitest";
import { IsTokenRevoked } from "./TokenRevocation.js";

const ChangedAt = new Date("2026-12-07T10:00:05.400Z");
const Seconds = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

describe("IsTokenRevoked (issue #30: token lama setelah ganti/reset password)", () => {
  it("password belum pernah diganti: token tetap berlaku", () => {
    expect(IsTokenRevoked(Seconds("2026-12-01T00:00:00Z"), null)).toBe(false);
  });
  it("token terbit sebelum password diganti: ditolak", () => {
    expect(IsTokenRevoked(Seconds("2026-12-07T09:00:00Z"), ChangedAt)).toBe(true);
    expect(IsTokenRevoked(Seconds("2026-12-07T10:00:04.999Z"), ChangedAt)).toBe(true);
  });
  it("token baru dari sesi yang mengganti password (detik yang sama atau sesudahnya): berlaku", () => {
    expect(IsTokenRevoked(Seconds("2026-12-07T10:00:05.900Z"), ChangedAt)).toBe(false);
    expect(IsTokenRevoked(Seconds("2026-12-07T11:00:00Z"), ChangedAt)).toBe(false);
  });
  it("token tanpa iat dianggap tidak sah bila password pernah diganti", () => {
    expect(IsTokenRevoked(undefined, ChangedAt)).toBe(true);
  });
});
