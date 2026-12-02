interface DuplicateError {
  Message: string;
  Errors?: Record<string, string[]>;
}

/** Pesan ramah pengguna untuk pelanggaran unique (Prisma P2002), per nama index atau nama kolom. */
const Known: Record<string, { Field: string; Message: string }> = {
  Unit_Code_key: { Field: "Code", Message: "Kode unit sudah digunakan" },
  User_Email_key: { Field: "Email", Message: "Email sudah terdaftar" },
  User_StudentNumber_key: { Field: "StudentNumber", Message: "NIM sudah terdaftar" },
  TicketFeedback_TicketId_key: { Field: "Rating", Message: "Feedback untuk tiket ini sudah diberikan" },
  Ticket_TicketNumber_key: { Field: "_", Message: "Nomor tiket bentrok, silakan kirim ulang" }
};

/**
 * Prisma mengisi meta.target dengan nama index (MySQL/MariaDB, mis. "User_Email_key") atau daftar kolom.
 * Nama index internal tidak boleh tampil ke pengguna.
 */
export function DuplicateMessage(target: unknown): DuplicateError {
  const names = (Array.isArray(target) ? target : [target]).filter((t): t is string => typeof t === "string");
  for (const name of names) {
    const known = Known[name] ?? Object.values(Known).find((k) => k.Field === name);
    if (known) return { Message: known.Message, Errors: known.Field === "_" ? undefined : { [known.Field]: [known.Message] } };
  }
  return { Message: "Data yang sama sudah ada" };
}
