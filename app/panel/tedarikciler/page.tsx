import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import TedarikciEkleForm from "./tedarikci-ekle-form";

export default async function TedarikcilerPage() {
  const session = await verifyAdmin();

  const tedarikciler = await prisma.supplier.findMany({
    where: { businessId: session.businessId },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { stockPurchases: true } },
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div>
        <p className="text-xs font-bold text-[var(--theme-muted)]">Stok</p>
        <h1 className="text-xl font-black text-zinc-900">Tedarikçiler</h1>
        <p className="mt-1 text-xs text-zinc-500">
          Stok alımlarında kullanmak üzere tedarikçi kaydedin.
        </p>
      </div>

      <TedarikciEkleForm />

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        {tedarikciler.length === 0 ? (
          <p className="p-6 text-center text-sm text-zinc-500">
            Henüz tedarikçi kaydedilmemiş.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {tedarikciler.map((t) => (
              <Link
                key={t.id}
                href={`/panel/tedarikciler/${t.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-zinc-50"
              >
                <div>
                  <p className="text-sm font-bold text-zinc-900">{t.name}</p>
                  <p className="text-xs text-zinc-500">
                    {[t.phone, t.email].filter(Boolean).join(" · ") || "İletişim bilgisi yok"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-bold text-zinc-600">
                  {t._count.stockPurchases} alım
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}