import { describe, expect, it } from "vitest";
import { MyTicketsEmptyState } from "./EmptyStateText.js";

describe("MyTicketsEmptyState (issue #32)", () => {
  it("tanpa filter: mahasiswa memang belum punya tiket, tampilkan ajakan membuat tiket", () => {
    expect(MyTicketsEmptyState({ Status: "" })).toMatchObject({ Title: "Belum ada tiket", IsFiltered: false });
    expect(MyTicketsEmptyState({})).toMatchObject({ IsFiltered: false });
  });
  it("filter status kosong: sebutkan statusnya dan jangan bilang 'Belum ada tiket'", () => {
    const text = MyTicketsEmptyState({ Status: "REJECTED" });
    expect(text.Title).toBe("Tidak ada tiket berstatus Ditolak");
    expect(text.IsFiltered).toBe(true);
  });
});
