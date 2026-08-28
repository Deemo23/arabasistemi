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
  brand: string | null;
  quantity: number;
  sellPrice: number | null;
  buyPrice: number | null;
  discount: number | null;
  stockItemId: string | null;
};

type ServisVeri = {
  id: string;
  kayitTarihi: string;
  odemeTarihi: string | null;
  bitirildiTarihi: string | null;
  note: string | null;
  mileage: number;
  iscilikNet: number;
  parcaSatisi: number;
  brutKar: number;
  alınacak: number;
  odenen: number;
  iskonto: number;
  paymentMethod: string | null;
  paymentDetail: string | null;
  ustAdi: string;
  parts: Parca[];
};

// Ödeme yöntemi SVG ikonları
const YONTEM_IKONLAR: Record<string, React.ReactNode> = {
  NAKIT:       <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="14" height="10" rx="2"/><path d="M1 6h14M4 9h2" strokeLinecap="round"/></svg>,
  HAVALE:      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="12" height="12" rx="2"/><path d="M5 8h6M9 6l2 2-2 2" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  KREDI_KARTI: <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="14" height="10" rx="2"/><path d="M1 6h14" strokeLinecap="round"/><path d="M4 10h3" strokeLinecap="round"/></svg>,
  FATURA:      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 1h10v14l-2-1.5L9 15l-2-1.5L5 15l-2-1.5z"/><path d="M5 5h6M5 8h4" strokeLinecap="round"/></svg>,
  ACIK_HESAP:  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 2" strokeLinecap="round"/></svg>,
};

export default function ServisKart({
  servis,
  yontem,
  varsayilanAcik,
}: {
  servis: ServisVeri;
  yontem: { label: string } | null;
  varsayilanAcik: boolean;
}) {
  const [acik, setAcik] = useState(varsayilanAcik);
  const netTutar = Math.max(0, servis.alınacak - servis.iskonto);

  const B  = "var(--ot-border-subtle)";
  const M  = "var(--ot-text-muted)";
  const T  = "var(--ot-text-primary)";
  const S2 = "var(--ot-text-secondary)";

  const labelS: React.CSSProperties = {
    color: M,
    fontSize: "10px",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    marginBottom: "2px",
  };

  return (
    <div
      className="overflow-hidden rounded-2xl"
      style={{ background: "var(--ot-surface-raised)", border: `1px solid ${B}`, boxShadow: "var(--ot-shadow-sm)" }}
    >
      {/* ── Başlık butonu ── */}
      <button
        type="button"
        onClick={() => setAcik((v) => !v)}
        className="w-full text-left transition-colors"
        style={{ padding: "var(--ot-space-3) var(--ot-space-4)" }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--ot-surface-sunken)"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          {/* Sol: tarih + rozetler + usta/km/not */}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-1)" }}>
            {/* Satır 1: tarih + rozetler */}
            <div className="flex flex-wrap items-center gap-2">
              <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: T }}>
                {servis.odemeTarihi ? tarihSaatYaz(servis.odemeTarihi) : tarihSaatYaz(servis.kayitTarihi)}
              </span>
              {yontem && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                  style={{ background: "var(--ot-surface-overlay)", border: `1px solid ${B}`, color: M, fontSize: "10px", fontWeight: 600 }}
                >
                  <span style={{ display: "flex", alignItems: "center" }}>
                    {YONTEM_IKONLAR[servis.paymentMethod ?? ""] ?? null}
                  </span>
                  {yontem.label}
                  {servis.paymentDetail && <span style={{ opacity: 0.7 }}>· {servis.paymentDetail}</span>}
                </span>
              )}
              {/* Tamamlandı rozeti */}
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                style={{ background: "color-mix(in srgb, var(--ot-success) 12%, transparent)", color: "var(--ot-success)", fontSize: "10px", fontWeight: 800, border: "1px solid color-mix(in srgb, var(--ot-success) 30%, transparent)" }}
              >
                <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><polyline points="20 6 9 17 4 12"/></svg>
                Tamamlandı
              </span>
            </div>
            {/* Satır 2: ikincil bilgiler */}
            <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>
              {servis.ustAdi} · {servis.mileage.toLocaleString("tr-TR")} km
              {servis.note && <span className="italic"> · {servis.note}</span>}
            </p>
          </div>

          {/* Sağ: özet sayılar + ok */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <p style={labelS}>İşçilik</p>
              <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 700, color: T, fontVariantNumeric: "tabular-nums" }}>
                {para.format(servis.iscilikNet)}
              </p>
            </div>
            <div className="text-right">
              <p style={labelS}>Brüt Kâr</p>
              <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, color: "var(--ot-brand)", fontVariantNumeric: "tabular-nums" }}>
                {para.format(servis.brutKar)}
              </p>
            </div>
            <svg
              width="18" height="18" fill="none" viewBox="0 0 24 24"
              stroke="currentColor" strokeWidth={2.5}
              style={{ color: M, transition: "transform 0.2s", transform: acik ? "rotate(90deg)" : "rotate(0deg)", flexShrink: 0 }}
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </div>
      </button>

      {/* ── Açılır detay ── */}
      {acik && (
        <div style={{ borderTop: `1px solid ${B}` }}>

          {/* Mali özet — 4'lü grid */}
          <div
            className="grid grid-cols-2 sm:grid-cols-4"
            style={{ borderBottom: `1px solid ${B}`, background: "var(--ot-surface-sunken)" }}
          >
            {[
              { label: "Alınacak",  value: para.format(servis.alınacak),  color: T },
              { label: "İskonto",   value: servis.iskonto > 0 ? `-${para.format(servis.iskonto)}` : "—", color: servis.iskonto > 0 ? "var(--ot-danger)" : M },
              { label: "Net Tutar", value: para.format(netTutar), color: T },
              { label: "Ödenen",   value: para.format(servis.odenen ?? 0), color: "var(--ot-brand)" },
            ].map(({ label, value, color }, idx) => (
              <div
                key={label}
                className="flex flex-col px-4 py-3"
                style={{
                  borderRight: idx < 3 ? `1px solid ${B}` : "none",
                  borderBottom: "none",
                }}
              >
                <p style={labelS}>{label}</p>
                <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, fontVariantNumeric: "tabular-nums", color }}>
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Tarihler */}
          <div
            className="flex flex-wrap gap-x-4 gap-y-0.5 px-4 py-2"
            style={{ borderBottom: `1px solid ${B}`, fontSize: "var(--ot-text-caption-size)", color: M }}
          >
            <span>Kayıt: {tarihSaatYaz(servis.kayitTarihi)}</span>
            {servis.bitirildiTarihi && <span>Bitirildi: {tarihSaatYaz(servis.bitirildiTarihi)}</span>}
            {servis.odemeTarihi && <span>Ödeme: {tarihSaatYaz(servis.odemeTarihi)}</span>}
          </div>

          {/* Kullanılan parçalar */}
          <div style={{ padding: "var(--ot-space-3) var(--ot-space-4)" }}>
            <p
              style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M, marginBottom: "var(--ot-space-2)" }}
            >
              Kullanılan Parçalar ({servis.parts.length})
            </p>
            {servis.parts.length === 0 ? (
              <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>Parça kaydedilmemiş.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--ot-space-2)" }}>
                {servis.parts.map((p) => {
                  const brutP = (p.sellPrice ?? 0) * p.quantity;
                  const iskP = p.discount ?? 0;
                  const netP = Math.max(0, brutP - iskP);
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl px-3 py-2.5"
                      style={{ background: "var(--ot-surface-sunken)", border: `1px solid ${B}` }}
                    >
                      {/* Parça adı + meta */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 600, color: T }}>{p.name}</span>
                          {p.quantity > 1 && (
                            <span style={{ fontSize: "var(--ot-text-caption-size)", fontWeight: 700, color: "var(--ot-brand)" }}>×{p.quantity}</span>
                          )}
                          {p.stockItemId && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                              style={{ background: "color-mix(in srgb, var(--ot-brand) 10%, transparent)", color: "var(--ot-brand)" }}
                            >
                              Stoktan
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {p.number && (
                            <span style={{ fontFamily: "monospace", fontSize: "11px", color: M }}>#{p.number}</span>
                          )}
                          {p.brand && (
                            <span style={{ fontSize: "11px", color: M }}>{p.brand}</span>
                          )}
                        </div>
                      </div>

                      {/* Fiyat sağda */}
                      <div className="text-right">
                        {p.sellPrice != null ? (
                          <>
                            <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, color: "var(--ot-brand)", fontVariantNumeric: "tabular-nums" }}>
                              {para.format(netP)}
                            </p>
                            {iskP > 0 && (
                              <p style={{ fontSize: "11px", color: M, fontVariantNumeric: "tabular-nums" }}>
                                {para.format(brutP)} <span style={{ color: "var(--ot-danger)" }}>-{para.format(iskP)}</span>
                              </p>
                            )}
                          </>
                        ) : (
                          <p style={{ fontSize: "var(--ot-text-caption-size)", color: M }}>fiyat yok</p>
                        )}
                        {p.buyPrice != null && (
                          <p style={{ fontSize: "11px", color: M, fontVariantNumeric: "tabular-nums" }}>
                            Alış: {para.format(p.buyPrice * p.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Parça toplamı */}
                <div
                  className="flex items-center justify-between pt-2"
                  style={{ borderTop: `1px solid ${B}` }}
                >
                  <p style={{ fontSize: "var(--ot-text-label-size)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "var(--ot-text-label-spacing)", color: M }}>
                    Toplam Parça
                  </p>
                  <p style={{ fontSize: "var(--ot-text-body-size)", fontWeight: 800, color: "var(--ot-brand)", fontVariantNumeric: "tabular-nums" }}>
                    {para.format(servis.parcaSatisi)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}