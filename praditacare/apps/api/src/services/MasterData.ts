import { HttpError } from "../HttpError.js";
import { prisma } from "../Prisma.js";

/** Unit yang dirujuk (kategori, staf) harus ada; tanpa ini foreign key gagal dan pengguna mendapat 500 (issue #47). */
export async function EnsureUnitExists(unitId: number): Promise<void> {
  const unit = await prisma.unit.findUnique({ where: { Id: unitId }, select: { Id: true } });
  if (!unit) throw new HttpError(422, "Unit tidak ditemukan", { UnitId: ["Unit tidak ditemukan"] });
}
