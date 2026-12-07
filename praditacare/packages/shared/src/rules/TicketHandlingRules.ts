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

export interface StaffAccountState {
  Role: string;
  UnitId: number | null;
  IsActive: boolean;
}

/**
 * Alasan tiket aktif seorang staf harus dilepas setelah admin mengubah akunnya, atau null bila tidak perlu (issue #29).
 * Staf nonaktif, pindah unit, atau bukan staf lagi tidak boleh tetap menjadi petugas (dan tetap punya akses ke tiket unit lama).
 */
export function AssignmentReleaseReason(before: StaffAccountState, after: StaffAccountState): string | null {
  if (before.Role !== "STAFF") return null;
  if (!after.IsActive) return "akun staf dinonaktifkan";
  if (after.Role !== "STAFF") return "peran akun bukan staf lagi";
  if (after.UnitId !== before.UnitId) return "staf dipindahkan ke unit lain";
  return null;
}
