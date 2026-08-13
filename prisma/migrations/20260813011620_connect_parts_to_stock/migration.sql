-- AlterTable
ALTER TABLE "Part" ADD COLUMN     "buyPrice" DECIMAL(65,30),
ADD COLUMN     "sellPrice" DECIMAL(65,30),
ADD COLUMN     "stockItemId" TEXT;

-- CreateIndex
CREATE INDEX "Part_stockItemId_idx" ON "Part"("stockItemId");

-- AddForeignKey
ALTER TABLE "Part" ADD CONSTRAINT "Part_stockItemId_fkey" FOREIGN KEY ("stockItemId") REFERENCES "StockItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
