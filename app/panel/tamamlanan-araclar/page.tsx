import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import TamamlananKart from "./tamamlanan-kart";

// Brüt kâr = işçilik (iskonto düşülmüş) + parça satış toplamı

export default async function TamamlananAraclarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await verifyAdmin();
  const { q = "" } = await searchParams;

  const araclar = await prisma.vehicle.findMany({
    where: {
      businessId: session.businessId,
      status: "CLOSED",
      paidAt: { not: null },
    },
    orderBy: { paidAt: "desc" },
    include: {
      createdBy: { select: { name: true, role: true } },
      parts: {
        select: {
          id: true,
          name: true,
          number: true,
          quantity: true,
          sellPrice: true,
          buyPrice: true,
          discount: true,
        },
      },
    },
  });

  // Sadece plakaya göre grupla — plaka üst kimliktir, sahip değişebilir
  const gruplar = new Map<string, typeof araclar>();
  for (const a of araclar) {
    const anahtar = a.plate;
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, []);
    gruplar.get(anahtar)!.push(a);
  }
  const grupListesi = Array.from(gruplar.values());

  // Arama filtresi — grup içindeki herhangi bir araç eşleşirse grubu göster
  const aramaKelimesi = q.trim().toLocaleLowerCase("tr-TR");
  const filtrelenmis = aramaKelimesi
    ? grupListesi.filter((grup) =>
        grup.some((a) =>
          [a.plate, a.brand, a.model, a.customerName,
            a.createdBy.role === "ADMIN" ? "Yönetici" : a.createdBy.name]
            .join(" ")
            .toLocaleLowerCase("tr-TR")
            .includes(aramaKelimesi)
        )
      )
    : grupListesi;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* ── Başlık ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Araç İşleri</p>
          <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Tamamlanan Araçlar</h1>
          <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
            {gruplar.size} araç · {araclar.length} servis ziyareti
          </p>
        </div>
      </div>

      {/* ── Arama ───────────────────────────────────────────────── */}
      <form method="get" className="flex overflow-hidden rounded-xl" style={{ border: "1px solid var(--theme-border)" }}>
        <input
          name="q"
          defaultValue={q}
          placeholder="Plaka, müşteri, marka veya usta ara..."
          className="flex-1 px-3 py-2 text-sm outline-none"
          style={{ background: "var(--theme-surface-soft)", color: "var(--theme-text)", border: "none" }}
        />
        {q && (
          <Link
            href="/panel/tamamlanan-araclar"
            className="px-3 py-2 text-sm font-bold transition hover:opacity-80 flex items-center"
            style={{ background: "var(--theme-surface-soft)", color: "var(--theme-muted)", borderLeft: "1px solid var(--theme-border)" }}
          >
            ✕
          </Link>
        )}
        <button
          type="submit"
          className="px-4 py-2 text-sm font-bold transition hover:opacity-80"
          style={{ background: "var(--theme-accent)", color: "#0d0d0d", borderLeft: "1px solid var(--theme-border)" }}
        >
          Ara
        </button>
      </form>

      {/* ── Liste ───────────────────────────────────────────────── */}
      {filtrelenmis.length === 0 ? (
        <div
          className="rounded-2xl p-10 text-center text-sm"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)", color: "var(--theme-muted)" }}
        >
          {q ? "Aramanıza uygun tamamlanmış araç bulunamadı." : "Henüz tamamlanmış araç yok."}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtrelenmis.map((grup) => {
            // En son ziyaret (paidAt'e göre sıralı, ilk eleman en yeni)
            const sonZiyaret = grup[0];
            const iscilik = Math.max(0, Number(sonZiyaret.labor ?? 0) - Number(sonZiyaret.discount ?? 0));
            const parcaKari = sonZiyaret.parts.reduce((t, p) => {
              const brut = (Number(p.sellPrice ?? 0) - Number(p.buyPrice ?? 0)) * p.quantity;
              return t + Math.max(0, brut - Number(p.discount ?? 0));
            }, 0);
            const brutKar = iscilik + parcaKari;
            return (
              <TamamlananKart
                key={sonZiyaret.id}
                id={sonZiyaret.id}
                plate={sonZiyaret.plate}
                brand={sonZiyaret.brand}
                model={sonZiyaret.model}
                customerName={sonZiyaret.customerName}
                note={sonZiyaret.note ?? null}
                ustAdi={sonZiyaret.createdBy.role === "ADMIN" ? "Yönetici" : `${sonZiyaret.createdBy.name} Usta`}
                kayitTarihi={sonZiyaret.createdAt.toISOString()}
                odemeTarihi={sonZiyaret.paidAt?.toISOString() ?? null}
                iscilik={iscilik}
                brutKar={brutKar}
                paymentMethod={(sonZiyaret as { paymentMethod?: string | null }).paymentMethod ?? null}
                parts={sonZiyaret.parts.map((p) => ({
                  id: p.id,
                  name: p.name,
                  number: p.number ?? null,
                  quantity: p.quantity,
                  sellPrice: p.sellPrice ? Number(p.sellPrice) : null,
                }))}
                ziyaretSayisi={grup.length}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}