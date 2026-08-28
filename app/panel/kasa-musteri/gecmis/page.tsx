import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatPara } from "@/lib/para-format";
import KasaGecmisIstemci from "./kasa-gecmis-istemci";

export default async function KasaGecmisPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await verifyAdmin();
  const { q = "" } = await searchParams;

  const satislar = await prisma.cashSale.findMany({
    where: { businessId: session.businessId },
    orderBy: { createdAt: "desc" },
  });

  const satislarSer = satislar.map((s) => ({
    id: s.id,
    customerName: s.customerName,
    description: s.description,
    amount: Number(s.amount),
    paymentMethod: s.paymentMethod,
    createdAt: s.createdAt.toISOString(),
  }));

  const toplamTahsilat = satislarSer.reduce((t, s) => t + s.amount, 0);

  return (
    <div
      className="mx-auto flex w-full max-w-2xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık */}
      <div>
        <Link
          href="/panel/kasa-musteri"
          style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, color: "var(--ot-brand)" }}
          className="hover:underline"
        >
          ← Kasa Müşterisi
        </Link>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <h1
            style={{
              fontSize: "var(--ot-text-display-size)",
              fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
              color: "var(--ot-text-primary)",
              lineHeight: "var(--ot-text-display-lh)",
            }}
          >
            Kasa Geçmişi
          </h1>
          <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
            {satislar.length} işlem · Toplam:{" "}
            <span style={{ fontWeight: 800, color: "var(--ot-brand)", fontVariantNumeric: "tabular-nums" }}>
              {formatPara(toplamTahsilat)}
            </span>
          </p>
        </div>
      </div>

      <KasaGecmisIstemci satislar={satislarSer} initialQ={q} />
    </div>
  );
}