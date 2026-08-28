"use client";

import { useActionState, useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { odemeKaydet } from "@/app/actions/araclar";
import { tarihSaatYaz } from "@/lib/tarih";

const ODEME_YONTEMLERI = [
  { value: "NAKIT",       label: "Nakit",        icon: "💵", detail: null },
  { value: "HAVALE",      label: "Havale",        icon: "🏦", detail: "Ad Soyad" },
  { value: "KREDI_KARTI", label: "Kredi Kartı",   icon: "💳", detail: "İşletme Adı" },
  { value: "FATURA",      label: "Fatura",        icon: "🧾", detail: null },
  { value: "ACIK_HESAP",  label: "Açık Hesap",    icon: "📋", detail: null },
] as const;

type OdemeYontemi = typeof ODEME_YONTEMLERI[number]["value"];

const para = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export type OdemeOzet = {
  plate: string;
  brand: string;
  model: string;
  customerName: string;
  note: string | null;
  mileage: number;
  iscilik: number;
  parcaSatisi: number;
  parcalar: {
    id: string;
    name: string;
    number: string | null;
    quantity: number;
    sellPrice: number | null;
    discount?: number | null;
  }[];
};

type Tedarikci = { id: string; name: string };

export default function AdminOdemePanel({
  aracId,
  toplamFiyat,
  tamamlandi,
  paidAmount,
  discount,
  collectedAmount,
  paidAt,
  paymentMethod: mevcutYontem,
  paymentDetail: mevcutDetail,
  ozet,
  tedarikciler = [],
}: {
  aracId: string;
  toplamFiyat: number;
  tamamlandi: boolean;
  paidAmount: number;
  discount: number;
  collectedAmount: number | null;
  paidAt: string | null;
  paymentMethod: string | null;
  paymentDetail: string | null;
  ozet: OdemeOzet;
  tedarikciler?: Tedarikci[];
}) {
  const action = odemeKaydet.bind(null, aracId);
  const [state, formAction, beklemede] = useActionState(action, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.basarili) {
      router.push("/panel/araclar");
    }
  }, [state?.basarili, router]);

  const alınacakTutar = paidAmount > 0 ? paidAmount : toplamFiyat;
  const [discountDeger, setDiscountDeger] = useState(discount > 0 ? String(discount) : "");
  // Kümülatif toplam değil, "bu seferki taksit" bekleniyor — başlangıç değeri boş
  const [odenenDeger, setOdenenDeger] = useState("");
  const [ozetAcik, setOzetAcik] = useState(false);
  const [seciliYontem, setSeciliYontem] = useState<OdemeYontemi | "">(
    (mevcutYontem as OdemeYontemi) ?? ""
  );
  const [detayDeger, setDetayDeger] = useState(mevcutDetail ?? "");
  const [posTedarikciId, setPosTedarikciId] = useState("");
  const [posArama, setPosArama] = useState(mevcutYontem === "KREDI_KARTI" && mevcutDetail ? mevcutDetail : "");
  const [posAramaAcik, setPosAramaAcik] = useState(false);
  const posInputRef = useRef<HTMLInputElement>(null);

  const filtrelenmisTedarikci = useMemo(() => {
    const q = posArama.toLowerCase().trim();
    if (q.length < 2) return [];
    return tedarikciler.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 8);
  }, [posArama, tedarikciler]);

  const seciliYontemBilgi = ODEME_YONTEMLERI.find((y) => y.value === seciliYontem);

  const discountSayi = parseFloat(discountDeger.replace(",", ".")) || 0;
  const netTutar = Math.max(0, alınacakTutar - discountSayi);
  const odenenSayi = parseFloat(odenenDeger.replace(",", ".")) || 0;
  const kalan = Math.max(0, netTutar - odenenSayi);
  const tamOdendi = odenenSayi >= netTutar && netTutar > 0;

  const inpStyle = {
    border: "1px solid var(--theme-border)",
    background: "var(--theme-surface-soft)",
    color: "var(--theme-text)",
    borderRadius: "0.5rem",
    padding: "0.5rem 0.75rem",
    fontSize: "0.875rem",
    outline: "none",
    width: "100%",
  } as React.CSSProperties;

  const readonlyStyle = {
    ...inpStyle,
    background: "var(--theme-surface-soft)",
    color: "var(--theme-muted)",
    cursor: "not-allowed",
  } as React.CSSProperties;

  // ── Tamamlandı özeti ──────────────────────────────────────────────
  if (tamamlandi && paidAt) {
    const toplananSayi = collectedAmount ?? 0;
    return (
      <div
        className="rounded-2xl p-4 shadow-sm"
        style={{ border: "2px solid var(--theme-border)", background: "var(--theme-surface)" }}
      >
        <p className="mb-3 text-xs font-black uppercase tracking-wide" style={{ color: "var(--theme-accent)" }}>
          ✓ Ödeme Tamamlandı
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
          <div>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Alınacak</p>
            <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>{para.format(alınacakTutar)}</p>
          </div>
          {discount > 0 && (
            <div>
              <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>İskonto</p>
              <p className="text-sm font-bold" style={{ color: "var(--theme-text)" }}>-{para.format(discount)}</p>
            </div>
          )}
          <div>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Net</p>
            <p className="text-sm font-bold" style={{ color: "var(--theme-accent)" }}>{para.format(netTutar)}</p>
          </div>
          <div>
            <p className="text-[11px]" style={{ color: "var(--theme-muted)" }}>Ödenen</p>
            <p className="text-sm font-bold" style={{ color: "var(--theme-accent)" }}>{para.format(toplananSayi)}</p>
          </div>
        </div>
        <p className="mt-2 text-[11px]" style={{ color: "var(--theme-muted)" }}>
          Ödeme tarihi: {tarihSaatYaz(paidAt)}
          {mevcutYontem && (
            <span className="ml-3 font-semibold" style={{ color: "var(--theme-accent)" }}>
              {ODEME_YONTEMLERI.find((y) => y.value === mevcutYontem)?.icon}{" "}
              {ODEME_YONTEMLERI.find((y) => y.value === mevcutYontem)?.label}
              {mevcutDetail && <span className="font-normal"> · {mevcutDetail}</span>}
            </span>
          )}
        </p>
      </div>
    );
  }

  // ── Ödeme bekliyor ────────────────────────────────────────────────
  return (
    <div
      className="rounded-2xl p-4 shadow-sm"
      style={{ border: "2px solid var(--theme-accent)", background: "var(--theme-surface)" }}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wide" style={{ color: "var(--theme-accent)" }}>
            Ödeme
          </p>
          <p className="mt-0.5 text-sm" style={{ color: "var(--theme-muted)" }}>
            Müşteriden alınacak tutarı girin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOzetAcik((v) => !v)}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition hover:opacity-80"
          style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface-soft)", color: "var(--theme-text)" }}
        >
          {ozetAcik ? "Özeti Kapat" : "Özeti Gör"}
        </button>
      </div>

      {/* ── Özet paneli ──────────────────────────────────────────── */}
      {ozetAcik && (
        <div className="mb-4 rounded-xl p-3" style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}>
          <div className="mb-2 pb-2" style={{ borderBottom: "1px solid var(--theme-border)" }}>
            <p className="text-xs font-black mb-1" style={{ color: "var(--theme-text)" }}>Araç</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
              <span>Plaka: {ozet.plate}</span>
              <span>Müşteri: {ozet.customerName}</span>
              <span>Araç: {ozet.brand} {ozet.model}</span>
              <span>Km: {ozet.mileage.toLocaleString("tr-TR")}</span>
            </div>
            {ozet.note && (
              <p className="mt-2 text-xs italic" style={{ color: "var(--theme-muted)" }}>Not: {ozet.note}</p>
            )}
          </div>
          {ozet.parcalar.length > 0 && (
            <div className="mb-2 pb-2" style={{ borderBottom: "1px solid var(--theme-border)" }}>
              <p className="text-xs font-black mb-1" style={{ color: "var(--theme-text)" }}>Parçalar ({ozet.parcalar.length})</p>
              <ul className="flex flex-col gap-0.5">
                {ozet.parcalar.map((p) => {
                  const brut = p.sellPrice != null ? p.sellPrice * p.quantity : null;
                  const iskonto = p.discount ? Number(p.discount) : 0;
                  const net = brut != null ? Math.max(0, brut - iskonto) : null;
                  return (
                    <li key={p.id} className="flex flex-col gap-0.5 text-xs" style={{ color: "var(--theme-muted)" }}>
                      <div className="flex items-center justify-between">
                        <span>
                          {p.name}
                          {p.number && <span> #{p.number}</span>}
                          {p.quantity > 1 && <span className="ml-1 font-semibold">×{p.quantity}</span>}
                        </span>
                        <span className="font-semibold" style={{ color: "var(--theme-text)" }}>
                          {net != null ? para.format(net) : <span style={{ fontWeight: 400, color: "var(--theme-muted)" }}>fiyat yok</span>}
                        </span>
                      </div>
                      {iskonto > 0 && brut != null && (
                        <div className="flex justify-end gap-2 text-[11px]" style={{ color: "var(--theme-muted)" }}>
                          <span>Liste: {para.format(brut)}</span>
                          <span style={{ color: "#ef4444" }}>İskonto: -{para.format(iskonto)}</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {(() => {
            const parcaNetToplam = ozet.parcalar.reduce((t, p) => {
              const brut = p.sellPrice != null ? p.sellPrice * p.quantity : 0;
              const isk = p.discount ? Number(p.discount) : 0;
              return t + Math.max(0, brut - isk);
            }, 0);
            const genelToplam = ozet.iscilik + parcaNetToplam;
            return (
              <div className="flex flex-col gap-0.5 text-xs">
                {ozet.iscilik > 0 && (
                  <div className="flex justify-between" style={{ color: "var(--theme-muted)" }}>
                    <span>İşçilik</span><span className="font-semibold">{para.format(ozet.iscilik)}</span>
                  </div>
                )}
                {parcaNetToplam > 0 && (
                  <div className="flex justify-between" style={{ color: "var(--theme-muted)" }}>
                    <span>Parça satış</span><span className="font-semibold">{para.format(parcaNetToplam)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 mt-1 font-black text-sm" style={{ borderTop: "1px solid var(--theme-border)", color: "var(--theme-text)" }}>
                  <span>Toplam</span><span>{para.format(genelToplam)}</span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ── Ödeme formu ──────────────────────────────────────────── */}
      <form action={formAction} className="flex flex-col gap-3">

        {/* Ödeme yöntemi seçici */}
        <div>
          <p className="mb-1.5 text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
            Ödeme Yöntemi <span style={{ color: "#ef4444" }}>*</span>
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {ODEME_YONTEMLERI.map((y) => (
              <button
                key={y.value}
                type="button"
                onClick={() => { setSeciliYontem(y.value); setDetayDeger(""); }}
                className="flex flex-col items-center gap-1 rounded-xl py-2 px-1 text-center transition-all"
                style={{
                  border: seciliYontem === y.value
                    ? "2px solid var(--theme-accent)"
                    : "1px solid var(--theme-border)",
                  background: seciliYontem === y.value
                    ? "var(--theme-accent-soft)"
                    : "var(--theme-surface-soft)",
                  color: seciliYontem === y.value ? "var(--theme-text)" : "var(--theme-muted)",
                  fontWeight: seciliYontem === y.value ? 700 : 400,
                }}
              >
                <span className="text-lg">{y.icon}</span>
                <span className="text-[10px] leading-tight">{y.label}</span>
              </button>
            ))}
          </div>
          <input type="hidden" name="paymentMethod" value={seciliYontem} />
        </div>

        {/* Havale ek alan */}
        {seciliYontem === "HAVALE" && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Ad Soyad <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              type="text"
              name="paymentDetail"
              value={detayDeger}
              onChange={(e) => setDetayDeger(e.target.value.toUpperCase())}
              placeholder="Ad Soyad..."
              className="uppercase-input"
              style={!detayDeger
                ? { border: "1px solid #ef4444", background: "var(--theme-surface-soft)", color: "var(--theme-text)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem", fontSize: "0.875rem", outline: "none", width: "100%" }
                : inpStyle}
            />
          </div>
        )}

        {/* Kredi Kartı — Tedarikçi POS autocomplete */}
        {seciliYontem === "KREDI_KARTI" && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Tedarikçi POS&apos;u <span className="font-normal" style={{ color: "var(--theme-muted)" }}>(isteğe bağlı — borç düşmek için seçin)</span>
            </label>
            <div className="relative">
              <input
                ref={posInputRef}
                type="text"
                autoComplete="off"
                value={posArama}
                onChange={(e) => {
                  setPosArama(e.target.value);
                  setPosTedarikciId("");
                  setDetayDeger(e.target.value.toUpperCase());
                  setPosAramaAcik(true);
                }}
                onFocus={() => setPosAramaAcik(true)}
                onBlur={() => setTimeout(() => setPosAramaAcik(false), 150)}
                placeholder="Tedarikçi adı yazın (min. 2 karakter)..."
                style={inpStyle}
              />
              {posTedarikciId && (
                <button
                  type="button"
                  onClick={() => { setPosTedarikciId(""); setPosArama(""); setDetayDeger(""); posInputRef.current?.focus(); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-sm hover:opacity-70"
                  style={{ color: "var(--theme-muted)" }}
                >✕</button>
              )}
              {posAramaAcik && filtrelenmisTedarikci.length > 0 && (
                <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl shadow-lg" style={{ border: "1px solid var(--theme-border)", background: "var(--theme-surface)" }}>
                  {filtrelenmisTedarikci.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onMouseDown={() => {
                        setPosTedarikciId(t.id);
                        setPosArama(t.name);
                        setDetayDeger(t.name);
                        setPosAramaAcik(false);
                      }}
                      className="w-full px-3 py-2 text-left text-sm transition hover:opacity-80"
                      style={{ borderBottom: "1px solid var(--theme-border)", color: "var(--theme-text)" }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input type="hidden" name="paymentDetail" value={detayDeger} />
            <input type="hidden" name="posTedarikciId" value={posTedarikciId} />
            {posTedarikciId && (
              <p className="text-[11px] font-semibold" style={{ color: "var(--theme-accent)" }}>
                ✓ {posArama} — tam ödeme alınırsa borç düşülecek
              </p>
            )}
          </div>
        )}

        {seciliYontem !== "HAVALE" && seciliYontem !== "KREDI_KARTI" && (
          <input type="hidden" name="paymentDetail" value="" />
        )}
        {seciliYontem !== "KREDI_KARTI" && (
          <input type="hidden" name="posTedarikciId" value="" />
        )}

        {/* Satır 1: Alınacak tutar (readonly) + İskonto */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Alınacak tutar (₺)
            </p>
            <div className="flex items-center rounded-lg px-3 py-2 text-sm font-bold select-none cursor-not-allowed" style={readonlyStyle}>
              {para.format(alınacakTutar)}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="op-discount" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              İskonto (₺) <span className="font-normal" style={{ color: "var(--theme-muted)" }}>(isteğe bağlı)</span>
            </label>
            <input
              id="op-discount"
              name="discount"
              type="text"
              inputMode="decimal"
              placeholder="örn: 200"
              value={discountDeger}
              onChange={(e) => setDiscountDeger(e.target.value)}
              style={inpStyle}
            />
          </div>
        </div>

        {/* Net tutar göstergesi */}
        <div className="flex items-center justify-between rounded-xl px-4 py-2.5" style={{ background: "var(--theme-surface-soft)", border: "1px solid var(--theme-border)" }}>
          <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--theme-muted)" }}>Net tutar</p>
          <p className="text-lg font-black" style={{ color: "var(--theme-text)" }}>{para.format(netTutar)}</p>
        </div>

        {/* Satır 2: Ödenen tutar + Kalan */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="op-collected" className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>
              Ödenen tutar (₺) <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              id="op-collected"
              name="collectedAmount"
              type="text"
              inputMode="decimal"
              placeholder="Müşterinin ödediği tutar"
              value={odenenDeger}
              onChange={(e) => setOdenenDeger(e.target.value)}
              style={inpStyle}
            />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold" style={{ color: "var(--theme-text)" }}>Kalan borç</p>
            <div
              className="flex items-center rounded-lg px-3 py-2 text-sm font-bold select-none cursor-not-allowed"
              style={{
                ...readonlyStyle,
                color: kalan > 0 ? "#ef4444" : "var(--theme-accent)",
              }}
            >
              {kalan > 0 ? para.format(kalan) : "✓ Tamam"}
            </div>
          </div>
        </div>

        {state?.hata && (
          <p className="rounded-lg px-3 py-2 text-sm font-semibold" style={{ background: "rgba(239,68,68,0.1)", color: "#ef4444" }}>
            {state.hata}
          </p>
        )}

        <button
          type="submit"
          disabled={beklemede || !odenenDeger || !seciliYontem}
          className="w-full rounded-xl py-4 text-lg font-black tracking-wide shadow-md transition-all hover:opacity-90 hover:shadow-lg active:scale-[0.98] disabled:opacity-50"
          style={{ background: tamOdendi ? "var(--theme-accent)" : "#3a3a3a", color: tamOdendi ? "#0d0d0d" : "#f5f5f5" }}
        >
          {beklemede
            ? "Kaydediliyor..."
            : tamOdendi
              ? `✓ Ödemeyi Tamamla — ${para.format(odenenSayi)}`
              : `Kısmi Ödeme Kaydet — ${para.format(odenenSayi)} (${para.format(kalan)} kalan)`}
        </button>
      </form>
    </div>
  );
}