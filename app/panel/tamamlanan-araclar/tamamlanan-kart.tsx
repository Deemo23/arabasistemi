"use client";

import { useState } from "react";
import { tarihSaatYaz } from "@/lib/tarih";

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

type Parca = {
  id: string;
  name: string;
  number: string | null;
  quantity: number;
  sellPrice: number | null;
};

type Props = {
  id: string;
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  ustAdi: string;
  kayitTarihi: string;
  odemeTarihi: string | null;
  iscilik: number;
  brutKar: number;
  parts: Parca[];
};

export default function TamamlananKart({
  plate,
  brand,
  model,
  customerName,
  ustAdi,
  kayitTarihi,
  odemeTarihi,
  iscilik,
  brutKar,
  parts,
}: Props) {
  const [acik, setAcik] = useState(false);

  return (
    <div
      className="rounded-2xl overflow-hidden shadow-sm"
      style={{ background: "var(--theme-surface)", border: "1px solid var(--theme-border)" }}
    >
      {/* ── Her zaman görünen başlık ─────────────────────────── */}
      <button
        type="button"
        onClick={() => setAcik((v) => !v)}
        className="w-full text-left p-4 transition-colors"
        style={{ background: "transparent" }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--theme-surface-soft)"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Sol: kimlik bilgileri */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <span
                className="text-xl font-black tracking-tight"
                style={{ color: "var(--theme-text)" }}
              >
                {plate}
              </span>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-black"
                style={{ background: "var(--theme-accent)", color: "#0d0d0d" }}
              >
                ✓ Tamamlandı
              </span>
            </div>
            <p className="text-base font-semibold" style={{ color: "var(--theme-text)" }}>
              {brand} {model}
            </p>
            <p className="text-sm" style={{ color: "var(--theme-muted)" }}>
              {customerName}
            </p>
          </div>

          {/* Sağ: istatistikler + chevron */}
          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>İşçilik</p>
              <p className="text-base font-bold" style={{ color: "var(--theme-text)" }}>{para.format(iscilik)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>Brüt Kâr</p>
              <p className="text-base font-black" style={{ color: "var(--theme-accent)" }}>{para.format(brutKar)}</p>
            </div>
            <span style={{ color: "var(--theme-muted)", fontSize: 18, transition: "transform 0.2s", transform: acik ? "rotate(180deg)" : "rotate(0deg)", display: "inline-block" }}>
              ▾
            </span>
          </div>
        </div>
      </button>

      {/* ── Açılır detay ─────────────────────────────────────── */}
      {acik && (
        <div style={{ borderTop: "1px solid var(--theme-border)" }}>
          {/* Meta bilgiler */}
          <div className="px-4 pt-3 pb-2 flex flex-wrap gap-x-5 gap-y-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
            <span>Usta: {ustAdi}</span>
            <span>Kayıt: {tarihSaatYaz(kayitTarihi)}</span>
            {odemeTarihi && <span>Ödeme: {tarihSaatYaz(odemeTarihi)}</span>}
          </div>

          {/* Parçalar */}
          {parts.length > 0 ? (
            <div className="px-4 pb-4">
              <p className="py-2 text-[11px] font-black uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>
                Kullanılan Parçalar ({parts.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {parts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg px-2.5 py-1.5 text-xs"
                    style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}
                  >
                    <span className="font-semibold" style={{ color: "var(--theme-text)" }}>{p.name}</span>
                    {p.number && <span style={{ color: "var(--theme-muted)" }}> #{p.number}</span>}
                    {p.quantity > 1 && <span style={{ color: "var(--theme-muted)" }}> ×{p.quantity}</span>}
                    {p.sellPrice != null && (
                      <span style={{ color: "var(--theme-accent)", marginLeft: 4 }}>
                        {para.format(Number(p.sellPrice) * p.quantity)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="px-4 pb-4 text-xs" style={{ color: "var(--theme-muted)" }}>Parça kaydedilmemiş.</p>
          )}
        </div>
      )}
    </div>
  );
}