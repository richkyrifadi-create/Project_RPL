// Aturan penanganan tiket oleh staf/admin di luar perubahan status: pindah kategori, catatan perubahan, penugasan.
import { Allow, Deny, type RuleResult } from "./RuleResult.js";

export interface CategoryMoveTarget {
  Id: number;
  IsActive: boolean;
  UnitIsActive: boolean;
}

/** Tujuan pindah kategori harus aktif dan unitnya aktif (sama dengan aturan membuat tiket, issue #28). */
export function CheckCategoryMove(target: CategoryMoveTarget | null, currentCategoryId: number): RuleResult {
  if (!target || !target.IsActive || !target.UnitIsActive) return Deny("Kategori tidak tersedia");
  if (target.Id === currentCategoryId) return Deny("Tiket sudah berada di kategori tersebut");
  return Allow();
}
