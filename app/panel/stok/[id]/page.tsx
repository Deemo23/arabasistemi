import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { formatPara } from "@/lib/para-format";
import { StokSilButton } from "../stok-form";
import StokGuncelleForm from "./stok-guncelle-form";

export default async function StokDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await verifyAdmin();
  const { id } = await params;

  const [stok, tedarikciler] = await Promise.all([
    prisma.stockItem.findFirst({
      where: { id, businessId: session.businessId },
    }),
    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!stok) notFound();

  const purchases = await prisma.stockPurchase.findMany({
    where: { stockItemId: stok.id, businessId: session.businessId },
    orderBy: { purchasedAt: "desc" },
    take: 20,
  });

  const toplamDeger = Number(stok.buyPrice) * stok.quantity;

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      <Link
        href="/panel/stok"
        style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
        className="hover:underline"
      >
        ← Stok listesine dön
      </Link>

      {/* Başlık + durum */}
      <div
        className="rounded-2xl p-5"
        style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1
              style={{
                fontSize: "var(--ot-text-display-size)",
                fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
                color: "var(--ot-text-primary)",
                lineHeight: "var(--ot-text-display-lh)",
              }}
            >
              {stok.name}
            </h1>
            <div className="mt-1 flex flex-wrap gap-2">
              {stok.brand && (
                <span
                  style={{
                    fontSize: "10px", fontWeight: 700,
                    background: "var(--ot-surface-sunken)", color: "var(--ot-text-secondary)",
                    border: "1px solid var(--ot-border-subtle)", borderRadius: "var(--ot-radius-sm)",
                    padding: "2px 8px",
                  }}
                >
                  {stok.brand}
                </span>
              )}
              {stok.supplier && (
                <span
                  style={{
                    fontSize: "10px", fontWeight: 600,
                    color: "var(--ot-text-muted)",
                  }}
                >
                  Tedarikçi: {stok.supplier}
                </span>
              )}
            </div>
            <p style={{ marginTop: "var(--ot-space-2)", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
              Stok değeri: {formatPara(toplamDeger)} · Oluşturulma: {tarihSaatYaz(stok.createdAt)} · Güncelleme: {tarihSaatYaz(stok.updatedAt)}
            </p>
          </div>
          {stok.quantity <= 2 && (
            <span
              style={{
                fontSize: "10px", fontWeight: 700,
                background: "var(--ot-warning-subtle)", color: "var(--ot-warning)",
                border: "1px solid var(--ot-warning)", borderRadius: "var(--ot-radius-sm)",
                padding: "4px 10px", whiteSpace: "nowrap",
              }}
            >
              Düşük stok
            </span>
          )}
        </div>
      </div>

      {/* Güncelleme formu */}
      <div
        className="rounded-2xl p-5"
        style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
      >
        <p
          className="mb-4"
          style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}
        >
          Stok Bilgileri
        </p>
        <StokGuncelleForm
          stokId={stok.id}
          name={stok.name}
          brand={stok.brand ?? ""}
          partNo={stok.partNo ?? ""}
          buyPrice={Number(stok.buyPrice)}
          sellPrice={Number(stok.sellPrice)}
          quantity={stok.quantity}
          supplierId={stok.supplierId ?? ""}
          note={stok.note ?? ""}
          tedarikciler={tedarikciler}
        />
      </div>

      {/* Alım geçmişi */}
      {purchases.length > 0 && (
        <div
          className="overflow-hidden rounded-2xl"
          style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", boxShadow: "var(--ot-shadow-sm)" }}
        >
          <div
            className="px-5 py-4"
            style={{ borderBottom: "1px solid var(--ot-border-subtle)" }}
          >
            <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, letterSpacing: "var(--ot-text-label-spacing)", textTransform: "uppercase", color: "var(--ot-text-muted)" }}>
              Alım Geçmişi
            </p>
          </div>
          <ul className="divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {purchases.map((alim) => (
              <li
                key={alim.id}
                className="flex flex-wrap items-start justify-between gap-2 px-5 py-3"
              >
                <div>
                  <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600, color: "var(--ot-text-primary)", fontVariantNumeric: "tabular-nums" }}>
                    {alim.quantity} adet · {formatPara(Number(alim.buyPrice))} alış
                  </p>
                  <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
                    {[alim.brand, alim.supplier].filter(Boolean).join(" · ")}
                    {alim.invoiceNo ? ` · Fatura: ${alim.invoiceNo}` : ""}
                  </p>
                </div>
                <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                  {tarihSaatYaz(alim.purchasedAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tehlikeli alan */}
      <div
        className="rounded-2xl p-5"
        style={{ border: "1px solid var(--ot-danger)", background: "var(--ot-danger-subtle)" }}
      >
        <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: "var(--ot-danger)", marginBottom: "var(--ot-space-1)" }}>
          Tehlikeli Alan
        </p>
        <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-secondary)", marginBottom: "var(--ot-space-3)" }}>
          Bu stok kalemini silerseniz listeden kalkar. Araçlara eklenmiş parçalar silinmez.
        </p>
        <StokSilButton stokId={stok.id} />
      </div>
    </div>
  );
}