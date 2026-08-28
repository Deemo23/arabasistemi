import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import TedarikciDetayIstemci from "./tedarikci-detay-istemci";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export default async function TedarikciDetayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await verifyAdmin();
  const { id } = await params;

  const tedarikci = await prisma.supplier.findFirst({
    where: { id, businessId: session.businessId },
    include: {
      stockPurchases: {
        orderBy: { purchasedAt: "desc" },
      },
      parts: {
        // stockItemId null (stoktan gelmemiş) VE supplierId dolu (tedarikçi hâlâ bağlı)
        // stockItemId dolu olanlar stokAlimBorcu'nda zaten sayılır — çift borç engeli
        where: { stockItemId: null, supplierId: { not: null }, buyPrice: { not: null } },
        include: {
          vehicle: { select: { id: true, plate: true, paidAt: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      supplierPayments: {
        orderBy: { createdAt: "desc" },
        include: {
          vehicle: { select: { id: true, plate: true } },
        },
      },
    },
  });

  if (!tedarikci) notFound();

  // Borç hesapları
  const stokAlimBorcu = tedarikci.stockPurchases.reduce(
    (t, a) => t + Number(a.buyPrice) * a.quantity,
    0
  );
  const stokDisiBorc = tedarikci.parts.reduce(
    (t, p) => t + Number(p.buyPrice ?? 0) * p.quantity,
    0
  );
  const toplamOdeme = tedarikci.supplierPayments.reduce(
    (t, o) => t + Number(o.amount),
    0
  );
  const toplamBorc = stokAlimBorcu + stokDisiBorc - toplamOdeme;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/panel/tedarikciler"
        className="text-xs font-semibold hover:underline"
        style={{ color: "var(--theme-accent)" }}
      >
        ← Tedarikçilere dön
      </Link>


      {/* Sekmeli geçmiş + Borç Öde */}
      <TedarikciDetayIstemci
        tedarikciId={tedarikci.id}
        tedarikci={{
          id: tedarikci.id,
          name: tedarikci.name,
          phone: tedarikci.phone,
          email: tedarikci.email,
          address: tedarikci.address,
          note: tedarikci.note,
        }}
        stokAlimlari={tedarikci.stockPurchases.map((a) => ({
          id: a.id,
          name: a.name,
          brand: a.brand,
          quantity: a.quantity,
          buyPrice: Number(a.buyPrice),
          invoiceNo: a.invoiceNo,
          purchasedAt: a.purchasedAt.toISOString(),
        }))}
        stokDisiParcalar={tedarikci.parts.map((p) => ({
          id: p.id,
          name: p.name,
          quantity: p.quantity,
          buyPrice: Number(p.buyPrice ?? 0),
          vehiclePlate: p.vehicle?.plate ?? null,
          vehicleId: p.vehicle?.id ?? null,
          vehiclePaidAt: p.vehicle?.paidAt?.toISOString() ?? null,
          createdAt: p.createdAt.toISOString(),
        }))}
        odemeler={tedarikci.supplierPayments.map((o) => ({
          id: o.id,
          amount: Number(o.amount),
          type: o.type,
          note: o.note,
          vehicleId: o.vehicle?.id ?? null,
          vehiclePlate: o.vehicle?.plate ?? null,
          createdAt: o.createdAt.toISOString(),
        }))}
      />

      {/* Borç özeti — en altta */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          className="flex flex-col gap-1 rounded-2xl p-4"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
            Net Borç
          </p>
          <p className="text-xl font-black" style={{ color: toplamBorc > 0 ? "#ef4444" : "#22c55e" }}>
            {para.format(toplamBorc)}
          </p>
          {toplamBorc <= 0 && (
            <p className="text-[10px] font-semibold" style={{ color: "#22c55e" }}>✓ Borç yok</p>
          )}
        </div>
        <div
          className="flex flex-col gap-1 rounded-2xl p-4"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Stok Alımı</p>
          <p className="text-lg font-black" style={{ color: "var(--theme-text)" }}>{para.format(stokAlimBorcu)}</p>
          <p className="text-[10px]" style={{ color: "var(--theme-muted)" }}>{tedarikci.stockPurchases.length} kayıt</p>
        </div>
        <div
          className="flex flex-col gap-1 rounded-2xl p-4"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Stok Dışı Parça</p>
          <p className="text-lg font-black" style={{ color: "var(--theme-text)" }}>{para.format(stokDisiBorc)}</p>
          <p className="text-[10px]" style={{ color: "var(--theme-muted)" }}>{tedarikci.parts.length} parça</p>
        </div>
        <div
          className="flex flex-col gap-1 rounded-2xl p-4"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}
        >
          <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>Toplam Ödeme</p>
          <p className="text-lg font-black" style={{ color: "#22c55e" }}>{para.format(toplamOdeme)}</p>
          <p className="text-[10px]" style={{ color: "var(--theme-muted)" }}>{tedarikci.supplierPayments.length} ödeme</p>
        </div>
      </div>

    </div>
  );
}