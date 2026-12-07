-- AlterTable: waktu password terakhir diganti/direset; token yang terbit sebelumnya ditolak (issue #30).
ALTER TABLE `User` ADD COLUMN `PasswordChangedAt` DATETIME(3) NULL;
