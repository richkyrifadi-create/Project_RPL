-- Index untuk urutan default daftar tiket, filter tanggal antrian, dan rentang dashboard (issue #54).
-- Hanya menambah index: tidak mengubah atau menghapus data.
CREATE INDEX `Ticket_CreatedAt_idx` ON `Ticket`(`CreatedAt`);
