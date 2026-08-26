"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { tarihSaatYaz } from "@/lib/tarih";
import { formatPara } from "@/lib/para-format";

type Arac = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  note: string | null;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  pricedAt: string | null;
  price: number | null;
  labor: number | null;
  paidAmount: number | null;
  discount: number | null;
  collectedAmount: number | null;
  paymentMethod: string | null;
  ustAdi: string;
};

const ODEME_FILTRELERI = [
  { value: "NAKIT",       label: "Nakit"       },
  { value: "HAVALE",      label: "Havale"      },
  { value: "KREDI_KARTI", label: "Kredi Kartı" },
  { value: "FATURA",      label: "Fatura"      },
  { value: "ACIK_HESAP",  label: "Açık Hesap"  },
] as const;

type Sekme = "beklemede" | "fiyatlandirma" | "odeme";

const SEKMELER: { key: Sekme; etiket: string }[] = [
  { key: "beklemede",    etiket: "Beklemede"    },
  { key: "fiyatlandirma", etiket: "Fiyatlandırma" },
  { key: "odeme",        etiket: "Ödeme"        },
];

const B  = "var(--ot-border-subtle)";
const M  = "var(--ot-text-muted)";
const T  = "var(--ot-text-primary)";
const SR = "var(--ot-surface-raised)";
const SS = "var(--ot-surface-sunken)";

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
  const router      = useRouter();
  const pathname    = usePathname();
  const searchParams = useSearchParams();
  const [arama, setArama]           = useState(aramaBaslangic);
  const [odemeFiltre, setOdemeFiltre] = useState<string | null>(null);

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
    if (aktifSekme === "odeme" && odemeFiltre) {
      liste = liste.filter((a) => a.paymentMethod === odemeFiltre);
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

  const bosListeMesaj = arama
    ? "Aramanıza uygun araç bulunamadı."
    : aktifSekme === "beklemede"
      ? "Şu an bekleyen araç yok."
      : aktifSekme === "fiyatlandirma"
        ? "Fiyatlandırma bekleyen araç yok."
        : "Ödeme bekleyen araç yok.";

  return (
    <>
      <div
        style={{
          overflow: "hidden",
          borderRadius: "var(--ot-radius-md)",
          border: `1px solid ${B}`,
          boxShadow: "var(--ot-shadow-sm)",
          background: SR,
        }}
      >
        {/* Sekme çubukları */}
        <div style={{ display: "flex", borderBottom: `1px solid ${B}` }}>
          {SEKMELER.map((s) => {
            const aktif = aktifSekme === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => sekmeyiDegistir(s.key)}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "2px",
                  padding: "var(--ot-space-3) var(--ot-space-4)",
                  fontSize: "var(--ot-text-body-size)",
                  fontWeight: aktif ? 900 : 500,
                  borderBottom: aktif ? "2px solid var(--ot-brand)" : "2px solid transparent",
                  color: aktif ? "var(--ot-brand)" : M,
                  background: aktif ? "color-mix(in srgb, var(--ot-brand) 6%, transparent)" : "transparent",
                  transition: "color 0.15s, background 0.15s",
                  cursor: "pointer",
                }}
              >
                <span>{s.etiket}</span>
                <span style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 400, opacity: 0.7 }}>
                  {listeler[s.key].length} araç
                </span>
              </button>
            );
          })}
        </div>

        {/* Arama + filtreler */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--ot-space-2)", padding: "var(--ot-space-2) var(--ot-space-3)", borderBottom: `1px solid ${B}`, background: SS }}>
          <input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Plaka, müşteri, marka veya usta ara..."
            style={{
              flex: 1,
              minWidth: 0,
              borderRadius: "var(--ot-radius-sm)",
              padding: "var(--ot-space-2) var(--ot-space-3)",
              fontSize: "var(--ot-text-body-size)",
              border: `1px solid ${B}`,
              background: SR,
              color: T,
              outline: "none",
            }}
          />

          {aktifSekme === "odeme" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ot-space-1)" }}>
              {ODEME_FILTRELERI.map((f) => {
                const aktif = odemeFiltre === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setOdemeFiltre(aktif ? null : f.value)}
                    style={{
                      borderRadius: "var(--ot-radius-sm)",
                      padding: "var(--ot-space-1) var(--ot-space-2)",
                      fontSize: "var(--ot-text-caption-size)",
                      fontWeight: 700,
                      background: aktif ? "var(--ot-brand)" : SR,
                      color: aktif ? "#0d0d0d" : M,
                      border: `1px solid ${aktif ? "var(--ot-brand)" : B}`,
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Liste */}
        {aktifListe.length === 0 ? (
          <div style={{ padding: "var(--ot-space-6)", textAlign: "center", fontSize: "var(--ot-text-body-size)", color: M }}>
            {bosListeMesaj}
          </div>
        ) : (
          <ul>
            {aktifListe.map((arac) => {
              const netTutar   = Math.max(0, (arac.paidAmount ?? 0) - (arac.discount ?? 0));
              const toplanan   = arac.collectedAmount ?? 0;
              const kismiOdeme = aktifSekme === "odeme" && toplanan > 0 && toplanan < netTutar;
              const kalan      = Math.max(0, netTutar - toplanan);

              return (
                <li key={arac.id} style={{ borderBottom: `1px solid ${B}` }} className="last:border-0">
                  <Link
                    href={`/panel/araclar/${arac.id}`}
                    className="arac-satir"
                    style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "var(--ot-space-2)", padding: "var(--ot-space-3) var(--ot-space-4)", color: "inherit" }}
                  >
                    {/* Sol: Araç bilgileri */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: T, fontVariantNumeric: "tabular-nums" }}>
                        {arac.plate}
                      </p>
                      <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>
                        {arac.brand} {arac.model} · {arac.customerName}
                      </p>
                      {arac.note && (
                        <p style={{ fontSize: "11px", fontStyle: "italic", color: M }}>
                          {arac.note}
                        </p>
                      )}
                      <p style={{ fontSize: "11px", color: M }}>
                        {arac.ustAdi} · {tarihSaatYaz(arac.createdAt)}
                      </p>
                    </div>

                    {/* Sağ: Durum rozeti */}
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "var(--ot-space-1)" }}>
                      {aktifSekme === "beklemede" && (
                        <span style={{
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "2px var(--ot-space-2)",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: SS,
                          color: M,
                          border: `1px solid ${B}`,
                        }}>
                          Devam ediyor
                        </span>
                      )}

                      {aktifSekme === "fiyatlandirma" && (
                        <>
                          <span style={{
                            borderRadius: "var(--ot-radius-sm)",
                            padding: "2px var(--ot-space-2)",
                            fontSize: "11px",
                            fontWeight: 900,
                            background: "var(--ot-brand)",
                            color: "#0d0d0d",
                          }}>
                            Fiyat girin
                          </span>
                          {arac.finishedAt && (
                            <span style={{ fontSize: "11px", color: M }}>
                              Bitirildi: {tarihSaatYaz(arac.finishedAt)}
                            </span>
                          )}
                        </>
                      )}

                      {aktifSekme === "odeme" && (
                        <>
                          {kismiOdeme ? (
                            <span style={{
                              borderRadius: "var(--ot-radius-sm)",
                              padding: "2px var(--ot-space-2)",
                              fontSize: "11px",
                              fontWeight: 900,
                              background: "color-mix(in srgb, var(--ot-danger) 12%, transparent)",
                              color: "var(--ot-danger)",
                              border: "1px solid color-mix(in srgb, var(--ot-danger) 30%, transparent)",
                            }}>
                              ⚠ Eksik ödeme — {formatPara(kalan)} kalan
                            </span>
                          ) : (
                            <span style={{
                              borderRadius: "var(--ot-radius-sm)",
                              padding: "2px var(--ot-space-2)",
                              fontSize: "11px",
                              fontWeight: 900,
                              background: "color-mix(in srgb, var(--ot-brand) 12%, transparent)",
                              color: "var(--ot-brand)",
                              border: "1px solid color-mix(in srgb, var(--ot-brand) 30%, transparent)",
                            }}>
                              Ödeme bekliyor
                            </span>
                          )}
                          {netTutar > 0 && (
                            <span style={{ fontSize: "11px", fontWeight: 600, color: M }}>
                              Net: {formatPara(netTutar)}
                              {kismiOdeme && ` · Ödenen: ${formatPara(toplanan)}`}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}