import Link from "next/link";
import { notFound } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import type { AracDurum } from "@/lib/arac-durum";
import DurumEtiketi from "@/app/panel/durum-etiketi";
import DurumAkisi from "./durum-akisi";
import AracDetayForm, {
  AracSilButonu,
  ParcaListesi,
} from "./arac-detay-form";
import ParcaEkleForm from "./parca-ekle-form";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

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
      parts: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!arac) {
    notFound();
  }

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
  const parcaMaliyeti = arac.parts.reduce(
    (toplam, parca) => toplam + Number(parca.buyPrice ?? 0),
    0
  );
  const parcaSatisi = arac.parts.reduce(
    (toplam, parca) => toplam + Number(parca.sellPrice ?? 0),
    0
  );
  const iscilik = Number(arac.labor ?? 0);
  const aracFiyati = Number(arac.price ?? 0);
  const toplamGelir = aracFiyati + iscilik + parcaSatisi;
  const kar = toplamGelir - parcaMaliyeti;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <Link
        href={session.role === "ADMIN" ? "/panel/araclar" : "/panel"}
        className="text-xs font-semibold text-[var(--theme-accent)] hover:underline"
      >
        Geri dön
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">{arac.plate}</h1>
          <p className="mt-0.5 text-sm text-zinc-600">
            {arac.brand} {arac.model} · {arac.customerName}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Kaydeden:{" "}
            {arac.createdBy.role === "ADMIN"
              ? "Yönetici"
              : `${arac.createdBy.name} Usta`}{" "}
            · {tarihSaatYaz(arac.createdAt)}
          </p>
          <p className="text-[11px] text-zinc-400">
            Son güncelleme: {tarihSaatYaz(arac.updatedAt)}
          </p>
        </div>
        <DurumEtiketi durum={arac.status} />
      </div>

      <DurumAkisi aracId={arac.id} durum={arac.status as AracDurum} />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-zinc-800">Araç bilgileri</h2>
          <AracDetayForm
            kullaniciRolu={session.role}
            ustalar={ustalar}
            arac={{
              id: arac.id,
              plate: arac.plate,
              brand: arac.brand,
              model: arac.model,
              customerName: arac.customerName,
              mileage: arac.mileage,
              status: arac.status,
              price: arac.price?.toString() ?? "",
              labor: arac.labor?.toString() ?? "",
              createdById: arac.createdById,
            }}
          />
        </div>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            <HesapKart baslik="Gelir" deger={toplamGelir} />
            <HesapKart baslik="Maliyet" deger={parcaMaliyeti} />
            <HesapKart baslik="Parça satış" deger={parcaSatisi} />
            <HesapKart baslik="Kâr" deger={kar} vurgulu />
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-bold text-zinc-800">Parçalar</h2>
            <div className="mb-3">
              <ParcaListesi
                aracId={arac.id}
                parcalar={arac.parts.map((parca) => ({
                  id: parca.id,
                  name: parca.name,
                  number: parca.number,
                  brand: parca.brand,
                  partType: parca.partType,
                  buyPrice:
                    parca.buyPrice == null ? null : Number(parca.buyPrice),
                  sellPrice:
                    parca.sellPrice == null ? null : Number(parca.sellPrice),
                  stockItemId: parca.stockItemId,
                  photoUrl: parca.photoUrl,
                  createdAt: parca.createdAt.toISOString(),
                }))}
              />
            </div>
            <ParcaEkleForm
              aracId={arac.id}
              stoklar={stoklar.map((stok) => ({
                id: stok.id,
                name: stok.name,
                brand: stok.brand,
                partNo: stok.partNo,
                supplierId: stok.supplierId,
                sellPrice: Number(stok.sellPrice),
                quantity: stok.quantity,
              }))}
              tedarikciler={tedarikciler}
            />
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="mb-2 text-sm font-bold text-red-800">Tehlikeli alan</h2>
            <p className="mb-3 text-xs text-zinc-500">
              Araç ve bağlı parçalar silinir.
            </p>
            <AracSilButonu aracId={arac.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

function HesapKart({
  baslik,
  deger,
  vurgulu = false,
}: {
  baslik: string;
  deger: number;
  vurgulu?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white p-3 shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">
        {baslik}
      </p>
      <p className={`mt-0.5 text-sm font-bold ${vurgulu ? "text-emerald-700" : "text-zinc-900"}`}>
        {para.format(deger)}
      </p>
    </div>
  );
}
