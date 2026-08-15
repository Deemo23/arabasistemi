"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { tarihSaatYaz } from "@/lib/tarih";

type Arac = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  pricedAt: string | null;
  price: number | null;
  labor: number | null;
  paidAmount: number | null;
  discount: number | null;
  collectedAmount: number | null;
  ustAdi: string;
};

type Sekme = "beklemede" | "fiyatlandirma" | "odeme";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const SEKMELER: { key: Sekme; etiket: string }[] = [
  { key: "beklemede", etiket: "Beklemede" },
  { key: "fiyatlandirma", etiket: "Fiyatlandırma" },
  { key: "odeme", etiket: "Ödeme" },
];

export default function AraclarSekmeler({
  aktifSekme,
  aramaBaslangic,
  beklemede,
  fiyatlandirma,
  odeme,
}: {
  aktifSekme: Sekme;
  aramaBaslangic: string;
  beklemede: Arac[];
  fiyatlandirma: Arac[];
  odeme: Arac[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [arama, setArama] = useState(aramaBaslangic);
  // Ödeme filtresi: null = hepsi, "kismi" = kısmen ödenmiş, "odenmemis" = hiç ödeme yok
  const [odemeFiltre, setOdemeFiltre] = useState<"kismi" | "odenmemis" | null>(null);

  const listeler: Record<Sekme, Arac[]> = { beklemede, fiyatlandirma, odeme };

  const aktifListe = useMemo(() => {
    let liste = listeler[aktifSekme];
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    if (q) {
      liste = liste.filter((a) =>
        [a.plate, a.brand, a.model, a.customerName, a.ustAdi]
          .join(" ")
          .toLocaleLowerCase("tr-TR")
          .includes(q)
      );
    }
    // Ödeme sekmesinde ekstra filtre
    if (aktifSekme === "odeme" && odemeFiltre) {
      liste = liste.filter((a) => {
        const netTutar = Math.max(0, (a.paidAmount ?? 0) - (a.discount ?? 0));
        const toplanan = a.collectedAmount ?? 0;
        if (odemeFiltre === "kismi") return toplanan > 0 && toplanan < netTutar;
        if (odemeFiltre === "odenmemis") return toplanan === 0;
        return true;
      });
    }
    return liste;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktifSekme, arama, beklemede, fiyatlandirma, odeme, odemeFiltre]);

  function sekmeyiDegistir(sekme: Sekme) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sekme", sekme);
    if (arama) params.set("q", arama);
    else params.delete("q");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <>
      <div
        className="overflow-hidden rounded-2xl shadow-sm"
        style={{
          background: "var(--theme-surface)",
          border: "1px solid var(--theme-border)",
        }}
      >
        {/* ── Sekme çubukları ────────────────────────────────────── */}
        <div
          className="flex"
          style={{ borderBottom: "1px solid var(--theme-border)" }}
        >
          {SEKMELER.map((s) => {
            const aktif = aktifSekme === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => sekmeyiDegistir(s.key)}
                className="flex flex-1 flex-col items-center gap-0.5 px-4 py-3 text-sm transition-colors"
                style={
                  aktif
                    ? {
                        borderBottom: "2px solid var(--theme-accent)",
                        color: "var(--theme-accent)",
                        fontWeight: 900,
                        background: "var(--theme-accent-soft)",
                      }
                    : {
                        color: "var(--theme-muted)",
                        borderBottom: "2px solid transparent",
                        background: "transparent",
                      }
                }
              >
                <span>{s.etiket}</span>
                <span className="text-xs font-normal opacity-70">
                  {listeler[s.key].length} araç
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Arama ──────────────────────────────────────────────── */}
        <div
          className="flex flex-wrap items-center gap-2 px-3 py-2"
          style={{ borderBottom: "1px solid var(--theme-border)" }}
        >
          <input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Plaka, müşteri, marka veya usta ara..."
            className="min-w-0 flex-1 rounded-xl px-3 py-2 text-sm outline-none"
            style={{
              border: "1px solid var(--theme-border)",
              background: "var(--theme-surface-soft)",
              color: "var(--theme-text)",
            }}
          />

          {/* Ödeme sekmesine özel filtre butonları */}
          {aktifSekme === "odeme" && (
            <>
              <button
                type="button"
                onClick={() => setOdemeFiltre(odemeFiltre === "kismi" ? null : "kismi")}
                className="shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition hover:opacity-80"
                style={
                  odemeFiltre === "kismi"
                    ? { background: "#ef4444", color: "#fff", border: "1px solid #ef4444" }
                    : { background: "var(--theme-surface-soft)", color: "var(--theme-muted)", border: "1px solid var(--theme-border)" }
                }
              >
                Kısmen Ödenmiş
              </button>
              <button
                type="button"
                onClick={() => setOdemeFiltre(odemeFiltre === "odenmemis" ? null : "odenmemis")}
                className="shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition hover:opacity-80"
                style={
                  odemeFiltre === "odenmemis"
                    ? { background: "var(--theme-accent)", color: "#0d0d0d", border: "1px solid var(--theme-accent)" }
                    : { background: "var(--theme-surface-soft)", color: "var(--theme-muted)", border: "1px solid var(--theme-border)" }
                }
              >
                Ödenmemiş
              </button>
            </>
          )}
        </div>

        {/* ── Liste ──────────────────────────────────────────────── */}
        {aktifListe.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--theme-muted)" }}>
            {arama
              ? "Aramanıza uygun araç bulunamadı."
              : aktifSekme === "beklemede"
                ? "Şu an bekleyen araç yok."
                : aktifSekme === "fiyatlandirma"
                  ? "Fiyatlandırma bekleyen araç yok."
                  : "Ödeme bekleyen araç yok."}
          </div>
        ) : (
          <ul>
            {aktifListe.map((arac) => (
              <li
                key={arac.id}
                style={{ borderBottom: "1px solid var(--theme-border)" }}
                className="last:border-0"
              >
                <Link
                  href={`/panel/araclar/${arac.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors"
                  style={{ color: "inherit" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background =
                      "var(--theme-surface-soft)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                  }}
                >
                  <div>
                    <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>
                      {arac.plate}
                    </p>
                    <p className="text-xs" style={{ color: "var(--theme-muted)" }}>
                      {arac.brand} {arac.model} · {arac.customerName}
                    </p>
                    <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>
                      {arac.ustAdi} · {tarihSaatYaz(arac.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {aktifSekme === "beklemede" && (
                      <span
                        className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={{
                          background: "var(--theme-surface-soft)",
                          color: "var(--theme-muted)",
                          border: "1px solid var(--theme-border)",
                        }}
                      >
                        Devam ediyor
                      </span>
                    )}
                    {aktifSekme === "fiyatlandirma" && (
                      <>
                        <span
                          className="rounded-full px-2.5 py-1 text-[11px] font-black"
                          style={{
                            background: "var(--theme-accent)",
                            color: "#0d0d0d",
                          }}
                        >
                          Fiyat girin
                        </span>
                        {arac.finishedAt && (
                          <span className="text-[11px]" style={{ color: "var(--theme-muted)" }}>
                            Bitirildi: {tarihSaatYaz(arac.finishedAt)}
                          </span>
                        )}
                      </>
                    )}
                    {aktifSekme === "odeme" && (() => {
                      const netTutar = Math.max(0, (arac.paidAmount ?? 0) - (arac.discount ?? 0));
                      const toplanan = arac.collectedAmount ?? 0;
                      const kismiOdeme = toplanan > 0 && toplanan < netTutar;
                      const kalan = Math.max(0, netTutar - toplanan);
                      return (
                        <>
                          {kismiOdeme ? (
                            <span
                              className="rounded-full px-2.5 py-1 text-[11px] font-black"
                              style={{ background: "rgba(239,68,68,0.12)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}
                            >
                              ⚠ Eksik ödeme — {para.format(kalan)} kalan
                            </span>
                          ) : (
                            <span
                              className="rounded-full px-2.5 py-1 text-[11px] font-black"
                              style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)", border: "1px solid var(--theme-accent)" }}
                            >
                              Ödeme bekliyor
                            </span>
                          )}
                          {netTutar > 0 && (
                            <span className="text-[11px] font-semibold" style={{ color: "var(--theme-muted)" }}>
                              Net: {para.format(netTutar)}
                              {kismiOdeme && ` · Ödenen: ${para.format(toplanan)}`}
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
