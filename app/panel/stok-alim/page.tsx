import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import StokAlimForm from "./stok-alim-form";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function StokAlimPage() {
  const session = await verifyAdmin();
  const [mevcutStoklar, tedarikciler, alimlar] = await Promise.all([
    prisma.stockItem.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, brand: true, partNo: true, quantity: true },
    }),
    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, phone: true },
    }),
    prisma.stockPurchase.findMany({
      where: { businessId: session.businessId },
      orderBy: { purchasedAt: "desc" },
      take: 30,
      include: {
        supplierRel: { select: { id: true, name: true } },
        stockItem: { select: { partNo: true } },
      },
    }),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div>
        <Link href="/panel/stok" className="text-xs font-semibold text-[var(--theme-accent)] hover:underline">
          Stok listesine dön
        </Link>
        <h1 className="mt-2 text-xl font-black text-zinc-900">Stok Alımı</h1>
        <p className="mt-1 text-xs text-zinc-500">
          Satın alınan ürünü tarih, marka, tedarikçi ve fatura bilgisiyle kaydedin.
        </p>
      </div>

      <StokAlimForm
        mevcutStoklar={mevcutStoklar.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          partNo: s.partNo,
          quantity: s.quantity,
        }))}
        tedarikciler={tedarikciler}
      />

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-bold text-zinc-900">Son alımlar</h2>
          <span className="text-xs text-zinc-400">{alimlar.length} kayıt</span>
        </div>
        {alimlar.length === 0 ? (
          <p className="p-4 text-center text-sm text-zinc-500">Henüz alım kaydı yok.</p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {alimlar.map((alim) => (
              <div key={alim.id} className="px-4 py-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-zinc-900">
                      {alim.name}
                      {alim.stockItem?.partNo && (
                        <span className="ml-2 text-xs font-mono font-normal text-zinc-400">#{alim.stockItem.partNo}</span>
                      )}
                    </p>
                    <p className="text-zinc-500">
                      {alim.quantity} adet · {para.format(Number(alim.buyPrice))} alış ·{" "}
                      {para.format(Number(alim.sellPrice))} satış
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {[
                        alim.brand,
                        alim.supplierRel?.name ?? alim.supplier,
                        alim.invoiceNo ? `Fatura: ${alim.invoiceNo}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <p className="text-[11px] text-zinc-400">{tarihSaatYaz(alim.purchasedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}