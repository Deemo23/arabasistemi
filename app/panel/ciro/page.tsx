import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import CiroDashboard from "./ciro-dashboard";

export default async function CiroPage() {
  const session = await verifyAdmin();

  const [parcalar, araclar, tedarikciler] = await Promise.all([
    prisma.part.findMany({
      where: {
        vehicle: { businessId: session.businessId },
        sellPrice: { not: null },
      },
      select: {
        id: true,
        name: true,
        quantity: true,
        buyPrice: true,
        sellPrice: true,
        createdAt: true,
        stockItemId: true,
        vehicle: {
          select: {
            id: true,
            plate: true,
            customerName: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),

    prisma.vehicle.findMany({
      where: {
        businessId: session.businessId,
        OR: [{ price: { not: null } }, { labor: { not: null } }],
      },
      select: {
        id: true,
        plate: true,
        customerName: true,
        brand: true,
        model: true,
        price: true,
        labor: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        createdBy: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),

    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Fiyatlar adetle çarpılarak satır toplamı olarak gönderilir
  const parcalarSer = parcalar.map((p) => ({
    id: p.id,
    name: p.quantity > 1 ? `${p.name} (${p.quantity} adet)` : p.name,
    buyPrice: Number(p.buyPrice ?? 0) * p.quantity,
    sellPrice: Number(p.sellPrice ?? 0) * p.quantity,
    createdAt: p.createdAt.toISOString(),
    stockItemId: p.stockItemId,
    vehicleId: p.vehicle.id,
    vehiclePlate: p.vehicle.plate,
    vehicleCustomer: p.vehicle.customerName,
    vehicleStatus: p.vehicle.status,
  }));

  const araclarSer = araclar.map((v) => ({
    id: v.id,
    plate: v.plate,
    customerName: v.customerName,
    brand: v.brand,
    model: v.model,
    price: Number(v.price ?? 0),
    labor: Number(v.labor ?? 0),
    status: v.status,
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
    ustAdi: v.createdBy.name,
  }));

  return (
    <CiroDashboard
      parcalar={parcalarSer}
      araclar={araclarSer}
      tedarikciler={tedarikciler}
    />
  );
}