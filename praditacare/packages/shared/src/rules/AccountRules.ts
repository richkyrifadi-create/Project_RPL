// Aturan tindakan admin terhadap akun di menu User.
import { Allow, Deny, type RuleResult } from "./RuleResult.js";

/**
 * Admin tidak mereset password akunnya sendiri dari menu User (issue #51): reset tidak meminta password lama dan
 * langsung mengakhiri sesi admin itu sendiri. Password sendiri diganti lewat menu Akun Saya.
 */
export function CanResetPassword(targetUserId: number, adminId: number): RuleResult {
  if (targetUserId === adminId) return Deny("Gunakan menu Akun Saya untuk mengganti password akun sendiri");
  return Allow();
}
