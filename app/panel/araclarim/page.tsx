import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import DurumEtiketi from "@/app/panel/durum-etiketi";
import { AracEkleFormu } from "./arac-ekle-formu";
import { AracDurumButonu } from "./arac-durum-butonu";

const paraFormatla = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function AraclarimSayfasi() {
  const session = await verifySession();

  if (session.role !== "MECHANIC") {
    redirect("/panel");
  }

  const araclar = await prisma.vehicle.findMany({
    where: { createdById: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Araçlarım</h1>
        <p className="mt-1 text-base text-slate-500">
          Sadece sizin eklediğiniz araçlar burada listelenir.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.4fr]">
        <AracEkleFormu />

        <div className="flex flex-col gap-3">
          {araclar.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center text-base text-slate-500 shadow-sm">
              Henüz araç eklemediniz. Soldaki formdan ekleyebilirsiniz.
            </div>
          ) : (
            araclar.map((arac) => (
              <div key={arac.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link href={`/panel/araclar/${arac.id}`} className="flex-1">
                    <p className="text-lg font-bold text-slate-800">
                      {arac.plate} — {arac.brand} {arac.model}
                    </p>
                    <p className="text-base text-slate-500">
                      Müşteri: {arac.customerName}
                    </p>
                    <p className="text-base text-slate-500">
                      Kilometre: {arac.mileage.toLocaleString("tr-TR")} km
                    </p>
                    {(arac.price != null || arac.labor != null) && (
                      <p className="text-base text-slate-500">
                        {arac.price != null &&
                          `Fiyat: ${paraFormatla.format(Number(arac.price))}`}
                        {arac.price != null && arac.labor != null && " · "}
                        {arac.labor != null &&
                          `İşçilik: ${paraFormatla.format(Number(arac.labor))}`}
                      </p>
                    )}
                    <p className="mt-1 text-sm font-semibold text-blue-700">
                      Detayları açmak ve düzenlemek için tıklayın
                    </p>
                  </Link>

                  <div className="flex flex-col items-end gap-2">
                    <DurumEtiketi durum={arac.status} />
                    <AracDurumButonu id={arac.id} durum={arac.status} />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
