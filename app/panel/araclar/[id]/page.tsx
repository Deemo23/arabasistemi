import Link from "next/link";
import { notFound } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import DurumEtiketi from "@/app/panel/durum-etiketi";
import { ParcaListesi } from "./arac-detay-form";
import UstaAracDetay from "./usta-arac-detay";
import AdminFiyatlandirmaPanel from "./admin-fiyatlandirma-panel";
import AdminOdemePanel, { type OdemeOzet } from "./admin-odeme-panel";
import AdminAracDetayIstemci, { AdminBitirButonu, AracNotAlani } from "./admin-arac-detay-istemci";

export default async function AracDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await verifySession();
  const { id } = await params;

  const arac = await prisma.vehicle.findFirst({
    where: {
      id,
      businessId: session.businessId,
      ...(session.role === "MECHANIC" ? { createdById: session.userId } : {}),
    },
    include: {
      createdBy: { select: { id: true, name: true, email: true, role: true } },
      parts: {
        orderBy: { createdAt: "desc" },
        include: { supplierRel: { select: { name: true } } },
      },
    },
  });

  if (!arac) notFound();

  const ustalar =
    session.role === "ADMIN"
      ? await prisma.user.findMany({
          where: { businessId: session.businessId, role: "MECHANIC" },
          orderBy: { name: "asc" },
          select: { id: true, name: true, email: true },
        })
      : [];

  // Usta görünümü için yalnızca parça ekleme dropdown'ında gereken alanlar
  // buyPrice ticari hassas veri — usta görünümüne gönderilmez
  const stoklarSelect = {
    id: true,
    name: true,
    brand: true,
    partNo: true,
    supplierId: true,
    sellPrice: true,
    quantity: true,
  } as const;

  const [stoklar, tedarikciler] = await Promise.all([
    prisma.stockItem.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: stoklarSelect,
    }),
    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  // ── Usta görünümü ─────────────────────────────────────────────────
  if (session.role === "MECHANIC") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col" style={{ gap: "var(--ot-space-3)" }}>
        <Link
          href="/panel"
          style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
          className="hover:underline"
        >
          ← Geri dön
        </Link>
        <UstaAracDetay
          arac={{
            id: arac.id,
            plate: arac.plate,
            brand: arac.brand,
            model: arac.model,
            customerName: arac.customerName,
            customerPhone: arac.customerPhone ?? null,
            note: arac.note ?? null,
            mileage: arac.mileage,
            bittiMi: arac.finishedAt != null,
            fiyatlandirildiMi: arac.pricedAt != null,
            kayitTarihi: tarihSaatYaz(arac.createdAt),
          }}
          parcalar={arac.parts.map((p) => ({
            id: p.id,
            name: p.name,
            number: p.number,
            quantity: p.quantity,
            stockItemId: p.stockItemId,
            photoUrl: p.photoUrl,
            createdAt: p.createdAt.toISOString(),
          }))}
          stoklar={stoklar.map((s) => ({
            id: s.id,
            name: s.name,
            brand: s.brand,
            partNo: s.partNo,
            supplierId: s.supplierId,
            sellPrice: Number(s.sellPrice),
            quantity: s.quantity,
          }))}
        />
      </div>
    );
  }

  // ── Yönetici: aşama belirleme ─────────────────────────────────────
  const asamaFiyatlandirma = arac.finishedAt != null && arac.pricedAt == null;
  const asamaOdeme = arac.pricedAt != null && arac.paidAt == null;
  const asamaTamamlandi = arac.paidAt != null;

  const parcaMaliyeti = arac.parts.reduce(
    (t, p) => t + Number(p.buyPrice ?? 0) * p.quantity, 0
  );
  // parcaSatisi: (sellPrice * quantity) - discount (her parça için)
  const parcaSatisi = arac.parts.reduce(
    (t, p) => t + Math.max(0, Number(p.sellPrice ?? 0) * p.quantity - Number(p.discount ?? 0)), 0
  );
  // toplamFiyat: fiyatlandirmaOnayla ile aynı model — labor + parcaSatisi
  // arac.price alanı tarihsel nedenle şemada var ama hesaptan çıkarıldı
  const toplamFiyat = Number(arac.labor ?? 0) + parcaSatisi;

  // Bilgi bandındaki rozet
  let asamaRozet = { label: "Beklemede", cls: "" };
  if (asamaFiyatlandirma)
    asamaRozet = { label: "Fiyatlandırma bekliyor", cls: "warning" };
  else if (asamaOdeme)
    asamaRozet = { label: "Ödeme bekliyor", cls: "brand" };
  else if (asamaTamamlandi)
    asamaRozet = { label: "✓ Tamamlandı", cls: "success" };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/panel/araclar"
        style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
      className="hover:underline"
      >
        ← Tüm Araçlar
      </Link>

      {/* ── Bilgi paneli + Düzenle (client bileşen) ──────────────────── */}
      <AdminAracDetayIstemci
        arac={{
          id: arac.id,
          plate: arac.plate,
          brand: arac.brand,
          model: arac.model,
          customerName: arac.customerName,
          customerPhone: arac.customerPhone ?? null,
          note: arac.note ?? null,
          mileage: arac.mileage,
          status: arac.status,
          price: arac.price?.toString() ?? "",
          labor: arac.labor?.toString() ?? "",
          createdById: arac.createdById,
          kayitTarihi: tarihSaatYaz(arac.createdAt),
          finishedAt: arac.finishedAt?.toISOString() ?? null,
          pricedAt: arac.pricedAt?.toISOString() ?? null,
          paidAt: arac.paidAt?.toISOString() ?? null,
          ustAdi:
            arac.createdBy.role === "ADMIN"
              ? "Yönetici"
              : `${arac.createdBy.name} Usta`,
        }}
        ustalar={ustalar}
        stoklar={stoklar.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          partNo: s.partNo,
          supplierId: s.supplierId,
          sellPrice: Number(s.sellPrice),
          quantity: s.quantity,
        }))}
        tedarikciler={tedarikciler}
        asamaRozet={asamaRozet}
        gizle={asamaOdeme || asamaTamamlandi}
        duzenleGizle={false}
      />

      {/* ── Fiyatlandırma paneli ──────────────────────────────────────── */}
      {asamaFiyatlandirma && (
        <>
          <AracNotAlani aracId={arac.id} note={arac.note ?? null} vurgu />
          <AdminFiyatlandirmaPanel
            aracId={arac.id}
            parcaMaliyeti={parcaMaliyeti}
            parcaSatisi={parcaSatisi}
            parcaSayisi={arac.parts.length}
          />
        </>
      )}

      {/* ── Ödeme paneli ─────────────────────────────────────────────── */}
      {(asamaOdeme || asamaTamamlandi) && (
        <AdminOdemePanel
          aracId={arac.id}
          toplamFiyat={toplamFiyat}
          tamamlandi={asamaTamamlandi}
          paidAmount={Number(arac.paidAmount ?? 0)}
          discount={Number(arac.discount ?? 0)}
          collectedAmount={arac.collectedAmount != null ? Number(arac.collectedAmount) : null}
          paidAt={arac.paidAt?.toISOString() ?? null}
          paymentMethod={arac.paymentMethod ?? null}
          paymentDetail={arac.paymentDetail ?? null}
          ozet={{
            plate: arac.plate,
            brand: arac.brand,
            model: arac.model,
            customerName: arac.customerName,
            note: arac.note ?? null,
            mileage: arac.mileage,
            iscilik: Number(arac.labor ?? 0),
            parcaSatisi,
            parcalar: arac.parts.map((p) => ({
              id: p.id,
              name: p.name,
              number: p.number,
              quantity: p.quantity,
              sellPrice: p.sellPrice == null ? null : Number(p.sellPrice),
              discount: p.discount == null ? null : Number(p.discount),
            })),
          } satisfies OdemeOzet}
          tedarikciler={tedarikciler}
        />
      )}

      {/* ── Parçalar listesi — ödeme/tamamlandı aşamasında gizli ────── */}
      {!asamaOdeme && !asamaTamamlandi && (
        <div
          className="rounded-2xl p-4"
          style={{
            border: "1px solid var(--ot-border-subtle)",
            background: "var(--ot-surface-raised)",
            boxShadow: "var(--ot-shadow-sm)",
          }}
        >
          <h2
            className="mb-3"
            style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)" }}
          >
            Kullanılan Parçalar{" "}
            {arac.parts.length > 0 && (
              <span style={{ fontWeight: 400, color: "var(--ot-text-muted)" }}>
                ({arac.parts.length})
              </span>
            )}
          </h2>
          <ParcaListesi
            aracId={arac.id}
            parcalar={arac.parts.map((p) => ({
              id: p.id,
              name: p.name,
              number: p.number,
              brand: p.brand,
              partType: p.partType,
              supplierName: p.supplierRel?.name ?? null,
              quantity: p.quantity,
              buyPrice: p.buyPrice == null ? null : Number(p.buyPrice),
              sellPrice: p.sellPrice == null ? null : Number(p.sellPrice),
              discount: p.discount == null ? null : Number(p.discount),
              stockItemId: p.stockItemId,
              photoUrl: p.photoUrl,
              createdAt: p.createdAt.toISOString(),
            }))}
            fiyatGoster={true}
            silmeGoster={!asamaFiyatlandirma}
            fiyatDuzenleGoster={asamaFiyatlandirma}
            tedarikciler={tedarikciler}
          />
        </div>
      )}

      {/* ── BİTİR butonu — en altta, sadece bitirilmemişse; not alanı hemen önünde ── */}
      {!asamaOdeme && !asamaTamamlandi && !arac.finishedAt && (
        <>
          <AracNotAlani aracId={arac.id} note={arac.note ?? null} />
          <AdminBitirButonu aracId={arac.id} />
        </>
      )}
    </div>
  );
}