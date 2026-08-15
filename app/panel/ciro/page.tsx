import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import CiroDashboard from "./ciro-dashboard";

export default async function CiroPage() {
  const session = await verifyAdmin();

  // Toplam fatura gideri
  const faturalar = await prisma.invoice.findMany({
    where: { businessId: session.businessId },
    select: { items: { select: { amount: true } } },
  });
  const toplamGider = faturalar.reduce(
    (t, f) => t + f.items.reduce((s, i) => s + Number(i.amount), 0),
    0
  );

  // Sadece ödemesi tamamlanmış araçları çek
  const araclar = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      status: "CLOSED",
      paidAt: { not: null },
    },
    select: {
      id: true,
      plate: true,
      customerName: true,
      brand: true,
      model: true,
      labor: true,
      collectedAmount: true,
      discount: true,
      paidAt: true,
      parts: {
        select: { sellPrice: true, quantity: true },
      },
      createdBy: { select: { name: true } },
    },
    orderBy: { paidAt: "desc" },
  });

  const araclarSer = araclar.map((v) => ({
    id: v.id,
    plate: v.plate,
    customerName: v.customerName,
    brand: v.brand,
    model: v.model,
    labor: Number(v.labor ?? 0),
    collectedAmount: Number(v.collectedAmount ?? 0),
    discount: Number(v.discount ?? 0),
    parcaSatisi: v.parts.reduce((t, p) => t + Number(p.sellPrice ?? 0) * p.quantity, 0),
    paidAt: v.paidAt?.toISOString() ?? null,
    ustAdi: v.createdBy.name,
  }));

  return <CiroDashboard araclar={araclarSer} toplamGider={toplamGider} />;
}