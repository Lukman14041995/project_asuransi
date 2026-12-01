-- Tahap 1: role Marketing/UR, penugasan SO untuk UR, dan penanda Submit.
-- Semua perubahan ADDITIVE: tidak mengubah tabel/rumus/status yang sudah ada.
-- Data lama tetap aman: Survey.submitted default TRUE supaya perilaku lama
-- (survey yang sudah masuk) tetap dianggap sudah disubmit.

-- 1) Role baru. SURVEYOR & ADMIN sengaja dipertahankan apa adanya.
ALTER TYPE "Role" ADD VALUE 'MARKETING';
ALTER TYPE "Role" ADD VALUE 'UR';

-- 2) Penanda Submit pada Survey.
ALTER TABLE "Survey" ADD COLUMN "submitted" BOOLEAN NOT NULL DEFAULT true;

-- 3) Penugasan SO untuk UR (bisa beberapa SO untuk write scope).
-- UR tetap membaca semua SO; tabel ini hanya membatasi aksi review/tindak lanjut.
CREATE TABLE "UrSo" (
    "userId" TEXT NOT NULL,
    "soId"   TEXT NOT NULL,

    CONSTRAINT "UrSo_pkey" PRIMARY KEY ("userId", "soId")
);

CREATE INDEX "UrSo_soId_idx" ON "UrSo"("soId");

ALTER TABLE "UrSo" ADD CONSTRAINT "UrSo_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UrSo" ADD CONSTRAINT "UrSo_soId_fkey"
    FOREIGN KEY ("soId") REFERENCES "So"("id") ON DELETE CASCADE ON UPDATE CASCADE;
