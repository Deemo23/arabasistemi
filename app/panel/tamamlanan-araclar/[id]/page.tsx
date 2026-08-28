import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import ServisKart from "./servis-kart";

const YONTEM: Record<string, { label: string }> = {
  NAKIT:       { label: "Nakit" },
  HAVALE:      { label: "Havale" },
  KREDI_KARTI: { label: "Kredi Kartı" },
  FATURA:      { label: "Fatura" },
  ACIK_HESAP:  { label: "Açık Hesap" },
};

export default async function TamamlananAracDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await verifyAdmin();

  const servis = await prisma.vehicle.findFirst({
    where: { id, businessId: session.businessId, status: "CLOSED" },
    include: {
      createdBy: { select: { name: true, role: true } },
      parts: {
        select: {
          id: true, name: true, number: true, brand: true,
          quantity: true, sellPrice: true, buyPrice: true,
          discount: true, stockItemId: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!servis) notFound();

  const gecmisServisler = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      plate: servis.plate,
      customerName: servis.customerName,
      status: "CLOSED",
      paidAt: { not: null },
      id: { not: id },
    },
    include: {
      createdBy: { select: { name: true, role: true } },
      parts: {
        select: {
          id: true, name: true, number: true, brand: true,
          quantity: true, sellPrice: true, buyPrice: true,
          discount: true, stockItemId: true,
        },
      },
    },
    orderBy: { paidAt: "desc" },
  });

  const yontem = servis.paymentMethod ? YONTEM[servis.paymentMethod as string] ?? null : null;

  type VehicleRow = NonNullable<typeof servis>;

  function servisVeri(v: VehicleRow) {
    const iscilikHam = Number(v.labor ?? 0);
    const iskonto = Number(v.discount ?? 0);
    const iscilikNet = Math.max(0, iscilikHam - iskonto);
    const parcaSatisi = v.parts.reduce((t, p) => {
      const brut = Number(p.sellPrice ?? 0) * p.quantity;
      const pIsk = Number(p.discount ?? 0);
      return t + Math.max(0, brut - pIsk);
    }, 0);
    return {
      id: v.id,
      kayitTarihi: v.createdAt.toISOString(),
      odemeTarihi: v.paidAt?.toISOString() ?? null,
      bitirildiTarihi: v.finishedAt?.toISOString() ?? null,
      note: v.note,
      mileage: v.mileage,
      iscilikNet,
      parcaSatisi,
      brutKar: iscilikNet + parcaSatisi,
      alınacak: Number(v.paidAmount ?? 0),
      odenen: Number(v.collectedAmount ?? 0),
      iskonto,
      paymentMethod: (v.paymentMethod as string) ?? null,
      paymentDetail: v.paymentDetail ?? null,
      ustAdi: v.createdBy.role === "ADMIN" ? "Yönetici" : `${v.createdBy.name} Usta`,
      parts: v.parts.map((p) => ({
        id: p.id, name: p.name, number: p.number, brand: p.brand,
        quantity: p.quantity,
        sellPrice: p.sellPrice != null ? Number(p.sellPrice) : null,
        buyPrice: p.buyPrice != null ? Number(p.buyPrice) : null,
        discount: p.discount != null ? Number(p.discount) : null,
        stockItemId: p.stockItemId,
      })),
    };
  }

  const mevcutServis = servisVeri(servis);
  const toplamZiyaret = gecmisServisler.length + 1;

  const B = "var(--ot-border-subtle)";
  const M = "var(--ot-text-muted)";
  const T = "var(--ot-text-primary)";

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      {/* ── Geri ── */}
      <Link
        href="/panel/tamamlanan-araclar"
        className="self-start text-xs font-bold transition hover:opacity-70"
        style={{ color: "var(--ot-brand)" }}
      >
        ← Tamamlanan Araçlar
      </Link>

      {/* ── Araç Kimlik Bandı ── */}
      <div
        className="overflow-hidden rounded-2xl"
        style={{ background: "var(--ot-surface-raised)", border: `1px solid ${B}`, boxShadow: "var(--ot-shadow-sm)" }}
      >
        {/* Üst şerit — yeşil tamamlandı çizgisi */}
        <div style={{ height: "3px", background: "var(--ot-success)" }} />

        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          {/* Sol: plaka + araç + müşteri */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="font-mono font-black tracking-tight leading-none"
                style={{ fontSize: "clamp(1.4rem, 4vw, 2rem)", color: T }}
              >
                {servis.plate}
              </h1>
              <span
                className="rounded-full px-2.5 py-1 text-xs font-semibold"
                style={{ background: "var(--ot-surface-overlay)", border: `1px solid ${B}`, color: M }}
              >
                {servis.brand} {servis.model}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              <p className="font-bold" style={{ fontSize: "var(--ot-text-body-size)", color: T }}>
                {servis.customerName}
              </p>
              {servis.customerPhone && (
                <p style={{ fontSize: "var(--ot-text-caption-size)", color: M, fontFamily: "monospace" }}>
                  {servis.customerPhone}
                </p>
              )}
            </div>
          </div>

          {/* Sağ: servis ziyaret sayısı */}
          <div
            className="flex flex-col items-center justify-center rounded-xl px-4 py-2"
            style={{ background: "var(--ot-surface-sunken)", border: `1px solid ${B}`, textAlign: "center" }}
          >
            <p
              style={{ fontSize: "clamp(1.2rem, 3vw, 1.6rem)", fontWeight: 900, fontVariantNumeric: "tabular-nums", color: T, lineHeight: 1 }}
            >
              {toplamZiyaret}
            </p>
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: M, marginTop: "2px" }}>
              {toplamZiyaret === 1 ? "servis" : "servis ziyareti"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Son Servis Ziyareti ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-2)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--ot-space-2)" }}>
          <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: "var(--ot-success)" }}>
            Son Ziyaret
          </p>
          <div style={{ flex: 1, height: "1px", background: B }} />
        </div>
        <ServisKart servis={mevcutServis} yontem={yontem} varsayilanAcik={true} />
      </div>

      {/* ── Geçmiş Servis Ziyaretleri ── */}
      {gecmisServisler.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-2)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--ot-space-2)" }}>
            <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>
              Geçmiş Ziyaretler
            </p>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-black"
              style={{ background: "var(--ot-surface-overlay)", color: M }}
            >
              {gecmisServisler.length}
            </span>
            <div style={{ flex: 1, height: "1px", background: B }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-3)" }}>
            {gecmisServisler.map((v) => {
              const veri = servisVeri(v);
              const vYontem = v.paymentMethod ? YONTEM[v.paymentMethod as string] ?? null : null;
              return (
                <ServisKart key={v.id} servis={veri} yontem={vYontem} varsayilanAcik={false} />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}