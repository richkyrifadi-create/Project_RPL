import { describe, expect, it } from "vitest";
import { IsSessionRejected } from "./SessionRules.js";

describe("IsSessionRejected (issue #46: jangan logout saat server sementara mati)", () => {
  it("401 berarti sesi tidak berlaku: token dihapus", () => {
    expect(IsSessionRejected(401)).toBe(true);
  });

  it.each([0, 500, 502, 503, 504, 429, 403])("status %i adalah gangguan/penolakan lain: token tetap disimpan", (status) => {
    expect(IsSessionRejected(status)).toBe(false);
  });
});
