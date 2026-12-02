import type { AddressInfo } from "node:net";
import express from "express";
import multer from "multer";
import { describe, expect, it } from "vitest";
import { MultipartOptions } from "./MultipartOptions.js";

async function UploadAndReadName(fileName: string): Promise<string> {
  const app = express();
  app.post("/", multer({ storage: multer.memoryStorage(), ...MultipartOptions }).array("Files"), (req, res) => {
    res.json((req.files as Express.Multer.File[]).map((f) => f.originalname));
  });
  const server = app.listen(0);
  try {
    const form = new FormData();
    form.append("Files", new Blob([Buffer.from("isi")], { type: "image/png" }), fileName);
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`, { method: "POST", body: form });
    return ((await response.json()) as string[])[0];
  } finally {
    server.close();
  }
}

describe("MultipartOptions (nama file lampiran UTF-8)", () => {
  it("nama dengan tanda pisah dan huruf beraksen tidak rusak", async () => {
    expect(await UploadAndReadName("Foto kerusakan – ruang 301 (é).png")).toBe("Foto kerusakan – ruang 301 (é).png");
  });

  it("nama non-Latin tetap utuh", async () => {
    expect(await UploadAndReadName("ルーム写真.png")).toBe("ルーム写真.png");
  });

  it("nama ASCII biasa tidak berubah", async () => {
    expect(await UploadAndReadName("bukti-bayar.pdf")).toBe("bukti-bayar.pdf");
  });
});
