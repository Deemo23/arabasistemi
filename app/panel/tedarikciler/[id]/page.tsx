import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import TedarikciDuzenleForm from "./tedarikci-duzenle-form";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function TedarikciDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await verifyAdmin();
  const { id } = await params;

  const tedarikci = await prisma.supplier.findFirst({
    where: { id, businessId: session.businessId },
    include: {
      stockPurchases: {
        orderBy: { purchasedAt: "desc" },
        take: 50,
      },
    },
  });

  if (!tedarikci) notFound();

  const toplamHarcama = tedarikci.stockPurchases.reduce(
    (top, a) => top + Number(a.buyPrice) * a.quantity,
    0
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/panel/tedarikciler"
        className="text-xs font-semibold text-[var(--theme-accent)] hover:underline"
      >
        Tedarikçilere dön
      </Link>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h1 className="text-xl font-black text-zinc-900">{tedarikci.name}</h1>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-zinc-500">
          {tedarikci.phone && <span>📞 {tedarikci.phone}</span>}
          {tedarikci.email && <span>✉️ {tedarikci.email}</span>}
          {tedarikci.address && <span>📍 {tedarikci.address}</span>}
        </div>
        {tedarikci.note && (
          <p className="mt-2 text-xs text-zinc-500">{tedarikci.note}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Toplam Alım</p>
          <p className="mt-0.5 text-lg font-black text-zinc-900">
            {tedarikci.stockPurchases.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">Toplam Harcama</p>
          <p className="mt-0.5 text-lg font-black text-emerald-700">
            {para.format(toplamHarcama)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-zinc-800">Bilgileri Düzenle</h2>
        <TedarikciDuzenleForm tedarikci={{
          id: tedarikci.id,
          name: tedarikci.name,
          phone: tedarikci.phone,
          email: tedarikci.email,
          address: tedarikci.address,
          note: tedarikci.note,
        }} />
      </div>

      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-4 py-3">
          <h2 className="text-sm font-bold text-zinc-800">Alım Geçmişi</h2>
        </div>
        {tedarikci.stockPurchases.length === 0 ? (
          <p className="p-4 text-center text-sm text-zinc-500">
            Bu tedarikçiden henüz alım yapılmamış.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {tedarikci.stockPurchases.map((alim) => (
              <div key={alim.id} className="px-4 py-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-zinc-900">{alim.name}</p>
                    <p className="text-zinc-500">
                      {alim.quantity} adet · {para.format(Number(alim.buyPrice))} alış
                    </p>
                    {alim.invoiceNo && (
                      <p className="text-zinc-400">Fatura: {alim.invoiceNo}</p>
                    )}
                  </div>
                  <p className="shrink-0 text-zinc-400">{tarihSaatYaz(alim.purchasedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}