import { config } from "dotenv";
config({ path: ".env" });
import { prisma } from "../lib/prisma";

async function main() {
  const b = await prisma.business.findFirst();
  if (!b) { console.log("İşletme bulunamadı"); return; }
  const id = b.id;

  const silLog = await prisma.activityLog.deleteMany({
    where: { businessId: id, entity: { in: ["Vehicle","Part","StockItem","StockPurchase","Supplier"] } }
  });
  console.log("Silinen log:", silLog.count);

  const silArac = await prisma.vehicle.deleteMany({ where: { businessId: id } });
  console.log("Silinen araç:", silArac.count);

  const silAlim = await prisma.stockPurchase.deleteMany({ where: { businessId: id } });
  console.log("Silinen stok alımı:", silAlim.count);

  const silStok = await prisma.stockItem.deleteMany({ where: { businessId: id } });
  console.log("Silinen stok:", silStok.count);

  const silTed = await prisma.supplier.deleteMany({ where: { businessId: id } });
  console.log("Silinen tedarikçi:", silTed.count);

  const silFatura = await prisma.invoice.deleteMany({ where: { businessId: id } });
  console.log("Silinen fatura:", silFatura.count);

  await prisma.$disconnect();
  console.log("Temizleme tamamlandı.");
}

main().catch(e => { console.error(e); process.exit(1); });