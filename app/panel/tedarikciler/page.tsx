import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatPara } from "@/lib/para-format";
import TedarikciEkleForm from "./tedarikci-ekle-form";

export default async function TedarikcilerPage() {
  const session = await verifyAdmin();

  const tedarikciler = await prisma.supplier.findMany({
    where: { businessId: session.businessId },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { stockPurchases: true } },
      stockPurchases: { select: { buyPrice: true, quantity: true } },
      parts: {
        // stockItemId null (stoktan gelmemiş) VE supplierId dolu (tedarikçi hâlâ bağlı)
        // stockItemId dolu olanlar stokAlimBorcu'nda zaten sayılır — çift borç engeli
        where: { stockItemId: null, supplierId: { not: null }, buyPrice: { not: null } },
        select: { buyPrice: true, quantity: true },
      },
      supplierPayments: { select: { amount: true } },
    },
  });

  const tedarikcilerBorclu = tedarikciler
    .map((t) => {
      const stokAlimBorcu = t.stockPurchases.reduce((acc, a) => acc + Number(a.buyPrice) * a.quantity, 0);
      const stokDisiBorc  = t.parts.reduce((acc, p) => acc + Number(p.buyPrice ?? 0) * p.quantity, 0);
      const toplamOdeme   = t.supplierPayments.reduce((acc, o) => acc + Number(o.amount), 0);
      return { ...t, netBorc: stokAlimBorcu + stokDisiBorc - toplamOdeme };
    })
    .sort((a, b) => b.netBorc - a.netBorc);

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık + Ekle */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
            Stok
          </p>
          <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
            Tedarikçiler
          </h1>
          <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
            Stok alımlarında kullanmak üzere tedarikçi kaydedin.
          </p>
        </div>
        <TedarikciEkleForm />
      </div>

      {/* Liste */}
      <div
        className="overflow-hidden rounded-2xl"
        style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
      >
        {tedarikcilerBorclu.length === 0 ? (
          <div className="p-8 text-center" style={{ color: "var(--ot-text-muted)" }}>
            <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2} style={{ margin: "0 auto 12px" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600, color: "var(--ot-text-secondary)", marginBottom: "4px" }}>
              Henüz tedarikçi kaydedilmemiş.
            </p>
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
              Stok alımlarında kullanmak için tedarikçi ekleyin.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {tedarikcilerBorclu.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/panel/tedarikciler/${t.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-opacity hover:opacity-80"
                  style={{ color: "inherit" }}
                >
                  <div className="min-w-0 flex-1">
                    <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-text-primary)" }}>
                      {t.name}
                    </p>
                    <p className="truncate" style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
                      {[t.phone, t.email].filter(Boolean).join(" · ") || "İletişim bilgisi yok"}
                    </p>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
                      {t._count.stockPurchases} stok alımı
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <p
                      style={{
                        fontSize: "var(--ot-text-body-size)",
                        fontWeight: 800,
                        fontVariantNumeric: "tabular-nums",
                        color: t.netBorc > 0
                          ? "var(--ot-danger)"
                          : t.netBorc < 0
                          ? "var(--ot-brand)"
                          : "var(--ot-success)",
                      }}
                    >
                      {t.netBorc > 0
                        ? formatPara(t.netBorc)
                        : t.netBorc < 0
                        ? formatPara(Math.abs(t.netBorc))
                        : "✓ Borç yok"}
                    </p>
                    {t.netBorc > 0 && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 6px",
                          background: "var(--ot-danger-subtle)",
                          color: "var(--ot-danger)",
                        }}
                      >
                        borç
                      </span>
                    )}
                    {t.netBorc < 0 && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 6px",
                          background: "color-mix(in srgb, var(--ot-brand) 12%, transparent)",
                          color: "var(--ot-brand)",
                        }}
                      >
                        alacak
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}