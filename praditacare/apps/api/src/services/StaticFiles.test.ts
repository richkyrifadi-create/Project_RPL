import { describe, expect, it } from "vitest";
import { CacheControlFor, IsStaticFileRequest } from "./StaticFiles.js";

describe("IsStaticFileRequest (fallback SPA tidak menjawab file yang hilang dengan index.html)", () => {
  it("chunk JS/CSS lama di /assets/ dianggap file", () => {
    expect(IsStaticFileRequest("/assets/index-LAMA123.js")).toBe(true);
    expect(IsStaticFileRequest("/assets/index-LAMA123.css")).toBe(true);
  });

  it("favicon dan file ber-ekstensi lain dianggap file", () => {
    expect(IsStaticFileRequest("/favicon.ico")).toBe(true);
    expect(IsStaticFileRequest("/robots.txt")).toBe(true);
  });

  it("route halaman React tetap mendapat index.html", () => {
    for (const route of ["/", "/login", "/tiket/12", "/admin/kategori", "/tiket-saya"]) expect(IsStaticFileRequest(route)).toBe(false);
  });
});

describe("CacheControlFor", () => {
  it("aset ber-hash di-cache lama dan immutable", () => {
    expect(CacheControlFor("assets/index-DT4V5SOm.js")).toBe("public, max-age=31536000, immutable");
  });

  it("index.html dan file lain selalu dicek ulang", () => {
    expect(CacheControlFor("index.html")).toBe("no-cache");
    expect(CacheControlFor("favicon.svg")).toBe("no-cache");
  });
});
