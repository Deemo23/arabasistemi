import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/panel/kasa-musteri" className="text-xs font-bold hover:opacity-70" style={{ color: "var(--theme-accent)" }}>
            ← Kasa Müşterisi
          </Link>
          <h1 className="mt-1 text-xl font-black" style={{ color: "var(--theme-text)" }}>Kasa Geçmişi</h1>
          <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
            {satislar.length} işlem · Toplam:{" "}
            <span style={{ color: "var(--theme-accent)", fontWeight: 700 }}>
              {new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(toplamTahsilat)}
            </span>
          </p>
        </div>
      </div>

      <KasaGecmisIstemci satislar={satislarSer} initialQ={q} />
    </div>
  );
}