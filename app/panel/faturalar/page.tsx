import { verifyAdmin } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import FaturaForm from "./fatura-form";
import FaturaListesi from "./fatura-listesi";

export default async function FaturalarPage() {
  const session = await verifyAdmin();

  const faturalar = await prisma.invoice.findMany({
    where: { businessId: session.businessId },
    select: {
      id: true,
      invoiceNo: true,
      issuer: true,
      date: true,
      note: true,
      items: {
        select: { id: true, description: true, amount: true },
      },
    },
    orderBy: { date: "desc" },
  });

  const toplamGider = faturalar.reduce(
    (t, f) => t + f.items.reduce((s, i) => s + Number(i.amount), 0),
    0
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Başlık */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Finans</p>
          <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Faturalar</h1>
          <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
            Gider faturalarını kaydet — toplam Cari Ekstre'de gider olarak yansır
          </p>
        </div>
        <div
          className="rounded-2xl px-5 py-3 text-right"
          style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
        >
          <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--theme-muted)" }}>
            Toplam Gider
          </p>
          <p className="text-2xl font-black" style={{ color: "#ef4444" }}>
            {new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(toplamGider)}
          </p>
          <p className="text-[10px]" style={{ color: "var(--theme-muted)" }}>{faturalar.length} fatura</p>
        </div>
      </div>

      {/* Yeni fatura formu */}
      <div
        className="rounded-2xl p-5"
        style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
      >
        <h2 className="mb-4 text-sm font-black uppercase tracking-wide" style={{ color: "var(--theme-text)" }}>
          Yeni Fatura
        </h2>
        <FaturaForm />
      </div>

      {/* Fatura listesi */}
      <FaturaListesi
        faturalar={faturalar.map((f) => ({
          id: f.id,
          invoiceNo: f.invoiceNo,
          issuer: f.issuer,
          date: f.date.toISOString(),
          note: f.note,
          items: f.items.map((i) => ({
            id: i.id,
            description: i.description,
            amount: Number(i.amount),
          })),
        }))}
      />
    </div>
  );
}