import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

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
          brand: true,
          stockItemId: true,
        },
      },
    },
  });

  // Aktivite logları — tamamlanan araçlarla ilişkili
  const aracIds = araclar.map((a) => a.id);
  const loglar = aracIds.length > 0
    ? await prisma.activityLog.findMany({
        where: {
          businessId: session.businessId,
          entityId: { in: aracIds },
          entity: "Vehicle",
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  // Araç ID'sine göre gruplandırılmış loglar
  const logMap = new Map<string, typeof loglar>();
  for (const log of loglar) {
    if (!log.entityId) continue;
    if (!logMap.has(log.entityId)) logMap.set(log.entityId, []);
    logMap.get(log.entityId)!.push(log);
  }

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
        <div className="flex flex-col gap-4">
          {filtrelenmis.map((arac) => {
            const parcaSatisi = arac.parts.reduce(
              (t, p) => t + Number(p.sellPrice ?? 0) * p.quantity, 0
            );
            const parcaMaliyeti = arac.parts.reduce(
              (t, p) => t + Number(p.buyPrice ?? 0) * p.quantity, 0
            );
            const iscilik = Number(arac.labor ?? 0);
            const toplamFiyat = Number(arac.paidAmount ?? 0);
            const iskonto = Number(arac.discount ?? 0);
            const odenen = Number(arac.collectedAmount ?? 0);
            const netTutar = Math.max(0, toplamFiyat - iskonto);
            const kar = netTutar - parcaMaliyeti;
            const ustAdi = arac.createdBy.role === "ADMIN" ? "Yönetici" : `${arac.createdBy.name} Usta`;
            const aracLoglar = logMap.get(arac.id) ?? [];

            return (
              <div
                key={arac.id}
                className="rounded-2xl overflow-hidden shadow-sm"
                style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
              >
                {/* ── Araç başlığı ──────────────────────────────── */}
                <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black" style={{ color: "var(--theme-text)" }}>
                        {arac.plate}
                      </h2>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-black"
                        style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
                      >
                        ✓ Tamamlandı
                      </span>
                    </div>
                    <p className="text-sm" style={{ color: "var(--theme-muted)" }}>
                      {arac.brand} {arac.model} · {arac.customerName}
                    </p>
                    <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                      {ustAdi} · Kayıt: {tarihSaatYaz(arac.createdAt.toISOString())}
                    </p>
                    {arac.paidAt && (
                      <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                        Ödeme: {tarihSaatYaz(arac.paidAt.toISOString())}
                      </p>
                    )}
                  </div>

                  {/* Finansal özet */}
                  <div className="flex flex-wrap gap-3 text-right">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>İşçilik</p>
                      <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>{para.format(iscilik)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>Parça Satış</p>
                      <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>{para.format(parcaSatisi)}</p>
                    </div>
                    {iskonto > 0 && (
                      <div>
                        <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>İskonto</p>
                        <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>-{para.format(iskonto)}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>Alındı</p>
                      <p className="text-sm font-black" style={{ color: "var(--theme-accent)" }}>{para.format(odenen)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>Kâr</p>
                      <p className="text-sm font-black" style={{ color: kar >= 0 ? "var(--theme-accent)" : "#ef4444" }}>{para.format(kar)}</p>
                    </div>
                  </div>
                </div>

                {/* ── Parçalar ──────────────────────────────────── */}
                {arac.parts.length > 0 && (
                  <div
                    className="px-4 pb-3"
                    style={{ borderTop: "1px solid var(--theme-border)" }}
                  >
                    <p className="py-2 text-[11px] font-black uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
                      Kullanılan Parçalar ({arac.parts.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {arac.parts.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-lg px-2.5 py-1.5 text-xs"
                          style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}
                        >
                          <span className="font-semibold" style={{ color: "var(--theme-text)" }}>{p.name}</span>
                          {p.number && <span style={{ color: "var(--theme-muted)" }}> #{p.number}</span>}
                          {p.quantity > 1 && <span style={{ color: "var(--theme-muted)" }}> ×{p.quantity}</span>}
                          {p.sellPrice != null && (
                            <span style={{ color: "var(--theme-accent)", marginLeft: 4 }}>
                              {para.format(Number(p.sellPrice) * p.quantity)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Aktivite logları ──────────────────────────── */}
                {aracLoglar.length > 0 && (
                  <div
                    className="px-4 pb-4"
                    style={{ borderTop: "1px solid var(--theme-border)" }}
                  >
                    <p className="py-2 text-[11px] font-black uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
                      İşlem Geçmişi ({aracLoglar.length})
                    </p>
                    <ul className="flex flex-col gap-1.5">
                      {aracLoglar.map((log) => (
                        <li key={log.id} className="flex items-start gap-2 text-xs">
                          <span
                            className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black uppercase"
                            style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)" }}
                          >
                            {log.action.replace(/_/g, " ")}
                          </span>
                          <div className="min-w-0 flex-1">
                            {log.detail && (
                              <p className="truncate" style={{ color: "var(--theme-muted)" }}>{log.detail}</p>
                            )}
                            <p className="text-[10px]" style={{ color: "var(--theme-muted)" }}>
                              {log.userName ?? "Sistem"} · {tarihSaatYaz(log.createdAt.toISOString())}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}