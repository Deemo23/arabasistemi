import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";

export default async function UstaAnaSayfa({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const session = await verifySession();
  const { q = "" } = (await searchParams) ?? {};
  const arama = q.trim().toLocaleLowerCase("tr-TR");

  // Bitti işaretlenen araçlar gün sonuna kadar (23:59:59) listede kalır,
  // ertesi günden itibaren ustanın panelinde görünmez. Yönetici her zaman görür.
  // Ödeme aşamasına geçmiş araçlar da gün sonuna kadar listede görünür ama düzenlenemez.
  const bugunBasi = new Date();
  bugunBasi.setHours(0, 0, 0, 0);

  const araclar = await prisma.vehicle.findMany({
    where: {
      createdById: session.userId,
      // finishedAt null (hâlâ çalışıyor) VEYA bugün bitirilmiş/fiyatlandırılmış
      OR: [
        { finishedAt: null },
        { finishedAt: { gte: bugunBasi } },
      ],
    },
    select: {
      id: true, plate: true, brand: true, model: true,
      customerName: true, createdAt: true, finishedAt: true, pricedAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  const filtreliAraclar = araclar.filter((arac) =>
    [arac.plate, arac.brand, arac.model, arac.customerName]
      .join(" ")
      .toLocaleLowerCase("tr-TR")
      .includes(arama)
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[var(--theme-muted)]">Araçlar</p>
          <h1 className="text-xl font-black text-zinc-900">Araçlarım</h1>
        </div>
        <Link
          href="/panel/araclar/yeni"
          className="rounded-xl bg-[var(--theme-accent-soft)] px-3 py-2 text-xs font-black"
        >
          + Araç Ekle
        </Link>
      </div>

      <form className="rounded-2xl bg-white p-2.5 shadow-sm">
        <input
          name="q"
          defaultValue={q}
          placeholder="Plaka, müşteri, marka veya model ara..."
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none"
        />
      </form>

      {araclar.length === 0 ? (
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-sm text-zinc-500">
            Henüz araç eklemediniz. Başlamak için &quot;Araç Ekle&quot; butonuna basın.
          </p>
        </div>
      ) : filtreliAraclar.length === 0 ? (
        <div className="rounded-2xl bg-white p-4 text-center shadow-sm">
          <p className="text-sm text-zinc-500">Aramanıza uygun araç bulunamadı.</p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {filtreliAraclar.map((arac) => (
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
                  <p className="text-[11px] text-zinc-400">{tarihSaatYaz(arac.createdAt)}</p>
                </div>
                {arac.pricedAt != null ? (
                  <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: "var(--theme-surface-soft)", color: "var(--theme-muted)", border: "1px solid var(--theme-border)" }}>
                    Fiyatlandırıldı
                  </span>
                ) : arac.finishedAt != null ? (
                  <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)", border: "1px solid var(--theme-accent)" }}>
                    ✓ Bitti
                  </span>
                ) : (
                  <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "var(--theme-surface-soft)", color: "var(--theme-muted)" }}>
                    Devam ediyor
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
