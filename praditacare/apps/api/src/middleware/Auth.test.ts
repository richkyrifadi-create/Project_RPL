import jwt from "jsonwebtoken";
import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.JWT_SECRET ??= "unit-test-secret-yang-cukup-panjang-untuk-pengujian-0123456789";
});

const { GetAuthUser, RequireRole, SignToken } = await import("./Auth.js");
const { Config } = await import("../Config.js");
const { HttpError } = await import("../HttpError.js");

const staff = { Id: 5, Name: "Staf IT", Role: "STAFF" as const, UnitId: 1 };
const CallRequireRole = (authUser: unknown, ...roles: ("STUDENT" | "STAFF" | "ADMIN")[]) => {
  const next = vi.fn();
  RequireRole(...roles)({ AuthUser: authUser } as never, {} as never, next);
  return next.mock.calls[0]?.[0] as InstanceType<typeof HttpError> | undefined;
};

describe("RequireRole (pembatasan akses per peran)", () => {
  it("peran yang diizinkan diteruskan tanpa error", () => {
    expect(CallRequireRole(staff, "STAFF", "ADMIN")).toBeUndefined();
  });

  it("mahasiswa membuka endpoint khusus admin ditolak 403", () => {
    expect(CallRequireRole({ ...staff, Role: "STUDENT" }, "ADMIN")?.Status).toBe(403);
  });

  it("belum login ditolak 401", () => {
    expect(CallRequireRole(undefined, "ADMIN")?.Status).toBe(401);
  });
});

describe("GetAuthUser dan SignToken", () => {
  it("GetAuthUser melempar 401 bila request belum diautentikasi", () => {
    expect(() => GetAuthUser({} as never)).toThrowError(HttpError);
    expect(GetAuthUser({ AuthUser: staff } as never)).toEqual(staff);
  });

  it("token berisi Id user (sub), algoritma HS256, dan punya masa berlaku", () => {
    const token = SignToken(42);
    const payload = jwt.verify(token, Config.JwtSecret, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    expect(payload.sub).toBe("42");
    expect(jwt.decode(token, { complete: true })?.header.alg).toBe("HS256");
    expect(payload.exp).toBeGreaterThan(payload.iat ?? 0);
  });

  it("token yang ditandatangani secret lain tidak lolos verifikasi", () => {
    const forged = jwt.sign({ sub: "1" }, "secret-penyerang", { algorithm: "HS256" });
    expect(() => jwt.verify(forged, Config.JwtSecret, { algorithms: ["HS256"] })).toThrow();
  });
});
