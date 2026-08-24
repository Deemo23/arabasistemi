import Link from "next/link";
import { verifyAdmin } from "@/lib/dal";
import KasaForm from "./kasa-form";

export default async function KasaMusteriPage() {
  await verifyAdmin();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold" style={{ color: "var(--theme-muted)" }}>Finans</p>
          <h1 className="text-xl font-black" style={{ color: "var(--theme-text)" }}>Kasa Müşterisi</h1>
          <p className="mt-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
            Hızlı nakit veya havale tahsilatı
          </p>
        </div>
        <Link
          href="/panel/kasa-musteri/gecmis"
          className="rounded-xl px-4 py-2 text-sm font-bold transition hover:opacity-80"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
        >
          Geçmiş →
        </Link>
      </div>

      {/* Form */}
      <div
        className="rounded-2xl p-5"
        style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
      >
        <KasaForm />
      </div>
    </div>
  );
}