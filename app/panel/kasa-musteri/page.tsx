import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import KasaForm from "./kasa-form";

export default async function KasaMusteriPage() {
  await verifyAdmin();

  return (
    <div
      className="mx-auto flex w-full max-w-xl flex-col"
      style={{ gap: "var(--ot-space-6)" }}
    >
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            Finans
          </p>
          <h1
            style={{
              fontSize: "var(--ot-text-display-size)",
              fontWeight: "var(--ot-text-display-weight)" as React.CSSProperties["fontWeight"],
              color: "var(--ot-text-primary)",
              lineHeight: "var(--ot-text-display-lh)",
            }}
          >
            Kasa Müşterisi
          </h1>
          <p style={{ marginTop: "2px", fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
            Hızlı nakit veya havale tahsilatı
          </p>
        </div>
        <Link
          href="/panel/kasa-musteri/gecmis"
          style={{
            borderRadius: "var(--ot-radius-sm)",
            border: "1px solid var(--ot-border-strong)",
            background: "transparent",
            color: "var(--ot-text-secondary)",
            padding: "8px 16px",
            fontSize: "var(--ot-text-label-size)",
            fontWeight: 700,
          }}
          className="hover:opacity-80 transition-opacity"
        >
          Geçmiş →
        </Link>
      </div>

      {/* Form kartı */}
      <div
        className="rounded-2xl p-5"
        style={{
          background: "var(--ot-surface-raised)",
          border: "1px solid var(--ot-border-subtle)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        <KasaForm />
      </div>
    </div>
  );
}