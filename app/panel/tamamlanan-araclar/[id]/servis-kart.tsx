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

// Ödeme yöntemi için sade SVG ikonları
const YONTEM_IKONLAR: Record<string, React.ReactNode> = {
  NAKIT:       <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="3" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M1 6h14M4 9h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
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
  yontem: { label: string; icon: string } | null;
  varsayilanAcik: boolean;
}) {
  const [acik, setAcik] = useState(varsayilanAcik);
  const netTutar = Math.max(0, servis.alınacak - servis.iskonto);

  const S = {
    kart:    { background: "var(--theme-surface)", border: "1px solid var(--theme-border)" },
    muted:   { color: "var(--theme-muted)" } as React.CSSProperties,
    text:    { color: "var(--theme-text)" } as React.CSSProperties,
    accent:  { color: "var(--theme-accent)" } as React.CSSProperties,
    label:   { color: "var(--theme-muted)", fontSize: "10px", fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.08em" },
    val:     { color: "var(--theme-text)", fontWeight: 700, fontSize: "0.9rem" } as React.CSSProperties,
    valPos:  { color: "var(--theme-accent)", fontWeight: 800, fontSize: "0.9rem" } as React.CSSProperties,
    valNeg:  { color: "#ef4444", fontWeight: 700, fontSize: "0.9rem" } as React.CSSProperties,
  };

  return (
    <div className="rounded-2xl overflow-hidden shadow-sm" style={S.kart}>
      {/* ── Başlık — her zaman görünür ── */}
      <button
        type="button"
        onClick={() => setAcik((v) => !v)}
        className="w-full text-left p-4 transition-colors"
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--theme-surface-soft)"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Sol: tarih + rozetler + usta/km/not */}
          <div className="flex flex-col gap-1.5">
            {/* Satır 1: tarih + rozetler — aynı baseline */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black" style={S.text}>
                {servis.odemeTarihi ? tarihSaatYaz(servis.odemeTarihi) : tarihSaatYaz(servis.kayitTarihi)}
              </span>
              {yontem && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                  style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)", color: "var(--theme-muted)" }}
                >
                  <span style={{ display: "flex", alignItems: "center" }}>
                    {YONTEM_IKONLAR[servis.paymentMethod ?? ""] ?? null}
                  </span>
                  {yontem.label}
                  {servis.paymentDetail && <span style={{ opacity: 0.7 }}>· {servis.paymentDetail}</span>}
                </span>
              )}
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black"
                style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)" }}
              >
                ✓ Tamamlandı
              </span>
            </div>
            {/* Satır 2: ikincil bilgiler */}
            <p className="text-xs" style={S.muted}>
              {servis.ustAdi} · {servis.mileage.toLocaleString("tr-TR")} km
              {servis.note && <span className="italic"> · {servis.note}</span>}
            </p>
          </div>

          {/* Sağ: özet sayılar + ok */}
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p style={S.label}>İşçilik</p>
              <p style={S.val}>{para.format(servis.iscilikNet)}</p>
            </div>
            <div className="text-right">
              <p style={S.label}>Brüt Kâr</p>
              <p style={S.valPos}>{para.format(servis.brutKar)}</p>
            </div>
            <span
              style={{
                ...S.muted,
                fontSize: 18,
                transition: "transform 0.2s",
                transform: acik ? "rotate(90deg)" : "rotate(0deg)",
                display: "inline-block",
              }}
            >
              ›
            </span>
          </div>
        </div>
      </button>

      {/* ── Açılır detay ── */}
      {acik && (
        <div style={{ borderTop: "1px solid var(--theme-border)" }}>

          {/* Mali özet — 4'lü grid */}
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-px"
            style={{ borderBottom: "1px solid var(--theme-border)", background: "var(--theme-border)" }}
          >
            {[
              { label: "Alınacak",  value: para.format(servis.alınacak),  stil: S.val },
              { label: "İskonto",   value: servis.iskonto > 0 ? `-${para.format(servis.iskonto)}` : "—", stil: servis.iskonto > 0 ? S.valNeg : S.val },
              { label: "Net Tutar", value: para.format(netTutar),          stil: S.val },
              { label: "Ödenen",   value: para.format(servis.odenen),      stil: S.valPos },
            ].map(({ label, value, stil }) => (
              <div key={label} className="px-4 py-3" style={{ background: "var(--theme-surface)" }}>
                <p style={S.label}>{label}</p>
                <p style={stil}>{value}</p>
              </div>
            ))}
          </div>

          {/* Tarihler */}
          <div
            className="flex flex-wrap gap-x-5 gap-y-0.5 px-4 py-2 text-xs"
            style={{ ...S.muted, borderBottom: "1px solid var(--theme-border)" }}
          >
            <span>Kayıt: {tarihSaatYaz(servis.kayitTarihi)}</span>
            {servis.bitirildiTarihi && <span>Bitirildi: {tarihSaatYaz(servis.bitirildiTarihi)}</span>}
            {servis.odemeTarihi && <span>Ödeme: {tarihSaatYaz(servis.odemeTarihi)}</span>}
          </div>

          {/* Kullanılan parçalar */}
          <div className="px-4 py-3">
            <p className="mb-2.5 text-[11px] font-black uppercase tracking-wide" style={S.muted}>
              Kullanılan Parçalar ({servis.parts.length})
            </p>
            {servis.parts.length === 0 ? (
              <p className="text-xs" style={S.muted}>Parça kaydedilmemiş.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {servis.parts.map((p) => {
                  const brutP = (p.sellPrice ?? 0) * p.quantity;
                  const iskP = p.discount ?? 0;
                  const netP = Math.max(0, brutP - iskP);
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl px-3 py-2.5"
                      style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}
                    >
                      {/* Parça adı + meta */}
                      <div className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold" style={S.text}>{p.name}</span>
                          {p.quantity > 1 && (
                            <span className="text-xs font-bold" style={S.accent}>×{p.quantity}</span>
                          )}
                          {p.stockItemId && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                              style={{ background: "var(--theme-accent-soft)", color: "var(--theme-accent)" }}
                            >
                              Stoktan
                            </span>
                          )}
                        </div>
                        {/* İkincil: no + marka — soluk, küçük */}
                        <div className="flex flex-wrap items-center gap-2">
                          {p.number && (
                            <span className="font-mono text-[11px]" style={S.muted}>#{p.number}</span>
                          )}
                          {p.brand && (
                            <span className="text-[11px]" style={S.muted}>{p.brand}</span>
                          )}
                        </div>
                      </div>

                      {/* Fiyat sağda */}
                      <div className="text-right">
                        {p.sellPrice != null ? (
                          <>
                            <p className="font-black" style={S.valPos}>{para.format(netP)}</p>
                            {iskP > 0 && (
                              <p className="text-[11px]" style={S.muted}>
                                Liste: {para.format(brutP)} · <span style={{ color: "#ef4444" }}>-{para.format(iskP)}</span>
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-xs" style={S.muted}>fiyat yok</p>
                        )}
                        {p.buyPrice != null && (
                          <p className="text-[11px]" style={S.muted}>
                            Alış: {para.format(p.buyPrice * p.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div
                  className="flex justify-between pt-2 text-sm font-black"
                  style={{ borderTop: "1px solid var(--theme-border)", ...S.text }}
                >
                  <span>Toplam Parça</span>
                  <span style={S.accent}>{para.format(servis.parcaSatisi)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}