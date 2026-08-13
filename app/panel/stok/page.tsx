import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import StokArama from "./stok-arama";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function StokPage() {
  const session = await verifyAdmin();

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

  const stokDegeri = stoklar.reduce(
    (toplam, stok) => toplam + Number(stok.buyPrice) * stok.quantity,
    0
  );

  const toplamAdet = stoklar.reduce((t, s) => t + s.quantity, 0);
  const benzersizUrun = new Set(stoklar.map((s) => s.name)).size;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[var(--theme-muted)]">Stok</p>
          <h1 className="text-xl font-black text-zinc-900">Stok Listesi</h1>
          <p className="mt-1 text-xs text-zinc-500">
            {benzersizUrun} ürün · {stoklar.length} varyant · {toplamAdet} adet · Değer: {para.format(stokDegeri)}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/panel/tedarikciler"
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-700"
          >
            Tedarikçiler
          </Link>
          <Link
            href="/panel/stok-alim"
            className="rounded-xl bg-[var(--theme-accent-soft)] px-3 py-2 text-xs font-black text-[var(--theme-text)]"
          >
            + Stok Alımı
          </Link>
        </div>
      </div>

      <StokArama
        stoklar={stoklar.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          partNo: s.partNo,
          supplier: s.supplier,
          supplierId: s.supplierId,
          buyPrice: Number(s.buyPrice),
          sellPrice: Number(s.sellPrice),
          quantity: s.quantity,
          updatedAt: tarihSaatYaz(s.updatedAt),
        }))}
        tedarikciler={tedarikciler}
      />
    </div>
  );
}