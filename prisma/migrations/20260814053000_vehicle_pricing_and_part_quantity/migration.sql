-- AlterTable
ALTER TABLE "Part" ADD COLUMN "quantity" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN "collectedAmount" DECIMAL(65,30),
ADD COLUMN "discount" DECIMAL(65,30),
ADD COLUMN "finishedAt" TIMESTAMP(3),
ADD COLUMN "paidAmount" DECIMAL(65,30),
ADD COLUMN "paidAt" TIMESTAMP(3),
ADD COLUMN "pricedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "StockItem_name_idx" ON "StockItem"("name");

-- CreateIndex
CREATE INDEX "StockItem_partNo_idx" ON "StockItem"("partNo");

-- CreateIndex
CREATE UNIQUE INDEX "StockItem_businessId_name_partNo_supplierId_key" ON "StockItem"("businessId", "name", "partNo", "supplierId");
