import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { formatPara } from "@/lib/para-format";
import EmptyState from "@/components/ui/EmptyState";

const UyariIkon = () => (
  <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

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
    <div
      className="mx-auto flex w-full max-w-4xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-4)" }}
    >
      {/* ── Başlık ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p style={{
            fontSize: "var(--ot-text-label-size)",
            fontWeight: 700,
            letterSpacing: "var(--ot-text-label-spacing)",
            textTransform: "uppercase",
            color: "var(--ot-text-muted)",
          }}>
            Stok
          </p>
          <h1 style={{
            fontSize: "var(--ot-text-display-size)",
            fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
            color: "var(--ot-text-primary)",
            lineHeight: "var(--ot-text-display-lh)",
          }}>
            Düşük Stok Uyarıları
          </h1>
          <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
            {dusukStoklar.length > 0
              ? `${dusukStoklar.length} kalem — adedi 2 veya daha az olan parçalar`
              : "Adedi 2 veya daha az olan parçalar burada listelenir."}
          </p>
        </div>
        <Link
          href="/panel/stok-alim"
          style={{
            borderRadius: "var(--ot-radius-sm)",
            background: "var(--ot-brand)",
            color: "var(--ot-brand-text)",
            padding: "6px 14px",
            fontSize: "var(--ot-text-label-size)",
            fontWeight: 800,
          }}
        >
          + Stok Alımı
        </Link>
      </div>

      {/* ── Liste / Boş Durum ───────────────────────────────────── */}
      <div
        className="overflow-hidden rounded-2xl"
        style={{
          background: "var(--ot-surface-raised)",
          border: "1px solid var(--ot-border-subtle)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        {dusukStoklar.length === 0 ? (
          <EmptyState
            icon={<UyariIkon />}
            title="Şu an düşük stok uyarısı yok."
            description="Tüm parçaların adedi 2'nin üzerinde. Stok azaldıkça buraya listelenir."
          />
        ) : (
          <ul className="flex flex-col divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {dusukStoklar.map((stok) => (
              <li key={stok.id}>
                <Link
                  href={`/panel/stok/${stok.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--ot-surface-sunken)]"
                >
                  {/* Sol: ad + parça no + fiyatlar + tarih */}
                  <div className="flex flex-col" style={{ gap: "2px" }}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span style={{
                        fontSize: "var(--ot-text-body-size)",
                        fontWeight: 700,
                        color: "var(--ot-text-primary)",
                      }}>
                        {stok.name}
                      </span>
                      {stok.brand && (
                        <span style={{
                          fontSize: "10px",
                          fontWeight: 600,
                          background: "var(--ot-surface-overlay)",
                          color: "var(--ot-text-secondary)",
                          border: "1px solid var(--ot-border-subtle)",
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 6px",
                        }}>
                          {stok.brand}
                        </span>
                      )}
                      {stok.partNo && (
                        <span style={{
                          fontSize: "10px",
                          fontWeight: 600,
                          background: "var(--ot-info-subtle)",
                          color: "var(--ot-info)",
                          border: "1px solid var(--ot-info)",
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 6px",
                          fontVariantNumeric: "tabular-nums",
                        }}>
                          #{stok.partNo}
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                      Alış: {formatPara(Number(stok.buyPrice))} · Satış: {formatPara(Number(stok.sellPrice))}
                    </p>
                    <p style={{ fontSize: "11px", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                      Son güncelleme: {tarihSaatYaz(stok.updatedAt)}
                    </p>
                  </div>

                  {/* Sağ: adet rozeti */}
                  <span style={{
                    borderRadius: "999px",
                    padding: "4px 12px",
                    fontSize: "var(--ot-text-label-size)",
                    fontWeight: 800,
                    fontVariantNumeric: "tabular-nums",
                    flexShrink: 0,
                    background: stok.quantity === 0
                      ? "var(--ot-danger-subtle)"
                      : "var(--ot-warning-subtle)",
                    color: stok.quantity === 0
                      ? "var(--ot-danger)"
                      : "var(--ot-warning)",
                    border: `1px solid ${stok.quantity === 0 ? "var(--ot-danger)" : "var(--ot-warning)"}`,
                  }}>
                    {stok.quantity === 0 ? "Tükendi" : `${stok.quantity} adet kaldı`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}