import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import ServisKart from "./servis-kart";

const YONTEM: Record<string, { label: string; icon: string }> = {
  NAKIT:       { label: "Nakit",       icon: "💵" },
  HAVALE:      { label: "Havale",      icon: "🏦" },
  KREDI_KARTI: { label: "Kredi Kartı", icon: "💳" },
  FATURA:      { label: "Fatura",      icon: "🧾" },
  ACIK_HESAP:  { label: "Açık Hesap",  icon: "📋" },
};

export default async function TamamlananAracDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await verifyAdmin();

  // Bu spesifik servis ziyaretini bul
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

  // Aynı plaka + müşteri kombinasyonuna ait diğer tamamlanmış servisler
  const gecmisServisler = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      plate: servis.plate,
      customerName: servis.customerName,
      status: "CLOSED",
      paidAt: { not: null },
      id: { not: id }, // Mevcut servis hariç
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

  const yontem = servis.paymentMethod ? YONTEM[servis.paymentMethod as string] : null;
  const ustAdi = servis.createdBy.role === "ADMIN" ? "Yönetici" : `${servis.createdBy.name} Usta`;

  const kartStyle = { background: "var(--theme-surface)", border: "1px solid var(--theme-border)" };
  const muted = { color: "var(--theme-muted)" };
  const text = { color: "var(--theme-text)" };
  const accent = { color: "var(--theme-accent)" };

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

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* ── Geri ──────────────────────────────────────────────────── */}
      <Link
        href="/panel/tamamlanan-araclar"
        className="self-start text-sm font-semibold transition hover:opacity-70"
        style={accent}
      >
        ← Tamamlanan Araçlar
      </Link>

      {/* ── Araç Kimlik Bandı ── */}
      <div className="rounded-2xl p-5 shadow-sm" style={kartStyle}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            {/* Plaka + marka rozeti */}
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="text-3xl font-black tracking-tight font-mono leading-none" style={text}>
                {servis.plate}
              </h1>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold leading-none"
                style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)", ...muted }}
              >
                {servis.brand} {servis.model}
              </span>
            </div>
            {/* Müşteri adı */}
            <p className="text-lg font-semibold leading-tight" style={text}>{servis.customerName}</p>
            {servis.customerPhone && (
              <p className="text-sm" style={muted}>{servis.customerPhone}</p>
            )}
          </div>
          <div className="text-right" style={muted}>
            <p className="text-xs font-semibold">{gecmisServisler.length + 1} servis ziyareti</p>
          </div>
        </div>
      </div>

      {/* ── Mevcut Servis Ziyareti ────────────────────────────────── */}
      <div>
        <p className="mb-2 text-xs font-black uppercase tracking-wide" style={muted}>
          Son Ziyaret
        </p>
        <ServisKart
          servis={mevcutServis}
          yontem={yontem}
          varsayilanAcik={true}
        />
      </div>

      {/* ── Geçmiş Servis Ziyaretleri ────────────────────────────── */}
      {gecmisServisler.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-wide" style={muted}>
            Geçmiş Ziyaretler ({gecmisServisler.length})
          </p>
          <div className="flex flex-col gap-3">
            {gecmisServisler.map((v) => {
              const veri = servisVeri(v);
              const vYontem = v.paymentMethod ? YONTEM[v.paymentMethod as string] : null;
              return (
                <ServisKart
                  key={v.id}
                  servis={veri}
                  yontem={vYontem}
                  varsayilanAcik={false}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}