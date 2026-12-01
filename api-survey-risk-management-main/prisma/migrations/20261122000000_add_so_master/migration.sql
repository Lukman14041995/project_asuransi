-- Master Sales Officer / cabang (trial role & SO scope).
-- Semua perubahan bersifat additive; data lama tetap NULL pada kolom soId.

-- CreateTable
CREATE TABLE "So" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "region" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "So_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "So_code_key" ON "So"("code");

-- AlterTable
ALTER TABLE "User" ADD COLUMN "soId" TEXT;

-- AlterTable
ALTER TABLE "Survey" ADD COLUMN "soId" TEXT;

-- CreateIndex
CREATE INDEX "Survey_soId_idx" ON "Survey"("soId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_soId_fkey" FOREIGN KEY ("soId") REFERENCES "So"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Survey" ADD CONSTRAINT "Survey_soId_fkey" FOREIGN KEY ("soId") REFERENCES "So"("id") ON DELETE SET NULL ON UPDATE CASCADE;
