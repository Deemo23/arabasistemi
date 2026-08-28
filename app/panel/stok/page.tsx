import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { tarihSaatYaz } from "@/lib/tarih";
import { formatPara } from "@/lib/para-format";
import StokArama from "./stok-arama";

export default async function StokPage() {
  const session = await verifyAdmin();

  const [stoklar, tedarikciler] = await Promise.all([
    prisma.stockItem.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      where: { businessId: session.businessId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const stokDegeri = stoklar.reduce(
    (toplam, stok) => toplam + Number(stok.buyPrice) * stok.quantity,
    0
  );
  const toplamAdet = stoklar.reduce((t, s) => t + s.quantity, 0);
  const benzersizUrun = new Set(stoklar.map((s) => s.name)).size;

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık şeridi */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p
            style={{
              fontSize: "var(--ot-text-label-size)",
              fontWeight: 700,
              letterSpacing: "var(--ot-text-label-spacing)",
              textTransform: "uppercase",
              color: "var(--ot-text-muted)",
            }}
          >
            Stok
          </p>
          <h1
            style={{
              fontSize: "var(--ot-text-display-size)",
              fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
              color: "var(--ot-text-primary)",
              lineHeight: "var(--ot-text-display-lh)",
            }}
          >
            Stok Listesi
          </h1>
          <p style={{ marginTop: "var(--ot-space-1)", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
            {benzersizUrun} ürün · {stoklar.length} varyant · {toplamAdet} adet · Değer: {formatPara(stokDegeri)}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/panel/tedarikciler"
            style={{
              borderRadius: "var(--ot-radius-sm)",
              border: "1px solid var(--ot-border-strong)",
              padding: "6px 14px",
              fontSize: "var(--ot-text-label-size)",
              fontWeight: 700,
              color: "var(--ot-text-secondary)",
              background: "transparent",
            }}
          >
            Tedarikçiler
          </Link>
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
      </div>

      <StokArama
        stoklar={stoklar.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          partNo: s.partNo,
          supplier: s.supplier,
          supplierId: s.supplierId,
          buyPrice: Number(s.buyPrice),
          sellPrice: Number(s.sellPrice),
          quantity: s.quantity,
          updatedAt: tarihSaatYaz(s.updatedAt),
        }))}
        tedarikciler={tedarikciler}
      />
    </div>
  );
}