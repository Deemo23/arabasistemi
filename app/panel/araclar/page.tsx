import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ARAC_DURUMLARI, ARAC_DURUM_ETIKET } from "@/lib/arac-durum";
import { tarihSaatYaz } from "@/lib/tarih";
import DurumEtiketi from "@/app/panel/durum-etiketi";

export default async function TumAraclarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; durum?: string }>;
}) {
  const session = await verifyAdmin();
  const { q = "", durum } = await searchParams;
  const arama = q.trim().toLocaleLowerCase("tr-TR");

  const ustalar = await prisma.user.findMany({
    where: { businessId: session.businessId },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    include: {
      vehicles: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
  const toplamArac = ustalar.reduce(
    (toplam, usta) => toplam + usta.vehicles.length,
    0
  );
  const filtreliUstalar = ustalar
    .map((usta) => ({
      ...usta,
      vehicles: usta.vehicles.filter((arac) => {
        const durumEslesiyor = !durum || arac.status === durum;
        const aramaMetni = [
          arac.plate,
          arac.brand,
          arac.model,
          arac.customerName,
          usta.name,
          usta.email,
        ]
          .join(" ")
          .toLocaleLowerCase("tr-TR");

        return durumEslesiyor && (!arama || aramaMetni.includes(arama));
      }),
    }))
    .filter((usta) => usta.vehicles.length > 0);
  const sonucSayisi = filtreliUstalar.reduce(
    (toplam, usta) => toplam + usta.vehicles.length,
    0
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[var(--theme-muted)]">Araçlar</p>
          <h1 className="text-xl font-black text-zinc-900">Tüm Araçlar</h1>
        </div>
        <Link
          href="/panel/araclar/yeni"
          className="rounded-xl bg-[var(--theme-accent-soft)] px-3 py-2 text-xs font-black"
        >
          + Araç Ekle
        </Link>
      </div>

      <form className="flex flex-wrap gap-2 rounded-2xl bg-white p-2.5 shadow-sm">
        <input
          name="q"
          defaultValue={q}
          placeholder="Plaka, müşteri, marka veya usta ara..."
          className="min-w-[220px] flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none"
        />
        <select
          name="durum"
          defaultValue={durum ?? ""}
          className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none"
        >
          <option value="">Tüm durumlar</option>
          {ARAC_DURUMLARI.map((kod) => (
            <option key={kod} value={kod}>
              {ARAC_DURUM_ETIKET[kod]}
            </option>
          ))}
        </select>
        <button className="rounded-xl bg-[var(--theme-accent-soft)] px-3 py-2 text-xs font-black">
          Ara
        </button>
      </form>

      {toplamArac === 0 ? (
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-sm text-zinc-500">Henüz araç kaydı yok.</p>
        </div>
      ) : sonucSayisi === 0 ? (
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-sm text-zinc-500">Aramanıza uygun araç bulunamadı.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtreliUstalar.map((usta) => (
            <section key={usta.id} className="flex flex-col gap-1.5">
              <h2 className="text-sm font-bold text-zinc-800">
                {usta.role === "ADMIN" ? "Yönetici" : `${usta.name} Usta`}
              </h2>
              <ul className="overflow-hidden rounded-2xl bg-white shadow-sm">
                {usta.vehicles.map((arac) => (
                  <li key={arac.id} className="border-b border-zinc-100 last:border-0">
                    <Link
                      href={`/panel/araclar/${arac.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-zinc-50"
                    >
                      <div>
                        <p className="text-sm font-bold text-zinc-900">{arac.plate}</p>
                        <p className="text-xs text-zinc-600">
                          {arac.brand} {arac.model} · {arac.customerName}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {tarihSaatYaz(arac.createdAt)}
                        </p>
                      </div>
                      <DurumEtiketi durum={arac.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
