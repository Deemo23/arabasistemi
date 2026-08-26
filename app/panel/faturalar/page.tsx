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

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col"
      data-density="compact"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık */}
      <div
        style={{
          borderRadius: "var(--ot-radius-md)",
          padding: "var(--ot-space-4) var(--ot-space-4)",
          background: "var(--ot-surface-raised)",
          border: "1px solid var(--ot-border-subtle)",
          borderLeft: "3px solid var(--ot-danger)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <p style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 600, color: "var(--ot-text-muted)" }}>Finans</p>
        <h1 style={{ fontSize: "var(--ot-text-display-size)", fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"], color: "var(--ot-text-primary)", lineHeight: "var(--ot-text-display-lh)" }}>
          Faturalar
        </h1>
        <p style={{ marginTop: "var(--ot-space-1)", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          Gider faturalarını kaydet — toplam Cari Ekstre&apos;de gider olarak yansır
        </p>
      </div>

      {/* Yeni fatura formu */}
      <div
        style={{
          borderRadius: "var(--ot-radius-md)",
          padding: "var(--ot-space-6)",
          background: "var(--ot-surface-raised)",
          border: "1px solid var(--ot-border-subtle)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <p
          style={{
            marginBottom: "var(--ot-space-4)",
            fontSize: "var(--ot-text-label-size)",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "var(--ot-text-label-spacing)",
            color: "var(--ot-text-primary)",
          }}
        >
          Yeni Fatura
        </p>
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