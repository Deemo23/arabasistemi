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
        },
      },
    },
  });

  // Arama filtresi
  const aramaKelimesi = q.trim().toLocaleLowerCase("tr-TR");
  const filtrelenmis = aramaKelimesi
    ? araclar.filter((a) =>
        [a.plate, a.brand, a.model, a.customerName,
          a.createdBy.role === "ADMIN" ? "Yönetici" : a.createdBy.name]
          .join(" ")
          .toLocaleLowerCase("tr-TR")
          .includes(aramaKelimesi)
      )
    : araclar;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* ── Başlık ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Araç İşleri</p>
          <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Tamamlanan Araçlar</h1>
          <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
            Ödemesi alınmış ve kapatılmış {araclar.length} araç
          </p>
        </div>
      </div>

      {/* ── Arama ───────────────────────────────────────────────── */}
      <form method="get" className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Plaka, müşteri, marka veya usta ara..."
          className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
        />
        <button
          type="submit"
          className="rounded-xl px-4 py-2 text-sm font-bold transition hover:opacity-80"
          style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
        >
          Ara
        </button>
        {q && (
          <Link
            href="/panel/tamamlanan-araclar"
            className="rounded-xl px-3 py-2 text-sm font-bold transition hover:opacity-80"
            style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-muted)" }}
          >
            ✕
          </Link>
        )}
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
          {filtrelenmis.map((arac) => {
            const iscilikHam = Number(arac.labor ?? 0);
            const iskonto = Number(arac.discount ?? 0);
            // İskonto işçilikten düşülür
            const iscilikNet = Math.max(0, iscilikHam - iskonto);
            // Parça satış toplamı
            const parcaSatisi = arac.parts.reduce(
              (t, p) => t + Number(p.sellPrice ?? 0) * p.quantity, 0
            );
            // Brüt kâr = net işçilik + parça satış
            const brutKar = iscilikNet + parcaSatisi;

            return (
              <TamamlananKart
                key={arac.id}
                id={arac.id}
                plate={arac.plate}
                brand={arac.brand}
                model={arac.model}
                customerName={arac.customerName}
                ustAdi={arac.createdBy.role === "ADMIN" ? "Yönetici" : `${arac.createdBy.name} Usta`}
                kayitTarihi={arac.createdAt.toISOString()}
                odemeTarihi={arac.paidAt?.toISOString() ?? null}
                iscilik={iscilikNet}
                brutKar={brutKar}
                parts={arac.parts.map((p) => ({
                  id: p.id,
                  name: p.name,
                  number: p.number,
                  quantity: p.quantity,
                  sellPrice: p.sellPrice != null ? Number(p.sellPrice) : null,
                }))}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}