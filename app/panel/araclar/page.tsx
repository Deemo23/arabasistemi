import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import AraclarSekmeler from "./araclar-sekmeler";

export default async function TumAraclarPage({
  searchParams,
}: {
  searchParams: Promise<{ sekme?: string; q?: string }>;
}) {
  const session = await verifyAdmin();
  const { sekme = "beklemede", q = "" } = await searchParams;

  // ── 1. Beklemede: usta daha bitmedi ──────────────────────────────
  const beklemede = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      finishedAt: null,
    },
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { name: true, role: true } } },
  });

  // ── 2. Fiyatlandırma: usta bitti, fiyat girilmedi ─────────────────
  const fiyatlandirma = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      finishedAt: { not: null },
      pricedAt: null,
    },
    orderBy: { finishedAt: "desc" },
    include: { createdBy: { select: { name: true, role: true } } },
  });

  // ── 3. Ödeme: fiyatlandırıldı, ödeme yapılmadı ───────────────────
  const odeme = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      pricedAt: { not: null },
      paidAt: null,
    },
    orderBy: { pricedAt: "desc" },
    include: { createdBy: { select: { name: true, role: true } } },
  });

  // Serileştir (Decimal → number, Date → string)
  function serVehicle(v: (typeof beklemede)[number]) {
    return {
      id: v.id,
      plate: v.plate,
      brand: v.brand,
      model: v.model,
      customerName: v.customerName,
      note: v.note ?? null,
      status: v.status,
      createdAt: v.createdAt.toISOString(),
      finishedAt: v.finishedAt?.toISOString() ?? null,
      pricedAt: (v as { pricedAt?: Date | null }).pricedAt?.toISOString?.() ?? null,
      price: v.price != null ? Number(v.price) : null,
      labor: v.labor != null ? Number(v.labor) : null,
      paidAmount: v.paidAmount != null ? Number(v.paidAmount) : null,
      discount: v.discount != null ? Number(v.discount) : null,
      collectedAmount: v.collectedAmount != null ? Number(v.collectedAmount) : null,
      paymentMethod: (v as { paymentMethod?: string | null }).paymentMethod ?? null,
      ustAdi:
        v.createdBy.role === "ADMIN" ? "Yönetici" : `${v.createdBy.name} Usta`,
    };
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[var(--theme-muted)]">Araçlar</p>
          <h1 className="text-xl font-black text-zinc-900">Tüm Araçlar</h1>
        </div>
        <Link
          href="/panel/araclar/yeni"
          className="rounded-xl bg-[var(--theme-accent-soft)] px-3 py-2 text-xs font-black"
        >
          + Araç Ekle
        </Link>
      </div>

      <AraclarSekmeler
        aktifSekme={sekme as "beklemede" | "fiyatlandirma" | "odeme"}
        aramaBaslangic={q}
        beklemede={beklemede.map(serVehicle)}
        fiyatlandirma={fiyatlandirma.map(serVehicle)}
        odeme={odeme.map(serVehicle)}
      />
    </div>
  );
}
