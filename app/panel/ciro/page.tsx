import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import CiroDashboard from "./ciro-dashboard";

export default async function CiroPage() {
  const session = await verifyAdmin();

  // Fatura giderleri — ham tarih+tutar listesi olarak geçirilir; dönem filtresi client'ta uygulanır
  const faturaHam = await prisma.invoice.findMany({
    where: { businessId: session.businessId },
    select: { date: true, items: { select: { amount: true } } },
  });
  const faturaGiderListesi = faturaHam.map((f) => ({
    date: f.date.toISOString(),
    tutar: f.items.reduce((s, i) => s + Number(i.amount), 0),
  }));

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
    // Stok parça KÂRI = (satış - alış) × adet - iskonto
    stokParcaKari: v.parts.reduce((t, p) => {
      if (!p.stockItemId) return t;
      const kar = (Number(p.sellPrice ?? 0) - Number(p.buyPrice ?? 0)) * p.quantity;
      return t + Math.max(0, kar - Number(p.discount ?? 0));
    }, 0),
    // Stok dışı parça KÂRI = (satış - alış) × adet - iskonto
    stokDisiParcaKari: v.parts.reduce((t, p) => {
      if (p.stockItemId) return t;
      const kar = (Number(p.sellPrice ?? 0) - Number(p.buyPrice ?? 0)) * p.quantity;
      return t + Math.max(0, kar - Number(p.discount ?? 0));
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

  return <CiroDashboard araclar={araclarSer} faturaGiderListesi={faturaGiderListesi} kasaSatislari={kasaSatislari} />;
}