import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { formatPara } from "@/lib/para-format";
import StokAlimForm from "./stok-alim-form";

export default async function StokAlimPage() {
  const session = await verifyAdmin();
  const [mevcutStoklar, tedarikciler, alimlar] = await Promise.all([
    prisma.stockItem.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, brand: true, partNo: true, quantity: true },
    }),
    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, phone: true },
    }),
    prisma.stockPurchase.findMany({
      where: { businessId: session.businessId },
      orderBy: { purchasedAt: "desc" },
      take: 30,
      include: {
        supplierRel: { select: { id: true, name: true } },
        stockItem: { select: { partNo: true } },
      },
    }),
  ]);

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık */}
      <div>
        <Link
          href="/panel/stok"
          style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
          className="hover:underline"
        >
          ← Stok listesine dön
        </Link>
        <h1
          style={{
            marginTop: "var(--ot-space-1)",
            fontSize: "var(--ot-text-display-size)",
            fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
            color: "var(--ot-text-primary)",
            lineHeight: "var(--ot-text-display-lh)",
          }}
        >
          Stok Alımı
        </h1>
        <p style={{ marginTop: "var(--ot-space-1)", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          Satın alınan ürünü tarih, marka, tedarikçi ve fatura bilgisiyle kaydedin.
        </p>
      </div>

      {/* Form */}
      <StokAlimForm
        mevcutStoklar={mevcutStoklar.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          partNo: s.partNo,
          quantity: s.quantity,
        }))}
        tedarikciler={tedarikciler}
      />

      {/* Son alımlar */}
      <div
        className="overflow-hidden rounded-2xl"
        style={{
          border: "1px solid var(--ot-border-subtle)",
          background: "var(--ot-surface-raised)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--ot-border-subtle)" }}
        >
          <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
            Son alımlar
          </p>
          <span
            style={{
              fontSize: "10px", fontWeight: 700,
              background: "var(--ot-surface-overlay)", color: "var(--ot-text-muted)",
              border: "1px solid var(--ot-border-subtle)", borderRadius: "var(--ot-radius-sm)",
              padding: "2px 8px",
            }}
          >
            {alimlar.length} kayıt
          </span>
        </div>

        {alimlar.length === 0 ? (
          <p
            className="p-8 text-center"
            style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-muted)" }}
          >
            Henüz alım kaydı yok.
          </p>
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {alimlar.map((alim) => (
              <li
                key={alim.id}
                className="flex flex-wrap items-start justify-between gap-2 px-5 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600, color: "var(--ot-text-primary)" }}>
                      {alim.name}
                    </span>
                    {alim.stockItem?.partNo && (
                      <span
                        style={{
                          fontSize: "10px", fontWeight: 600, fontFamily: "monospace",
                          background: "var(--ot-info-subtle)", color: "var(--ot-info)",
                          border: "1px solid var(--ot-info)", borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 5px",
                        }}
                      >
                        #{alim.stockItem.partNo}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)", marginTop: "2px", fontVariantNumeric: "tabular-nums" }}>
                    {alim.quantity} adet · {formatPara(Number(alim.buyPrice))} alış · {formatPara(Number(alim.sellPrice))} satış
                  </p>
                  <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", marginTop: "1px" }}>
                    {[
                      alim.brand,
                      alim.supplierRel?.name ?? alim.supplier,
                      alim.invoiceNo ? `Fatura: ${alim.invoiceNo}` : null,
                    ].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  {tarihSaatYaz(alim.purchasedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}