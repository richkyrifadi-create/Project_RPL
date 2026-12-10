import bcrypt from "bcryptjs";
import { Router } from "express";
import { AssignmentReleaseReason, CanResetPassword, CreateUserSchema, EscapeLike, FinalStatuses, IdParamSchema, ResetPasswordSchema, UpdateUserSchema, UserListQuerySchema } from "@praditacare/shared";
import type { z } from "zod";
import { HttpError, NotFound } from "../HttpError.js";
import { GetAuthUser } from "../middleware/Auth.js";
import { Handle } from "../middleware/Handle.js";
import { ValidateBody } from "../middleware/Validate.js";
import { prisma } from "../Prisma.js";
import { MapUser } from "../services/Mappers.js";
import { EnsureUnitExists } from "../services/MasterData.js";

export const UserRoutes = Router();

function NormalizeUser(body: z.infer<typeof UpdateUserSchema>) {
  const isStudent = body.Role === "STUDENT";
  return {
    Name: body.Name,
    Email: body.Email.toLowerCase(),
    Role: body.Role,
    StudentNumber: isStudent ? body.StudentNumber || null : null,
    StudyProgram: isStudent ? body.StudyProgram || null : null,
    UnitId: body.Role === "STAFF" ? body.UnitId ?? null : null,
    ...(body.IsActive === undefined ? {} : { IsActive: body.IsActive })
  };
}

UserRoutes.get(
  "/",
  Handle(async (req, res) => {
    const query = UserListQuerySchema.parse(req.query);
    const keyword = query.Keyword ? EscapeLike(query.Keyword) : "";
    const users = await prisma.user.findMany({
      where: {
        Role: query.Role,
        UnitId: query.UnitId,
        ...(keyword
          ? { OR: [{ Name: { contains: keyword } }, { Email: { contains: keyword } }, { StudentNumber: { contains: keyword } }] }
          : {})
      },
      include: { Unit: true },
      orderBy: [{ Role: "asc" }, { Name: "asc" }]
    });
    res.json(users.map(MapUser));
  })
);

UserRoutes.post(
  "/",
  ValidateBody(CreateUserSchema),
  Handle(async (req, res) => {
    const data = NormalizeUser(req.body);
    if (data.UnitId) await EnsureUnitExists(data.UnitId);
    const user = await prisma.user.create({
      data: { ...data, PasswordHash: await bcrypt.hash(req.body.Password, 10) },
      include: { Unit: true }
    });
    res.status(201).json(MapUser(user));
  })
);

UserRoutes.put(
  "/:Id",
  ValidateBody(UpdateUserSchema),
  Handle(async (req, res) => {
    const { Id } = IdParamSchema.parse(req.params);
    const admin = GetAuthUser(req);
    const before = await prisma.user.findUnique({ where: { Id } });
    if (!before) throw NotFound("User");
    const data = NormalizeUser(req.body);
    if (data.UnitId) await EnsureUnitExists(data.UnitId);
    if (Id === admin.Id && (data.IsActive === false || data.Role !== "ADMIN")) {
      throw new HttpError(409, "Anda tidak dapat menonaktifkan atau menurunkan peran akun sendiri");
    }
    const releaseReason = AssignmentReleaseReason(before, { Role: data.Role, UnitId: data.UnitId, IsActive: data.IsActive ?? before.IsActive });
    const user = await prisma.$transaction(async (tx) => {
      if (releaseReason) {
        // Tiket aktif kembali ke antrian unit (tab Belum Ditugaskan) dan dicatat sebagai catatan internal.
        const tickets = await tx.ticket.findMany({ where: { AssigneeId: Id, Status: { notIn: FinalStatuses } }, select: { Id: true } });
        if (tickets.length) {
          await tx.ticket.updateMany({ where: { Id: { in: tickets.map((t) => t.Id) } }, data: { AssigneeId: null } });
          await tx.ticketComment.createMany({
            data: tickets.map((t) => ({
              TicketId: t.Id,
              AuthorId: admin.Id,
              IsInternal: true,
              Body: `Petugas ${before.Name} dilepas otomatis: ${releaseReason}.`
            }))
          });
        }
      }
      return tx.user.update({ where: { Id }, data, include: { Unit: true } });
    });
    res.json(MapUser(user));
  })
);

UserRoutes.post(
  "/:Id/reset-password",
  ValidateBody(ResetPasswordSchema),
  Handle(async (req, res) => {
    const { Id } = IdParamSchema.parse(req.params);
    const allowed = CanResetPassword(Id, GetAuthUser(req).Id);
    if (!allowed.Allowed) throw new HttpError(409, allowed.Reason);
    if (!(await prisma.user.findUnique({ where: { Id } }))) throw NotFound("User");
    await prisma.user.update({ where: { Id }, data: { PasswordHash: await bcrypt.hash(req.body.NewPassword, 10), PasswordChangedAt: new Date() } });
    res.json({ Message: "Password berhasil direset" });
  })
);
