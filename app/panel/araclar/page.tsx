import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import AraclarSekmeler from "./araclar-sekmeler";

export default async function TumAraclarPage({
  searchParams,
}: {
  searchParams: Promise<{ sekme?: string; q?: string }>;
}) {
  const session = await verifyAdmin();
  const { sekme = "beklemede", q = "" } = await searchParams;

  const beklemede = await prisma.vehicle.findMany({
    where: { businessId: session.businessId, finishedAt: null },
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { name: true, role: true } } },
  });

  const fiyatlandirma = await prisma.vehicle.findMany({
    where: { businessId: session.businessId, finishedAt: { not: null }, pricedAt: null },
    orderBy: { finishedAt: "desc" },
    include: { createdBy: { select: { name: true, role: true } } },
  });

  const odeme = await prisma.vehicle.findMany({
    where: { businessId: session.businessId, pricedAt: { not: null }, paidAt: null },
    orderBy: { pricedAt: "desc" },
    include: { createdBy: { select: { name: true, role: true } } },
  });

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
      ustAdi: v.createdBy.role === "ADMIN" ? "Yönetici" : `${v.createdBy.name} Usta`,
    };
  }

  const B = "var(--ot-border-subtle)";
  const M = "var(--ot-text-muted)";
  const T = "var(--ot-text-primary)";

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "var(--ot-space-3)" }}>
        <div>
          <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>
            Araçlar
          </p>
          <h1 style={{ fontSize: "var(--ot-text-heading-size)", fontWeight: 900, color: T }}>
            Tüm Araçlar
          </h1>
        </div>
        <Link
          href="/panel/araclar/yeni"
          style={{
            borderRadius: "var(--ot-radius-sm)",
            background: "var(--ot-brand)",
            color: "#0d0d0d",
            padding: "var(--ot-space-2) var(--ot-space-3)",
            fontSize: "var(--ot-text-caption-size)",
            fontWeight: 900,
            border: `1px solid ${B}`,
          }}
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