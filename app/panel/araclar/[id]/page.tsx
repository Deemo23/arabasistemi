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
import AdminAracDetayIstemci, { AdminBitirButonu } from "./admin-arac-detay-istemci";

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

  const [stoklar, tedarikciler] = await Promise.all([
    prisma.stockItem.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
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
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
        <Link
          href="/panel"
          className="text-xs font-semibold text-[var(--theme-accent)] hover:underline"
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
  const toplamFiyat =
    Number(arac.price ?? 0) + Number(arac.labor ?? 0) + parcaSatisi;

  // Bilgi bandındaki rozet
  let asamaRozet = { label: "Beklemede", cls: "bg-zinc-100 text-zinc-600" };
  if (asamaFiyatlandirma)
    asamaRozet = { label: "Fiyatlandırma bekliyor", cls: "bg-amber-100 text-amber-800" };
  else if (asamaOdeme)
    asamaRozet = { label: "Ödeme bekliyor", cls: "bg-emerald-100 text-emerald-800" };
  else if (asamaTamamlandi)
    asamaRozet = { label: "✓ Tamamlandı", cls: "bg-blue-100 text-blue-800" };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/panel/araclar"
        className="text-xs font-semibold text-[var(--theme-accent)] hover:underline"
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
        notGizle={asamaFiyatlandirma || asamaOdeme || asamaTamamlandi}
        duzenleGizle={false}
      />

      {/* ── Fiyatlandırma paneli ──────────────────────────────────────── */}
      {asamaFiyatlandirma && (
        <AdminFiyatlandirmaPanel
          aracId={arac.id}
          parcaMaliyeti={parcaMaliyeti}
          parcaSatisi={parcaSatisi}
          parcaSayisi={arac.parts.length}
        />
      )}

      {/* ── Ödeme paneli ─────────────────────────────────────────────── */}
      {(asamaOdeme || asamaTamamlandi) && (
        <AdminOdemePanel
          aracId={arac.id}
          toplamFiyat={toplamFiyat}
          tamamlandi={asamaTamamlandi}
          paidAmount={Number(arac.paidAmount ?? 0) || toplamFiyat}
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
        />
      )}

      {/* ── Parçalar listesi — ödeme/tamamlandı aşamasında gizli ────── */}
      {!asamaOdeme && !asamaTamamlandi && (
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-zinc-800">
            Kullanılan Parçalar{" "}
            {arac.parts.length > 0 && (
              <span className="ml-1 font-normal text-zinc-400">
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
          />
        </div>
      )}

      {/* ── BİTİR butonu — en altta, sadece bitirilmemişse ────── */}
      {!asamaOdeme && !asamaTamamlandi && !arac.finishedAt && (
        <AdminBitirButonu aracId={arac.id} />
      )}
    </div>
  );
}