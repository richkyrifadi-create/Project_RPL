import { describe, expect, it } from "vitest";
import { EscapeLike } from "./EscapeLike.js";

describe("EscapeLike (kata kunci pencarian)", () => {
  it("% dan _ di-escape sehingga tidak menjadi wildcard", () => {
    expect(EscapeLike("%")).toBe("\\%");
    expect(EscapeLike("Proyektor_rusak")).toBe("Proyektor\\_rusak");
    expect(EscapeLike("diskon 50%")).toBe("diskon 50\\%");
  });

  it("backslash ikut di-escape", () => {
    expect(EscapeLike("C:\\data")).toBe("C:\\\\data");
  });

  it("kata kunci biasa tidak berubah", () => {
    expect(EscapeLike("PC-2026-000014")).toBe("PC-2026-000014");
    expect(EscapeLike("wifi lantai 3")).toBe("wifi lantai 3");
  });
});
