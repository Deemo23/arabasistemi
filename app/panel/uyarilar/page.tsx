import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function UyarilarPage() {
  const session = await verifyAdmin();
  const dusukStoklar = await prisma.stockItem.findMany({
    where: {
      businessId: session.businessId,
      quantity: { lte: 2 },
    },
    orderBy: [{ quantity: "asc" }, { name: "asc" }],
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div>
        <p className="text-xs font-bold text-[var(--theme-muted)]">Uyarılar</p>
        <h1 className="text-xl font-black text-zinc-900">Düşük Stok Uyarıları</h1>
        <p className="mt-1 text-xs text-zinc-500">
          Adedi 2 veya daha az olan parçalar burada listelenir.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {dusukStoklar.length === 0 ? (
          <p className="p-4 text-center text-sm text-zinc-500">
            Şu an düşük stok uyarısı yok.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {dusukStoklar.map((stok) => (
              <Link
                key={stok.id}
                href={`/panel/stok/${stok.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-zinc-50"
              >
                <div>
                  <p className="text-sm font-bold text-zinc-900">
                      {stok.name}
                      {stok.partNo && (
                        <span className="ml-2 text-xs font-mono font-normal text-zinc-400">#{stok.partNo}</span>
                      )}
                    </p>
                  <p className="text-xs text-zinc-500">
                    Alım {para.format(Number(stok.buyPrice))} · Satış{" "}
                    {para.format(Number(stok.sellPrice))}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Son güncelleme: {tarihSaatYaz(stok.updatedAt)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    stok.quantity === 0
                      ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {stok.quantity === 0 ? "Tükendi" : `${stok.quantity} adet kaldı`}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Link
        href="/panel/stok-alim"
        className="text-sm font-semibold text-[var(--theme-accent)] hover:underline"
      >
        Stok alımı kaydet →
      </Link>
    </div>
  );
}
