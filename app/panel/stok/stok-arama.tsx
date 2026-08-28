"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { formatPara } from "@/lib/para-format";
import EmptyState from "@/components/ui/EmptyState";

const StokIkon = () => (
  <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
);

type StokItem = {
  id: string;
  name: string;
  brand: string | null;
  partNo: string | null;
  supplier: string | null;
  supplierId: string | null;
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  updatedAt: string;
};

type Grup = {
  name: string;
  toplamAdet: number;
  dusukStok: boolean;
  satirlar: StokItem[];
};

function grupla(stoklar: StokItem[]): Grup[] {
  const map = new Map<string, StokItem[]>();
  for (const s of stoklar) {
    const liste = map.get(s.name) ?? [];
    liste.push(s);
    map.set(s.name, liste);
  }
  return Array.from(map.entries())
    .map(([name, satirlar]) => {
      const toplamAdet = satirlar.reduce((t, s) => t + s.quantity, 0);
      return {
        name,
        toplamAdet,
        dusukStok: toplamAdet <= 2,
        satirlar: satirlar.sort((a, b) => (a.supplier ?? "").localeCompare(b.supplier ?? "")),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const INP_S: React.CSSProperties = {
  border: "1px solid var(--ot-border-subtle)",
  background: "var(--ot-surface-sunken)",
  color: "var(--ot-text-primary)",
  borderRadius: "var(--ot-radius-sm)",
  padding: "6px 12px",
  fontSize: "var(--ot-text-body-size)",
  outline: "none",
  width: "100%",
};

export default function StokArama({
  stoklar,
  tedarikciler,
}: {
  stoklar: StokItem[];
  tedarikciler: { id: string; name: string }[];
}) {
  const [aramaMetin, setAramaMetin] = useState("");
  const [filtreMarka, setFiltreMarka] = useState("");
  const [filtreTedarikci, setFiltreTedarikci] = useState("");
  const [acikGruplar, setAcikGruplar] = useState<Set<string>>(new Set());

  const markalar = useMemo(() => {
    const set = new Set<string>();
    stoklar.forEach((s) => { if (s.brand) set.add(s.brand); });
    return Array.from(set).sort();
  }, [stoklar]);

  const filtrelenmis = useMemo(() => {
    const q = aramaMetin.toLowerCase().trim();
    return stoklar.filter((s) => {
      const adEsles = !q || s.name.toLowerCase().includes(q) || (s.partNo ?? "").toLowerCase().includes(q);
      const markaEsles = !filtreMarka || s.brand === filtreMarka;
      const tedarikciEsles = !filtreTedarikci || s.supplierId === filtreTedarikci;
      return adEsles && markaEsles && tedarikciEsles;
    });
  }, [stoklar, aramaMetin, filtreMarka, filtreTedarikci]);

  const gruplar = useMemo(() => grupla(filtrelenmis), [filtrelenmis]);
  const filtreVar = aramaMetin || filtreMarka || filtreTedarikci;
  const temizle = () => { setAramaMetin(""); setFiltreMarka(""); setFiltreTedarikci(""); };

  function toggleGrup(name: string) {
    setAcikGruplar((prev) => {
      const yeni = new Set(prev);
      if (yeni.has(name)) yeni.delete(name); else yeni.add(name);
      return yeni;
    });
  }

  const grupAcikMi = (name: string) => filtreVar ? true : acikGruplar.has(name);

  return (
    <div className="flex flex-col" style={{ gap: "var(--ot-space-3)" }}>
      {/* Arama ve filtreler */}
      <div
        className="rounded-xl p-4"
        style={{ border: "1px solid var(--ot-border-subtle)", background: "var(--ot-surface-raised)", gap: "var(--ot-space-2)", display: "flex", flexDirection: "column" }}
      >
        <input
          type="search"
          value={aramaMetin}
          onChange={(e) => setAramaMetin(e.target.value)}
          placeholder="Ürün adı veya parça no ile ara..."
          style={INP_S}
        />
        <div className="flex flex-wrap gap-2">
          <select
            value={filtreMarka}
            onChange={(e) => setFiltreMarka(e.target.value)}
            style={{ ...INP_S, width: "auto", flex: 1, minWidth: "140px" }}
          >
            <option value="">Tüm markalar</option>
            {markalar.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select
            value={filtreTedarikci}
            onChange={(e) => setFiltreTedarikci(e.target.value)}
            style={{ ...INP_S, width: "auto", flex: 1, minWidth: "140px" }}
          >
            <option value="">Tüm tedarikçiler</option>
            {tedarikciler.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          {filtreVar && (
            <button
              onClick={temizle}
              style={{
                borderRadius: "var(--ot-radius-sm)",
                border: "1px solid var(--ot-border-subtle)",
                padding: "6px 12px",
                fontSize: "var(--ot-text-label-size)",
                fontWeight: 600,
                color: "var(--ot-text-muted)",
                background: "transparent",
              }}
            >
              Temizle
            </button>
          )}
        </div>
        <p style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
          {gruplar.length} ürün grubu · {filtrelenmis.length} stok satırı
        </p>
      </div>

      {/* Gruplandırılmış liste */}
      <div
        className="overflow-hidden"
        style={{
          borderRadius: "var(--ot-radius-md)",
          border: "1px solid var(--ot-border-subtle)",
          background: "var(--ot-surface-raised)",
          boxShadow: "var(--ot-shadow-sm)",
        }}
      >
        {gruplar.length === 0 ? (
          <EmptyState
            icon={<StokIkon />}
            title={filtreVar ? "Filtreye uyan stok bulunamadı." : "Henüz stok yok."}
            description={
              filtreVar
                ? "Farklı bir arama terimi veya filtre deneyin."
                : "Stok Alımı sayfasından ilk ürünü ekleyebilirsiniz."
            }
            action={
              filtreVar ? (
                <button
                  onClick={temizle}
                  style={{
                    borderRadius: "var(--ot-radius-sm)",
                    border: "1px solid var(--ot-border-strong)",
                    padding: "6px 14px",
                    fontSize: "var(--ot-text-label-size)",
                    fontWeight: 600,
                    color: "var(--ot-text-secondary)",
                    background: "transparent",
                  }}
                >
                  Filtreyi temizle
                </button>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--ot-border-subtle)" }}>
            {gruplar.map((grup) => (
              <li key={grup.name}>
                {/* Grup başlığı */}
                <button
                  onClick={() => toggleGrup(grup.name)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:opacity-80"
                  style={{ background: "transparent" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="truncate font-semibold"
                      style={{ fontSize: "var(--ot-text-body-size)", color: "var(--ot-text-primary)" }}
                    >
                      {grup.name}
                    </span>
                    {grup.satirlar.length > 1 && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          background: "var(--ot-surface-overlay)",
                          color: "var(--ot-text-muted)",
                          border: "1px solid var(--ot-border-subtle)",
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 6px",
                        }}
                      >
                        {grup.satirlar.length} varyant
                      </span>
                    )}
                    {grup.dusukStok && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          background: "var(--ot-warning-subtle)",
                          color: "var(--ot-warning)",
                          border: "1px solid var(--ot-warning)",
                          borderRadius: "var(--ot-radius-sm)",
                          padding: "1px 6px",
                        }}
                      >
                        Düşük stok
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)" }}>
                      Toplam:{" "}
                      <span style={{ fontWeight: 700, color: "var(--ot-text-primary)" }}>
                        {grup.toplamAdet} adet
                      </span>
                    </span>
                    <span style={{ fontSize: "10px", color: "var(--ot-text-muted)" }}>
                      {grupAcikMi(grup.name) ? "▲" : "▼"}
                    </span>
                  </div>
                </button>

                {/* Alt varyantlar */}
                {grupAcikMi(grup.name) && (
                  <ul
                    className="divide-y"
                    style={{ borderTop: "1px solid var(--ot-border-subtle)", borderColor: "var(--ot-border-subtle)" }}
                  >
                    {grup.satirlar.map((stok) => (
                      <li key={stok.id}>
                        <Link
                          href={`/panel/stok/${stok.id}`}
                          className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:opacity-80"
                          style={{ background: "var(--ot-surface-overlay)" }}
                        >
                          {/* Sol: tedarikçi + parça no + marka */}
                          <div className="flex min-w-0 flex-1 flex-col" style={{ gap: "3px" }}>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                style={{
                                  fontSize: "var(--ot-text-body-size)",
                                  fontWeight: 600,
                                  color: stok.supplier ? "var(--ot-text-primary)" : "var(--ot-text-muted)",
                                }}
                              >
                                {stok.supplier ?? "Tedarikçisiz"}
                              </span>
                              {stok.brand && (
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 600,
                                    background: "var(--ot-surface-sunken)",
                                    color: "var(--ot-text-secondary)",
                                    border: "1px solid var(--ot-border-subtle)",
                                    borderRadius: "var(--ot-radius-sm)",
                                    padding: "1px 6px",
                                  }}
                                >
                                  {stok.brand}
                                </span>
                              )}
                              {stok.partNo && (
                                <span
                                  style={{
                                    fontSize: "10px",
                                    fontWeight: 600,
                                    background: "var(--ot-info-subtle)",
                                    color: "var(--ot-info)",
                                    border: "1px solid var(--ot-info)",
                                    borderRadius: "var(--ot-radius-sm)",
                                    padding: "1px 6px",
                                    fontVariantNumeric: "tabular-nums",
                                  }}
                                >
                                  #{stok.partNo}
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                              Alış: {formatPara(stok.buyPrice)} · Satış: {formatPara(stok.sellPrice)}
                            </span>
                          </div>

                          {/* Sağ: adet + tarih */}
                          <div className="flex flex-col items-end" style={{ gap: "2px" }}>
                            <span
                              style={{
                                fontSize: "var(--ot-text-body-size)",
                                fontWeight: 800,
                                fontVariantNumeric: "tabular-nums",
                                color: stok.quantity <= 2 ? "var(--ot-danger)" : "var(--ot-text-primary)",
                              }}
                            >
                              {stok.quantity} adet
                            </span>
                            <span style={{ fontSize: "var(--ot-text-caption-size)", color: "var(--ot-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                              {stok.updatedAt}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}