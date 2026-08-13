import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { StokSilButton } from "../stok-form";
import StokGuncelleForm from "./stok-guncelle-form";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function StokDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await verifyAdmin();
  const { id } = await params;

  const [stok, tedarikciler] = await Promise.all([
    prisma.stockItem.findFirst({
      where: { id, businessId: session.businessId },
    }),
    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!stok) notFound();

  const purchases = await prisma.stockPurchase.findMany({
    where: { stockItemId: stok.id, businessId: session.businessId },
    orderBy: { purchasedAt: "desc" },
    take: 20,
  });

  const toplamDeger = Number(stok.buyPrice) * stok.quantity;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/panel/stok"
        className="text-xs font-semibold text-[var(--theme-accent)] hover:underline"
      >
        Stok listesine dön
      </Link>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-black text-zinc-900">{stok.name}</h1>
            {stok.brand && (
              <p className="text-xs font-semibold text-zinc-500">Marka: {stok.brand}</p>
            )}
            {stok.supplier && (
              <p className="text-xs text-zinc-500">Tedarikçi: {stok.supplier}</p>
            )}
            <p className="mt-1 text-xs text-zinc-500">
              Stok değeri: {para.format(toplamDeger)}
            </p>
            <p className="text-[11px] text-zinc-400">
              Oluşturulma: {tarihSaatYaz(stok.createdAt)} · Güncelleme:{" "}
              {tarihSaatYaz(stok.updatedAt)}
            </p>
          </div>
          {stok.quantity <= 2 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
              Düşük stok
            </span>
          )}
        </div>

        <StokGuncelleForm
          stokId={stok.id}
          name={stok.name}
          brand={stok.brand ?? ""}
          partNo={stok.partNo ?? ""}
          buyPrice={Number(stok.buyPrice)}
          sellPrice={Number(stok.sellPrice)}
          quantity={stok.quantity}
          supplierId={stok.supplierId ?? ""}
          note={stok.note ?? ""}
          tedarikciler={tedarikciler}
        />
      </div>

      {purchases.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="border-b border-zinc-100 px-4 py-3">
            <h2 className="text-sm font-bold text-zinc-900">Alım Geçmişi</h2>
          </div>
          <div className="divide-y divide-zinc-100">
            {purchases.map((alim) => (
              <div key={alim.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-zinc-800">
                    {alim.quantity} adet · {para.format(Number(alim.buyPrice))} alış
                  </p>
                  <p className="text-zinc-500">
                    {[alim.brand, alim.supplier].filter(Boolean).join(" · ")}
                    {alim.invoiceNo ? ` · Fatura: ${alim.invoiceNo}` : ""}
                  </p>
                </div>
                <p className="text-zinc-400">{tarihSaatYaz(alim.purchasedAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-bold text-red-800">Tehlikeli Alan</h2>
        <p className="mb-3 text-xs text-zinc-600">
          Bu stok kalemini silerseniz listeden kalkar. Araçlara eklenmiş parçalar silinmez.
        </p>
        <StokSilButton stokId={stok.id} />
      </div>
    </div>
  );
}