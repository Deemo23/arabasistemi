-- CreateTable
CREATE TABLE "PartUpload" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "uploadedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartUpload_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartUpload_fileName_key" ON "PartUpload"("fileName");

-- CreateIndex
CREATE INDEX "PartUpload_businessId_idx" ON "PartUpload"("businessId");

-- CreateIndex
CREATE INDEX "PartUpload_fileName_businessId_idx" ON "PartUpload"("fileName", "businessId");

-- AddForeignKey
ALTER TABLE "PartUpload" ADD CONSTRAINT "PartUpload_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
