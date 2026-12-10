import { describe, expect, it, vi } from "vitest";

// Config membaca JWT_SECRET saat di-import; isi nilai uji sebelum modul dimuat.
vi.hoisted(() => {
  process.env.JWT_SECRET ??= "unit-test-secret-yang-cukup-panjang-untuk-pengujian-0123456789";
});

const { ErrorHandler, NotFoundHandler } = await import("./ErrorHandler.js");
const { HttpError } = await import("../HttpError.js");
const { LoginSchema } = await import("@praditacare/shared");
const { Log } = await import("../security/SafeLog.js");

function FakeResponse() {
  const res = {
    StatusCode: 0,
    Body: undefined as unknown,
    Headers: {} as Record<string, string>,
    status(code: number) {
      res.StatusCode = code;
      return res;
    },
    json(body: unknown) {
      res.Body = body;
      return res;
    },
    setHeader(name: string, value: string) {
      res.Headers[name] = value;
    }
  };
  return res;
}

const FakeRequest = { RequestId: "req-1", method: "POST", originalUrl: "/api/tickets?Keyword=rahasia", files: undefined };
const Run = (err: unknown) => {
  const res = FakeResponse();
  ErrorHandler(err, FakeRequest as never, res as never, () => undefined);
  return res;
};

describe("ErrorHandler (format error API yang konsisten)", () => {
  it("error validasi Zod menjadi 422 dengan pesan per field", () => {
    const zodError = LoginSchema.safeParse({ Email: "", Password: "" }).error;
    const res = Run(zodError);
    expect(res.StatusCode).toBe(422);
    const body = res.Body as { Message: string; Errors: Record<string, string[]> };
    expect(body.Message).toBe("Data yang dikirim tidak valid");
    expect(Object.keys(body.Errors).sort()).toEqual(["Email", "Password"]);
    expect(body.Errors.Email?.[0]).toBe("Email wajib diisi");
    expect(body.Errors.Password).toEqual(["Password wajib diisi"]);
  });

  it("HttpError diteruskan dengan status dan pesannya", () => {
    const res = Run(new HttpError(403, "Anda tidak memiliki akses untuk aksi ini"));
    expect(res.StatusCode).toBe(403);
    expect(res.Body).toEqual({ Message: "Anda tidak memiliki akses untuk aksi ini", Errors: undefined });
  });

  it("HttpError dengan RetryAfterSeconds (rate limit login) mengisi header Retry-After", () => {
    const err = Object.assign(new HttpError(429, "Terlalu banyak percobaan"), { RetryAfterSeconds: 60 });
    const res = Run(err);
    expect(res.StatusCode).toBe(429);
    expect(res.Headers["Retry-After"]).toBe("60");
  });

  it("JSON rusak dari body parser menjadi 400 'Format JSON tidak valid'", () => {
    const err = Object.assign(new SyntaxError("Unexpected token"), { body: "{oops" });
    const res = Run(err);
    expect([res.StatusCode, res.Body]).toEqual([400, { Message: "Format JSON tidak valid" }]);
  });

  it("body terlalu besar menjadi 413", () => {
    expect(Run(Object.assign(new Error("too large"), { type: "entity.too.large" })).StatusCode).toBe(413);
  });

  it("database tidak terjangkau (Prisma P1001) menjadi 503, bukan 500", () => {
    const spy = vi.spyOn(Log, "Error").mockImplementation(() => undefined);
    const res = Run(Object.assign(new Error("Can't reach database server"), { errorCode: "P1001" }));
    expect(res.StatusCode).toBe(503);
    expect(res.Body).toMatchObject({ RequestId: "req-1" });
    spy.mockRestore();
  });

  it("relasi tidak ditemukan (Prisma P2003) menjadi 422, bukan 500 (issue #47)", async () => {
    const { Prisma } = await import("@prisma/client");
    const res = Run(new Prisma.PrismaClientKnownRequestError("Foreign key constraint violated", { code: "P2003", clientVersion: "6.19.3" }));
    expect(res.StatusCode).toBe(422);
    expect(res.Body).toEqual({ Message: "Data terkait (unit, kategori, atau user) tidak ditemukan" });
  });

  it("error tak dikenal menjadi 500 tanpa membocorkan pesan internal, path dicatat tanpa query string", () => {
    const spy = vi.spyOn(Log, "Error").mockImplementation(() => undefined);
    const res = Run(new Error("detail internal: tabel Ticket hilang"));
    expect(res.StatusCode).toBe(500);
    expect(res.Body).toEqual({ Message: "Terjadi kesalahan pada server", RequestId: "req-1" });
    expect(spy.mock.calls[0]?.[1]).toMatchObject({ path: "/api/tickets" });
    spy.mockRestore();
  });

  it("endpoint yang tidak ada dijawab 404 berbahasa Indonesia", () => {
    const res = FakeResponse();
    NotFoundHandler({} as never, res as never);
    expect([res.StatusCode, res.Body]).toEqual([404, { Message: "Endpoint tidak ditemukan" }]);
  });
});
