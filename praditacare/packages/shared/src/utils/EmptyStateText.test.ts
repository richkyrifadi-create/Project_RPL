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

  it("fitur #37: pencarian tanpa hasil menyebut kata kuncinya", () => {
    const text = MyTicketsEmptyState({ Status: "OPEN", Keyword: "  proyektor " });
    expect(text.Title).toBe('Tidak ada tiket yang cocok dengan "proyektor"');
    expect(text.IsFiltered).toBe(true);
    expect(MyTicketsEmptyState({ Keyword: "   " }).IsFiltered).toBe(false);
  });
});
