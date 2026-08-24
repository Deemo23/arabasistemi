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
      paymentMethod: true,
      parts: {
        select: { sellPrice: true, buyPrice: true, quantity: true, discount: true, stockItemId: true },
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
    // Parça kârı: (satış - alış) * adet - iskonto
    // Stoktan gelen parçaların satış tahsilatı
    stokParcaSatisi: v.parts.reduce((t, p) => {
      if (!p.stockItemId) return t;
      const satis = Number(p.sellPrice ?? 0);
      const adet = p.quantity;
      const piskonto = Number(p.discount ?? 0);
      return t + Math.max(0, satis * adet - piskonto);
    }, 0),
    // Stok dışı parça satış tahsilatı
    stokDisiParcaSatisi: v.parts.reduce((t, p) => {
      if (p.stockItemId) return t;
      const satis = Number(p.sellPrice ?? 0);
      const adet = p.quantity;
      const piskonto = Number(p.discount ?? 0);
      return t + Math.max(0, satis * adet - piskonto);
    }, 0),
    // Stok dışı parça gideri: sadece stoktan çekilmeden elle eklenen parçaların alış bedeli
    stokDisiGider: v.parts.reduce((t, p) => {
      if (p.stockItemId) return t;
      const alis = Number(p.buyPrice ?? 0);
      const adet = p.quantity;
      return t + alis * adet;
    }, 0),
    paidAt: v.paidAt?.toISOString() ?? null,
    paymentMethod: v.paymentMethod ?? null,
    ustAdi: v.createdBy.name,
  }));

  const kasaSatislariRaw = await prisma.cashSale.findMany({
    where: { businessId: session.businessId },
    select: { amount: true, paymentMethod: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  const kasaSatislari = kasaSatislariRaw.map((k) => ({
    amount: Number(k.amount),
    paymentMethod: k.paymentMethod,
    createdAt: k.createdAt.toISOString(),
  }));

  return <CiroDashboard araclar={araclarSer} toplamGider={toplamGider} kasaSatislari={kasaSatislari} />;
}