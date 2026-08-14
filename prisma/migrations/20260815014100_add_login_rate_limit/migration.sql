-- CreateTable
CREATE TABLE "LoginRateLimit" (
    "id" TEXT NOT NULL,
    "anahtar" TEXT NOT NULL,
    "sayac" INTEGER NOT NULL DEFAULT 0,
    "pencereBaslangic" TIMESTAMP(3) NOT NULL,
    "kilitBitis" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoginRateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LoginRateLimit_anahtar_key" ON "LoginRateLimit"("anahtar");
