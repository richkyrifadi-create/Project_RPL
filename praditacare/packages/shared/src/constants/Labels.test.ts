import { describe, expect, it } from "vitest";
import { SlaStatusValues } from "../enums/SlaStatus.js";
import { TicketPriorityValues } from "../enums/TicketPriority.js";
import { TicketStatusValues } from "../enums/TicketStatus.js";
import { UserRoleValues } from "../enums/UserRole.js";
import { AppTimeZone, SlaStatusLabels, TicketPriorityLabels, TicketStatusLabels, UserRoleLabels } from "./Labels.js";

// Setiap nilai enum harus punya label Bahasa Indonesia; kalau ada status baru tanpa label, UI akan menampilkan kode mentah.
const cases = [
  ["status tiket", TicketStatusValues, TicketStatusLabels],
  ["prioritas", TicketPriorityValues, TicketPriorityLabels],
  ["status SLA", SlaStatusValues, SlaStatusLabels],
  ["peran user", UserRoleValues, UserRoleLabels]
] as const;

describe("Label tampilan (Bahasa Indonesia)", () => {
  it.each(cases)("semua nilai %s punya label yang tidak kosong dan tidak sama dengan kodenya", (_name, values, labels) => {
    expect(Object.keys(labels).sort()).toEqual([...values].sort());
    for (const value of values) {
      const label = (labels as Record<string, string>)[value];
      expect(label.trim().length).toBeGreaterThan(0);
      expect(label).not.toBe(value);
    }
  });

  it("label status tiket tidak ada yang kembar", () => {
    const labels = Object.values(TicketStatusLabels);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("zona waktu aplikasi adalah WIB (Asia/Jakarta)", () => {
    expect(AppTimeZone).toBe("Asia/Jakarta");
  });
});
