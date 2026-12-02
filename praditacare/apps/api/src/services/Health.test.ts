import { describe, expect, it } from "vitest";
import { CheckHealth } from "./Health.js";

describe("CheckHealth (/api/health ikut memeriksa database)", () => {
  it("database menjawab: 200 OK", async () => {
    expect(await CheckHealth(async () => 1)).toEqual({ HttpStatus: 200, Body: { Status: "OK", Database: "UP" } });
  });

  it("database mati (query gagal): 503 ERROR", async () => {
    const result = await CheckHealth(() => Promise.reject(new Error("Can't reach database server")));
    expect(result).toEqual({ HttpStatus: 503, Body: { Status: "ERROR", Database: "DOWN" } });
  });

  it("database menggantung lebih lama dari batas waktu: 503", async () => {
    const result = await CheckHealth(() => new Promise(() => undefined), 20);
    expect(result.HttpStatus).toBe(503);
  });
});
